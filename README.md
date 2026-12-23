# Listingrail n8n & Make.com Workflow Templates (MIT)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

**What is this template kit?** This open-source MIT repository provides six ready-to-import **n8n Cloud / self-hosted workflows** and **Make.com scenario blueprints** for automating real-estate listing alerts, price-drop tracking, and daily monitor webhooks using the [Listingrail API](https://listingrail.com/) across **22 property portals (24 sources) in 13 countries**.

Every workflow uses built-in HTTP, Code, Iterator, Router, Webhook, Slack, and Google Sheets modules with **zero community node installs** and **zero hardcoded API keys**. Two instant sandbox templates run in 10 seconds with **no API key and 0 credits** against `GET https://listingrail.com/v1/sandbox/sample`, so you can verify live normalized rows from Zillow, Rightmove, Idealista, and Zumper before signing up for a free 250-credit API key at [listingrail.com/#key](https://listingrail.com/#key).

Building with AI agents instead? See the companion MIT MCP wrapper kit: [benthepythondev00/listingrail-mcp-kit](https://github.com/benthepythondev00/listingrail-mcp-kit) (zero-dependency Node.js and Python stdio MCP wrappers + configs for Claude, Cursor, ChatGPT, and Codex).

---

## Which workflow template should I import?

| Platform | Template file | API key needed? | What it automates |
|---|---|---|---|
| **n8n** (Cloud & Self-hosted) | [`workflows/n8n/listingrail-sandbox-quickstart.json`](workflows/n8n/listingrail-sandbox-quickstart.json) | No (0 credits) | Fetches 5 live unredacted normalized rows and computes `price_per_area` |
| **n8n** (Cloud & Self-hosted) | [`workflows/n8n/listingrail-daily-property-alerts.json`](workflows/n8n/listingrail-daily-property-alerts.json) | Free key (250/mo) | Daily 07:00 search, `source:id` dedupe in static data, price-drop `%` math, Slack digest, Google Sheets, webhook |
| **n8n** (Cloud & Self-hosted) | [`workflows/n8n/listingrail-monitor-webhook-router.json`](workflows/n8n/listingrail-monitor-webhook-router.json) | Free key (1 monitor) | Push webhook receiver for Listingrail 06:20 UTC monitors: splits `new` vs `price_drop` |
| **Make.com** | [`workflows/make/listingrail-sandbox-quickstart.blueprint.json`](workflows/make/listingrail-sandbox-quickstart.blueprint.json) | No (0 credits) | Zero-key HTTP GET -> Iterator -> normalized summary variables |
| **Make.com** | [`workflows/make/listingrail-daily-property-alerts.blueprint.json`](workflows/make/listingrail-daily-property-alerts.blueprint.json) | Free key (250/mo) | Scheduled `POST /v1/listings/search` -> Iterator -> max-price filter -> Slack alert |
| **Make.com** | [`workflows/make/listingrail-monitor-webhook-router.blueprint.json`](workflows/make/listingrail-monitor-webhook-router.blueprint.json) | Free key (1 monitor) | Custom Webhook -> Router -> Route 1 New Listings, Route 2 Price Drops (`new_price < old_price`) |

---

## How do I import and run in n8n (Cloud or Self-Hosted)?

1. Download any JSON file from [`workflows/n8n/`](workflows/n8n/).
2. In n8n, open **Workflows -> Import from File** and select the JSON file.
3. To test with **zero API key**, import `listingrail-sandbox-quickstart.json` and click **Test workflow**.
4. For daily live searches (`listingrail-daily-property-alerts.json`):
   - Create a free Listingrail key (250 listings/month, no card) at [listingrail.com/#key](https://listingrail.com/#key).
   - Add a **Header Auth** credential in n8n with Name `Authorization` and Value `Bearer re_YOUR_LISTINGRAIL_KEY`.
   - Select that credential on **Search Listingrail API**, customize `source`, `location`, `type`, `maxPrice`, and `minBeds` in **Set Search Config**, enable your Slack or Google Sheets node, and toggle **Active**.

Full step-by-step n8n instructions: [`docs/n8n-setup.md`](docs/n8n-setup.md).

---

## How do I import and run in Make.com?

1. Download any `.blueprint.json` file from [`workflows/make/`](workflows/make/).
2. In Make.com, click **Create a new scenario** -> **More (`...`)** -> **Import Blueprint**.
3. For a zero-key test, import `listingrail-sandbox-quickstart.blueprint.json` and click **Run once**.
4. For live searches (`listingrail-daily-property-alerts.blueprint.json`), replace `Bearer re_YOUR_LISTINGRAIL_KEY` in Module 1 with your key, connect Slack in Module 3, and enable scheduling.

Full step-by-step Make.com instructions: [`docs/make-setup.md`](docs/make-setup.md).

---

## Live sample output (captured 2026-12-23)

### Raw Listingrail sandbox response (`GET /v1/sandbox/sample?source=zillow`)

Full 5-row response in [`examples/live-sandbox-zillow-austin.json`](examples/live-sandbox-zillow-austin.json):

```json
{
  "sandbox": true,
  "captured_at": "2026-12-23T20:01:04Z",
  "source": "zillow",
  "location": "Austin, TX",
  "type": "sale",
  "count": 5,
  "listings": [
    {
      "id": "64737798",
      "source": "zillow",
      "url": "https://www.zillow.com/homedetails/11724-Dunfries-Ln-Austin-TX-78754/64737798_zpid/",
      "address": "11724 Dunfries Ln, Austin, TX 78754",
      "city": "Austin",
      "region": "TX",
      "postal_code": "78754",
      "country": "US",
      "price": 385000.0,
      "currency": "USD",
      "beds": 5.0,
      "baths": 3.0,
      "area": 3037.0,
      "area_unit": "sqft"
    }
  ]
}
```

### Real n8n Code-node alert output (verified by `tests/workflow_code_harness.mjs`)

When **Detect New Listings & Price Drops** runs across consecutive days and sees a price reduction (tested against real Rightmove Manchester diff `95689356` from [`examples/live-feed-sample-manchester.json`](examples/live-feed-sample-manchester.json)):

```json
{
  "event_type": "price_drop",
  "monitor_id": 1,
  "source": "rightmove",
  "location": "Manchester",
  "id": "95689356",
  "address": "Albert Avenue, Gorton",
  "beds": 3,
  "old_price": 210000,
  "new_price": 200000,
  "drop_amount": 10000,
  "drop_percent": 4.76,
  "url": "https://www.rightmove.co.uk/properties/95689356"
}
```

---

## Copy-paste cURL quickstart

See [`examples/curl-quickstart.sh`](examples/curl-quickstart.sh):

```bash
# Keyless 5-row live sandbox (0 credits)
curl -sS "https://listingrail.com/v1/sandbox/sample?source=zillow"

# Authenticated search across any of the 24 supported sources
curl -sS -X POST "https://listingrail.com/v1/listings/search" \
  -H "Authorization: Bearer re_YOUR_LISTINGRAIL_KEY" \
  -H "Content-Type: application/json" \
  -d '{"source":"rightmove","location":"Manchester","type":"sale","maxPrice":350000,"minBeds":2,"limit":20}'
```

---

## Credit cost and pricing (checked 2026-12-23)

1 credit = 1 listing returned. Sandbox previews, `/v1/sources`, empty searches, and failed portal reads cost **0 credits**.

| Workflow schedule | Daily `limit` | Monthly credits | Fits plan |
|---|---|---|---|
| Sandbox quickstart | 5 rows | 0 credits | No account needed |
| 1 daily search (tight filter) | 8 listings | ~240 / month | **Free** ($0, 250 credits/mo) |
| 1 daily search (city wide) | 50 listings | ~1,500 / month | **Pack** ($9 once, 2,500) or **Lite** ($10/mo) |
| 3 regional monitors | 250 listings | ~22,500 / month | **Starter** ($49/mo, 25,000 credits, 3 monitors) |
| Up to 25 daily monitors (500 rows each) | 500 listings | Monitor checks included | **Feed** ($499/mo, 250,000 search credits + 25 unmetered monitors) |

Full pricing: [listingrail.com/pricing/](https://listingrail.com/pricing/).

---

## Verify locally

Every n8n Code node is executed directly against real Listingrail live fixtures in CI:

```bash
node tests/workflow_code_harness.mjs
python3 -m unittest discover -s tests -p "test_*.py" -v
```

## License

MIT License. See [LICENSE](LICENSE). Listingrail is an independent data API and is not affiliated with Zillow, Redfin, Rightmove, Idealista, or any listed portal.
