"""Offline controls using disposable in-memory copies of the published snapshot."""
from copy import deepcopy
import json
from pathlib import Path
import subprocess
import sys
import unittest

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT))
import validate_snapshot as validator

RAW = (ROOT / "data/progress.json").read_text(encoding="utf-8")
CURRENT = json.loads(RAW)


def project(data, name):
    return next(p for p in data["projects"] if p["id"] == name)


def package(data, name):
    return next(item for p in data["projects"] for s in p["stages"]
                for item in s["packages"] if item["id"] == name)


class SnapshotTests(unittest.TestCase):
    def setUp(self):
        self.data = deepcopy(CURRENT)
        self.cm = project(self.data, "casemate")
        self.first = self.cm["stages"][0]

    def invalid(self, record, key, *values):
        for value in values:
            old = record.copy()
            try:
                record[key] = value
                with self.subTest(key=key), self.assertRaises(ValueError):
                    validator.validate(self.data)
            finally:
                record.clear()
                record.update(old)

    def test_published_counts_without_mutation(self):
        counts, _ = validator.validate(self.data)
        self.assertEqual(counts, {"codexarcanum": (7, 7, 0), "sparkforge": (9, 50, 0),
                                  "casemate": (12, 66, 9), "vecna": (10, 10, 29)})
        self.assertEqual(self.data, CURRENT)

    def test_reciprocal_dependencies_warn_until_the_source_changes(self):
        a, b = package(self.data, "CM-047"), package(self.data, "CM-055")
        a["depends_on"], b["depends_on"] = [["CM-055"], ["CM-047"]]
        before = deepcopy(self.data)
        counts, warnings = validator.validate(self.data)
        self.assertTrue(any("CM-047" in w and "CM-055" in w for w in warnings))
        self.assertEqual(self.data, before)
        a["depends_on"] = []
        updated, warnings = validator.validate(self.data)
        self.assertEqual(counts, updated)
        self.assertFalse(any("CM-047" in w and "CM-055" in w for w in warnings))

    def test_cycle_message_follows_the_declared_depends_on_direction(self):
        edges = {"CM-001": "CM-003", "CM-003": "CM-055", "CM-055": "CM-001"}
        for name, dependency in edges.items():
            package(self.data, name)["depends_on"] = [dependency]
        _, warnings = validator.validate(self.data)
        message = next(w for w in warnings if "CM-001" in w)
        for name, dependency in edges.items():
            self.assertIn(f"{name} -> {dependency}", message)
        self.assertIn("depends on", message)

    def test_revision_and_both_primary_links_are_bound(self):
        pin = self.cm["source_revision"]
        self.invalid(self.cm, "source_revision", "z" * 40, True, pin[:-1], "1" * 40)
        for key in ("source_url", "package_source_url"):
            url = self.cm[key]
            self.invalid(self.cm, key, url.replace(pin, "2" * 40),
                         url.replace("CaseMate", "SparkForge"), url + "/other")
        self.invalid(project(self.data, "vecna"), "source_url", self.cm["source_url"])

    def test_optional_fields_independent_evidence_and_wrong_links(self):
        for p in self.data["projects"]:
            for key in ("parent_id", "role", "relationship"):
                p.pop(key, None)
        validator.validate(self.data)
        source = self.cm["supplemental_sources"][0]
        url = source["url"]
        bad = (None, 1, url.replace("https:", "http:"), url.replace("Arkthos", "Other"),
               url.replace("github.com", "github.com.example.invalid"), url + "?raw=1",
               url + "/..", url + "/%2e%2e", url + "\n", url + "\\extra",
               url.replace("/blob/", "/tree/"), url.replace(url.split("/")[6], "main"))
        self.invalid(source, "url", *bad)
        self.invalid(package(self.data, "CM-069"), "source_url", *bad)
        self.cm.pop("supplemental_sources")
        validator.validate(self.data)

    def test_unknown_fields_are_rejected_at_every_level(self):
        pkg = package(self.data, "CM-067")
        for obj in (self.data, self.cm, self.first, pkg, pkg["steps"][0],
                    self.cm["events"][0], self.cm["next"][0], self.cm["supplemental_sources"][0]):
            self.invalid(obj, "unexpected", "sample")

    def test_boolean_schema_and_required_field_types(self):
        self.invalid(self.data, "schema_version", True, 1.0, "1", None)
        self.invalid(self.data, "updated_at", "2026-02-30T00:00:00Z", "2026-12-23", 1)
        self.invalid(self.data, "timezone", None, "UTC")
        self.invalid(self.data, "projects", {}, [], [self.cm])
        self.invalid(self.cm, "description", " ", False, [])
        self.invalid(self.cm, "events", [], self.cm["events"] * 21)
        self.invalid(self.cm["events"][0], "date", "2026-02-30", "yesterday")
        self.invalid(self.cm, "blockers", [None], "none")
        self.invalid(self.cm["next"][0], "description", 3, "")
        self.invalid(self.first, "packages", None, [], {})
        self.invalid(self.first, "status", "passed", "done")
        self.invalid(package(self.data, "CM-067"), "counted", 1, "false", None)
        self.invalid(package(self.data, "CM-067"), "status", [], "passed")
        self.invalid(package(self.data, "CM-067")["steps"][0], "summary", False)
        self.invalid(project(self.data, "vecna"), "parent_id", "vecna", "unknown")

    def test_reviewed_source_status_cannot_be_displayed_as_more_complete(self):
        row = package(self.data, "CM-001")
        row["recorded_status"] = "proposed"
        self.invalid(row, "status", "done", "in_progress")
        row["recorded_status"] = "partial"
        self.invalid(row, "status", "done")
        row["recorded_status"] = "implemented_fixture_validated"
        self.invalid(row, "status", "not_started")

    def test_missing_required_data_and_stable_identities(self):
        self.invalid(self.cm, "id", "", "vecna", "unknown")
        self.invalid(self.first, "id", "P1", [], " ")
        self.invalid(package(self.data, "CM-001"), "id", 1, "CM-002", "CM-999")
        self.invalid(package(self.data, "CM-067")["steps"][0], "id", "M02", "MXX", " ")
        self.invalid(package(self.data, "CM-067"), "steps", [], None)
        for row, key in ((self.cm, "name"), (self.first, "title"),
                         (package(self.data, "CM-001"), "recorded_status")):
            old = row.pop(key)
            with self.assertRaises(ValueError):
                validator.validate(self.data)
            row[key] = old

    def test_dependency_scopes_duplicates_and_self_reference(self):
        row = package(self.data, "CM-067")
        self.invalid(row, "depends_on", None, "CM-001", [None], ["WP-100"], ["CM-067"],
                     ["CM-001", "CM-001"])
        self.invalid(row["steps"][0], "depends_on", ["CM-001"], ["VWP-00"], ["M01"])

    def test_draft_exclusions_must_be_explicit(self):
        for name in ("CM-069", "CM-070"):
            row = package(self.data, name)
            self.invalid(row, "counted", True, 0)
            del row["counted"]
            with self.assertRaises(ValueError):
                validator.validate(self.data)
            row["counted"] = False

    def test_counted_items_cannot_be_silently_removed_from_totals(self):
        for name in ("D1", "WP-100", "CM-001", "R00-milestone"):
            row = package(self.data, name)
            self.invalid(row, "counted", False)
            row["counted"] = True
        self.assertEqual(validator.validate(self.data)[0], validator.validate(CURRENT)[0])

    def test_drafts_require_their_own_source_records_at_independent_revisions(self):
        for name, other in (("CM-069", "CM-070"), ("CM-070", "CM-069")):
            row = package(self.data, name)
            self.invalid(row, "source_url", package(self.data, other)["source_url"], self.cm["source_url"])
            url = row.pop("source_url")
            with self.assertRaises(ValueError):
                validator.validate(self.data)
            row["source_url"] = url.replace(url.split("/")[6], "3" * 40)
            validator.validate(self.data)

    def test_vecna_summary_drift_warns_without_rewriting_either_source(self):
        row = package(self.data, "CM-070")
        topic = project(self.data, "vecna")
        row["source_url"] = topic["source_url"]
        package(self.data, "CM-069")["source_url"] = package(self.data, "CM-069")["source_url"].replace(
            package(self.data, "CM-069")["source_url"].split("/")[6], "4" * 40)
        counts, warnings = validator.validate(self.data)
        self.assertFalse(any("CM-070" in w for w in warnings))
        row["source_url"] = row["source_url"].replace(topic["source_revision"], "3" * 40)
        self.data["projects"].reverse()
        before = deepcopy(self.data)
        again, warnings = validator.validate(self.data)
        self.assertEqual(counts, again)
        self.assertEqual(self.data, before)
        self.assertEqual(sum("CM-070" in w and "Vecna" in w for w in warnings), 1)

    def test_optimized_cli_fails_closed_and_does_not_echo_input(self):
        cmd = [sys.executable, "-I", "-B", "-O", str(ROOT / "validate_snapshot.py"), "-"]
        for raw in (json.dumps(dict(CURRENT, schema_version=2)),
                    '{"unknown_test_value": 1,' + RAW[1:], '{"schema_version": 1,' + RAW[1:],
                    '{"schema_version": NaN}', "[]", "not JSON"):
            result = subprocess.run(cmd, input=raw, capture_output=True, text=True, timeout=10)
            self.assertNotEqual(result.returncode, 0)
            self.assertNotIn("Snapshot valid", result.stdout)
            self.assertNotIn("unknown_test_value", result.stderr)
            self.assertNotIn("Traceback", result.stderr)
        package(self.data, "CM-047")["depends_on"] = ["CM-055"]
        package(self.data, "CM-055")["depends_on"] = ["CM-047"]
        result = subprocess.run(cmd, input=json.dumps(self.data), capture_output=True, text=True, timeout=10)
        self.assertEqual(result.returncode, 0)
        self.assertIn("Snapshot valid", result.stdout)
        self.assertIn("CM-047", result.stderr)


if __name__ == "__main__":
    unittest.main()
