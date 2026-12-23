#!/usr/bin/env node
/**
 * Executes the exact JavaScript code embedded inside every n8n Code node across
 * workflows/n8n/*.json against real captured Listingrail live JSON fixtures.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");

function loadJson(rel) {
  return JSON.parse(fs.readFileSync(path.join(REPO_ROOT, rel), "utf8"));
}

function runCodeNode(jsCode, { inputItems, staticData = {}, nodeOutputs = {} }) {
  const ctx = {
    $getWorkflowStaticData: () => staticData,
    $input: {
      first: () => inputItems[0],
      all: () => inputItems,
    },
    $: (nodeName) => ({
      first: () => {
        if (!(nodeName in nodeOutputs)) throw new Error(`Missing mock output for node: ${nodeName}`);
        return nodeOutputs[nodeName][0];
      },
      all: () => nodeOutputs[nodeName] || [],
    }),
    Date,
    Number,
    String,
    Boolean,
    Array,
    Object,
    JSON,
    Math,
  };
  const fn = new vm.Script(`(function() {\n${jsCode}\n})()`).runInNewContext(ctx);
  return fn;
}

// 1. Test listingrail-daily-property-alerts.json (dedupe, price drop, price rise, Slack digest)
const alertsWf = loadJson("workflows/n8n/listingrail-daily-property-alerts.json");
const dedupeNode = alertsWf.nodes.find((n) => n.name === "Detect New Listings & Price Drops");
const digestNode = alertsWf.nodes.find((n) => n.name === "Format Slack Digest");
assert.ok(dedupeNode && digestNode, "Missing expected Code nodes in daily alerts workflow");

const zillowFixture = loadJson("examples/live-sandbox-zillow-austin.json");
const staticData = {};
const cfgItem = [{ json: { source: "zillow", location: "Austin, TX", minDropPercent: 2, includePriceRises: false } }];

// Run 1: all 5 live Austin Zillow listings should be detected as 'new'
const run1 = runCodeNode(dedupeNode.parameters.jsCode, {
  inputItems: [{ json: zillowFixture }],
  staticData,
  nodeOutputs: { "Set Search Config": cfgItem },
});
assert.equal(run1.length, 5);
assert.ok(run1.every((item) => item.json.status === "new"));
assert.equal(Object.keys(staticData.listingrailSeen).length, 5);

// Run 2: identical rows -> 0 alerts (deduplicated)
const run2 = runCodeNode(dedupeNode.parameters.jsCode, {
  inputItems: [{ json: zillowFixture }],
  staticData,
  nodeOutputs: { "Set Search Config": cfgItem },
});
assert.equal(run2.length, 0);

// Run 3: listing[0] drops from 385000 to 360000 (-6.49%), listing[1] rises from 375000 to 390000 (ignored)
const mutated = structuredClone(zillowFixture);
mutated.listings[0].price = 360000;
mutated.listings[1].price = 390000;
const run3 = runCodeNode(dedupeNode.parameters.jsCode, {
  inputItems: [{ json: mutated }],
  staticData,
  nodeOutputs: { "Set Search Config": cfgItem },
});
assert.equal(run3.length, 1);
assert.equal(run3[0].json.status, "price_drop");
assert.equal(run3[0].json.previous_price, 385000);
assert.equal(run3[0].json.price, 360000);
assert.equal(run3[0].json.drop_amount, 25000);
assert.equal(run3[0].json.drop_percent, 6.49);

// Format Slack digest on Run 3
const digest = runCodeNode(digestNode.parameters.jsCode, { inputItems: run3 });
assert.equal(digest.length, 1);
assert.equal(digest[0].json.price_drop_count, 1);
assert.match(digest[0].json.slack_text, /DROP -6\.49%/);
assert.match(digest[0].json.slack_text, /11724 Dunfries Ln/);

// 2. Test listingrail-sandbox-quickstart.json
const sandboxWf = loadJson("workflows/n8n/listingrail-sandbox-quickstart.json");
const normNode = sandboxWf.nodes.find((n) => n.name === "Normalize Sandbox Rows");
const sandboxRows = runCodeNode(normNode.parameters.jsCode, { inputItems: [{ json: zillowFixture }] });
assert.equal(sandboxRows.length, 5);
assert.equal(sandboxRows[0].json.sandbox, true);
assert.equal(sandboxRows[0].json.price_per_area, Number((385000 / 3037).toFixed(2)));
assert.match(sandboxRows[0].json.summary_line, /385000 USD/);

// 3. Test listingrail-monitor-webhook-router.json against real live Manchester Rightmove diff
const webhookWf = loadJson("workflows/n8n/listingrail-monitor-webhook-router.json");
const splitNode = webhookWf.nodes.find((n) => n.name === "Split Monitor Diff Events");
const feedSample = loadJson("examples/live-feed-sample-manchester.json");
const manchesterMonitor = feedSample.monitors[0];
const whEvents = runCodeNode(splitNode.parameters.jsCode, { inputItems: [{ json: { body: manchesterMonitor } }] });
const whNew = whEvents.filter((e) => e.json.event_type === "new_listing");
const whDrops = whEvents.filter((e) => e.json.event_type === "price_drop");
assert.equal(whNew.length, manchesterMonitor.new.length);
assert.ok(whDrops.length >= 1, "Expected at least one real price drop in Manchester Rightmove diff");
const dropRow = whDrops.find((e) => e.json.id === "95689356");
assert.ok(dropRow, "Expected real listing 95689356 price drop");
assert.equal(dropRow.json.old_price, 210000);
assert.equal(dropRow.json.new_price, 200000);
assert.equal(dropRow.json.drop_amount, 10000);
assert.equal(dropRow.json.drop_percent, 4.76);

// First-check baseline should emit 0 alerts
const firstCheckEvents = runCodeNode(splitNode.parameters.jsCode, {
  inputItems: [{ json: { ...manchesterMonitor, first_check: true } }],
});
assert.equal(firstCheckEvents.length, 0);

console.log("listingrail-n8n-make-templates Code node harness: all checks passed");
