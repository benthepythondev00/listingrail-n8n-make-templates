"""Structural, schema, security, and layout validation for n8n workflows and Make.com blueprints."""
from __future__ import annotations

import json
import pathlib
import re
import unittest

REPO_ROOT = pathlib.Path(__file__).resolve().parents[1]

N8N_FILES = [
    "workflows/n8n/listingrail-daily-property-alerts.json",
    "workflows/n8n/listingrail-sandbox-quickstart.json",
    "workflows/n8n/listingrail-monitor-webhook-router.json",
]

MAKE_FILES = [
    "workflows/make/listingrail-daily-property-alerts.blueprint.json",
    "workflows/make/listingrail-sandbox-quickstart.blueprint.json",
    "workflows/make/listingrail-monitor-webhook-router.blueprint.json",
]


def _boxes_overlap(a: tuple[float, float, float, float], b: tuple[float, float, float, float]) -> bool:
    ax1, ay1, ax2, ay2 = a
    bx1, by1, bx2, by2 = b
    return ax1 < bx2 and ax2 > bx1 and ay1 < by2 and ay2 > by1


class TestListingrailWorkflowTemplates(unittest.TestCase):
    def test_n8n_workflows_valid_connected_and_no_note_overlap(self) -> None:
        for rel in N8N_FILES:
            wf = json.loads((REPO_ROOT / rel).read_text(encoding="utf-8"))
            self.assertIn("name", wf)
            self.assertIn("nodes", wf)
            self.assertIn("connections", wf)
            names = {n["name"] for n in wf["nodes"]}
            notes = [n for n in wf["nodes"] if n["type"] == "n8n-nodes-base.stickyNote"]
            non_notes = [n for n in wf["nodes"] if n["type"] != "n8n-nodes-base.stickyNote"]
            self.assertGreaterEqual(len(notes), 1, f"{rel} missing intro sticky note")
            self.assertGreaterEqual(len(non_notes), 3, f"{rel} too few operational nodes")

            # Verify every connection references real nodes
            for src, targets in wf["connections"].items():
                self.assertIn(src, names, f"{rel} connection source {src} missing")
                for branch in targets.get("main", []):
                    for edge in branch:
                        self.assertIn(edge["node"], names, f"{rel} connection target {edge['node']} missing")

            # Verify sticky notes do not overlap operational nodes (assumed 180x100 box per node)
            for note in notes:
                nx, ny = note["position"]
                nw = note["parameters"].get("width", 240)
                nh = note["parameters"].get("height", 160)
                note_box = (nx, ny, nx + nw, ny + nh)
                for node in non_notes:
                    x, y = node["position"]
                    node_box = (x, y, x + 180, y + 100)
                    self.assertFalse(
                        _boxes_overlap(note_box, node_box),
                        f"{rel}: sticky note {note['name']} overlaps node {node['name']}",
                    )

            # Verify zero hardcoded live Listingrail keys
            raw = (REPO_ROOT / rel).read_text(encoding="utf-8")
            self.assertIsNone(re.search(r"re_[a-f0-9]{20,}", raw), f"Possible real key in {rel}")
            self.assertNotIn("apify_api_", raw)

    def test_make_blueprints_valid_structure_and_no_secrets(self) -> None:
        for rel in MAKE_FILES:
            raw = (REPO_ROOT / rel).read_text(encoding="utf-8")
            bp = json.loads(raw)
            self.assertIn("name", bp)
            self.assertIsInstance(bp.get("flow"), list)
            self.assertGreaterEqual(len(bp["flow"]), 2)
            self.assertIn("metadata", bp)
            self.assertEqual(bp["metadata"].get("version"), 1)
            for mod in bp["flow"]:
                self.assertIn("id", mod)
                self.assertIn("module", mod)
                self.assertIn("version", mod)
            self.assertIsNone(re.search(r"re_[a-f0-9]{20,}", raw), f"Possible real key in {rel}")
            self.assertNotIn("apify_api_", raw)

    def test_live_fixtures_and_docs_present(self) -> None:
        for rel in (
            "README.md",
            "LICENSE",
            "llms.txt",
            "docs/n8n-setup.md",
            "docs/make-setup.md",
            "examples/curl-quickstart.sh",
            "examples/live-sources.json",
            "examples/live-sandbox-zillow-austin.json",
            "examples/live-feed-sample-manchester.json",
            ".github/workflows/ci.yml",
        ):
            self.assertTrue((REPO_ROOT / rel).is_file(), f"Missing {rel}")

        readme = (REPO_ROOT / "README.md").read_text(encoding="utf-8")
        self.assertIn("https://listingrail.com/#key", readme)
        self.assertIn("benthepythondev00/listingrail-mcp-kit", readme)
        self.assertNotIn("\u2014", readme)
        self.assertNotIn("\u2013", readme)


if __name__ == "__main__":
    unittest.main()
