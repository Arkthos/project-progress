"""Check the curated public snapshot locally, without fetching linked sources."""
from datetime import date, datetime
from graphlib import CycleError, TopologicalSorter
import json
from pathlib import Path
import re
import sys


SNAPSHOT = Path(__file__).parent / "data/progress.json"
STATUSES = {"done", "in_progress", "blocked", "not_started", "deferred"}
SOURCES = {
    "codexarcanum": ("CodexArcanum", "ROADMAP.md", "FINISH-LINE.md"),
    "sparkforge": ("SparkForge", "docs/ROADMAP.md", "docs/IMPLEMENTATION_BACKLOG.csv"),
    "casemate": ("CaseMate", "docs/ROADMAP.md", "docs/IMPLEMENTATION_BACKLOG.csv"),
    "vecna": ("CaseMate", "docs/experiments/vecna/ROADMAP.md",
              "docs/experiments/vecna/implementation/WORK_PACKAGES.json"),
}
DRAFTS = {
    "CM-069": "docs/MYSTRA_EDITORIAL_BRIEF.md",
    "CM-070": "docs/experiments/vecna/ROADMAP.md",
}
CASEMATE_DISPLAY = {
    "proposed": "not_started", "partial": "in_progress", "in_progress": "in_progress",
    "implemented_validated": "done", "implemented_fixture_validated": "done",
    "implemented_replay_validated": "done", "live_validated": "done",
}
# Stable public identifiers, independent of the current status of each item.
STAGES = {
    "codexarcanum": {f"CA-P{i}" for i in range(7)},
    "sparkforge": {f"P{i}" for i in range(9)},
    "casemate": {f"P{i}" for i in range(8)} | {"M1", "M2", "M3", "DRAFT"},
    "vecna": {f"R0{i}" for i in range(5)} | {f"P0{i}" for i in range(1, 6)},
}
PACKAGES = {
    "codexarcanum": {"CA-INIT", "D1", "D2", "D3", "D4", "D5", "D6"},
    "sparkforge": {f"WP-{i}" for start, stop in (
        (100, 100), (110, 115), (120, 126), (130, 135), (140, 147),
        (150, 155), (160, 165), (170, 174), (180, 184)) for i in range(start, stop + 1)},
    "casemate": {f"CM-{i:03}" for i in range(1, 65)} | {"CM-067", "CM-068"} | set(DRAFTS),
    "vecna": {f"{stage}-milestone" for stage in STAGES["vecna"]},
}
STEPS = {
    "casemate": {f"M0{i}" for i in range(1, 10)},
    "vecna": ({f"PRE-{x}" for x in "ABCDEFGH"} | {f"H0{i}" for i in range(1, 9)}
              | {f"VWP-{i:02}" for i in range(13)}),
}


def require(ok, path, message):
    if not ok:
        raise ValueError(f"{path} — {message}")


def text(value, path):
    require(type(value) is str and value.strip() and value.isprintable(), path, "expected nonblank text")


def record(value, path, required, optional="", containers=""):
    """Closed records. Fields are text unless the caller handles them separately."""
    require(type(value) is dict, path, "expected an object")
    keys = set(required.split())
    require(keys <= value.keys(), path, "missing " + ", ".join(sorted(keys - value.keys())))
    require(value.keys() <= keys.union(optional.split()), path, "unexpected field")
    for key in value.keys() - set(containers.split()):
        text(value[key], f"{path}.{key}")


def rows(value, path, *, empty=False):
    require(type(value) is list, path, "expected an array")
    require(empty or value, path, "expected at least one entry")
    for i, item in enumerate(value):
        yield item, f"{path}[{i}]"


def link(url, path, *, repo=None, pin=None, filename=None):
    match = re.fullmatch(
        r"https://github\.com/Arkthos/(CodexArcanum|CaseMate|SparkForge)/blob/"
        r"([0-9a-f]{40})/([A-Za-z0-9_.-]+(?:/[A-Za-z0-9_.-]+)*)", url)
    require(match and not {".", ".."}.intersection(match[3].split("/")), path, "expected an exact GitHub file link")
    require(repo is None or repo == match[1], path, "wrong repository")
    require(pin is None or pin == match[2], path, "revision differs from source_revision")
    require(filename is None or filename == match[3], path, "wrong source record")


def project_info(p, path):
    record(p, path,
           "id name short_name subtitle operating_status unit count_note headline description "
           "scope source_revision source_url package_source_url stages events next blockers",
           "role relationship parent_id supplemental_sources", "stages events next blockers supplemental_sources")
    name = p["id"]
    require(name in SOURCES, path, "unknown project")
    if "parent_id" in p:
        require(name == "vecna" and p["parent_id"] == "casemate", path, "unexpected project parent")
    repo, roadmap, backlog = SOURCES[name]
    pin = p["source_revision"]
    require(re.fullmatch("[0-9a-f]{40}", pin), path, "expected a lowercase hexadecimal Git revision")
    for key, filename in (("source_url", roadmap), ("package_source_url", backlog)):
        link(p[key], f"{path}.{key}", repo=repo, pin=pin, filename=filename)
    for source, loc in rows(p.get("supplemental_sources", []), path + ".supplemental_sources", empty=True):
        record(source, loc, "label url")
        link(source["url"], loc + ".url")
    for event, loc in rows(p["events"], path + ".events"):
        record(event, loc, "date title description")
        require(re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", event["date"]), loc, "expected YYYY-MM-DD")
        try:
            date.fromisoformat(event["date"])
        except ValueError:
            raise ValueError(f"{loc}.date — invalid calendar day") from None
    require(len(p["events"]) <= 20, path, "keep at most 20 events")
    for action, loc in rows(p["next"], path + ".next"):
        record(action, loc, "title description")
    for blocker, loc in rows(p["blockers"], path + ".blockers", empty=True):
        text(blocker, loc)


def register(row, path, graph):
    name = row["id"]
    require(name not in graph, path, "duplicate ID")
    require(row["status"] in STATUSES, path, "unknown status")
    graph[name] = []
    for dep, loc in rows(row["depends_on"], path + ".depends_on", empty=True):
        text(dep, loc)
        require(dep != name and dep not in graph[name], loc, "self-reference or duplicate dependency")
        graph[name].append(dep)


def check_graph(graph, expected, scope, warnings):
    require(graph.keys() == expected, scope, "unexpected or missing IDs in the reviewed scope")
    for name, deps in graph.items():
        require(set(deps) <= expected, f"{scope}.{name}", "dependency outside this scope")
    try:
        TopologicalSorter(graph).prepare()
    except CycleError as exc:
        # Report source conflicts without silently changing the published dependency lists.
        cycle = " -> ".join(reversed(exc.args[1]))
        warnings.append(f"{scope} dependency cycle (depends on): {cycle}. Review upstream.")


def inventory(p, warnings):
    project = p["id"]
    stages, items, steps = set(), {}, {}
    counted = 0
    for stage, loc in rows(p["stages"], project + ".stages"):
        record(stage, loc, "id title status scope packages", containers="packages")
        require(stage["id"] not in stages, loc, "duplicate stage ID")
        stages.add(stage["id"])
        require(stage["status"] in STATUSES, loc, "unknown stage status")
        for item, path in rows(stage["packages"], loc + ".packages"):
            record(item, path, "id title status summary depends_on",
                   "recorded_status counted source_url steps", "depends_on counted steps")
            register(item, path, items)
            if project == "casemate":
                require("recorded_status" in item, path, "CaseMate requires recorded_status")
                display = CASEMATE_DISPLAY.get(item["recorded_status"])
                require(display is None or display == item["status"], path, "status conflicts with recorded_status")
            draft = item["id"] in DRAFTS
            require(draft == (stage["id"] == "DRAFT"), path, "wrong draft scope")
            included = item.get("counted", True)
            require(type(included) is bool, path, "counted must be boolean")
            if draft:
                require(not included, path, "unmerged draft must set counted to false")
                require("source_url" in item, path, "draft requires its own source record")
            else:
                require(included, path, "only reviewed drafts can be excluded from totals")
            counted += int(included)
            if "source_url" in item:
                link(item["source_url"], path + ".source_url", repo=SOURCES[project][0],
                     pin=p["source_revision"] if included else None, filename=DRAFTS.get(item["id"]))
            if "steps" in item:
                require(project == "vecna" or item["id"] == "CM-067", path, "unexpected nested scope")
                for step, subpath in rows(item["steps"], path + ".steps"):
                    record(step, subpath, "id title status depends_on", "summary recorded_status", "depends_on")
                    register(step, subpath, steps)
        if stage["status"] == "done":
            require(all(i["status"] == "done" for i in stage["packages"]), loc, "stage has unfinished items")
    require(stages == STAGES[project], project, "unexpected or missing stage IDs")
    check_graph(items, PACKAGES[project], project + ".packages", warnings)
    check_graph(steps, STEPS.get(project, set()), project + ".steps", warnings)
    return len(stages), counted, len(steps)


def validate(data):
    """Return display counts and advisory cycle warnings without modifying the input."""
    record(data, "snapshot", "schema_version updated_at timezone review_schedule publication_scope projects",
           containers="schema_version projects")
    require(type(data["schema_version"]) is int and data["schema_version"] == 1,
            "schema_version", "expected integer 1")
    require(data["timezone"] == "America/Costa_Rica", "timezone", "must match the page's review timezone")
    stamp = data["updated_at"]
    require(re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}(:[0-9]{2}(\.[0-9]+)?)?"
                         r"(Z|[+-][0-9]{2}:[0-5][0-9])", stamp), "updated_at", "expected an ISO time with offset")
    try:
        datetime.fromisoformat(stamp.replace("Z", "+00:00"))
    except ValueError:
        raise ValueError("updated_at — invalid timestamp") from None
    counts, warnings = {}, []
    for p, path in rows(data["projects"], "projects"):
        project_info(p, path)
        require(p["id"] not in counts, path, "duplicate project ID")
        counts[p["id"]] = inventory(p, warnings)
    require(counts.keys() == SOURCES.keys(), "projects", "missing project")
    projects = {p["id"]: p for p in data["projects"]}
    draft = next(item for stage in projects["casemate"]["stages"] for item in stage["packages"]
                 if item["id"] == "CM-070")
    if draft["source_url"] != projects["vecna"]["source_url"]:
        warnings.append("CM-070 and Vecna use different roadmap revisions. Confirm both scopes before publishing.")
    return counts, warnings


def unique_object(pairs):
    value = dict(pairs)
    require(len(pairs) == len(value), "JSON", "duplicate object key")
    return value


def reject_constant(_):
    raise ValueError("JSON — non-finite number")


def main():
    require(sys.argv[1:] in ([], ["-"]), "usage", "python validate_snapshot.py [-]")
    raw = sys.stdin.buffer.read() if sys.argv[1:] else SNAPSHOT.read_bytes()
    try:
        data = json.loads(raw.decode("utf-8"), object_pairs_hook=unique_object, parse_constant=reject_constant)
    except (UnicodeError, json.JSONDecodeError, RecursionError):
        raise ValueError("Expected a valid UTF-8 JSON snapshot") from None
    counts, warnings = validate(data)
    for warning in warnings:
        print("Warning:", warning, file=sys.stderr)
    for p in data["projects"]:
        stages, included, steps = counts[p["id"]]
        print(f"{p['name']}: {stages} stages, {included} counted items, {steps} substeps validated")
    print("Snapshot valid")


if __name__ == "__main__":
    try:
        main()
    except ValueError as exc:
        sys.exit(f"Snapshot invalid: {exc}")
    except OSError:
        sys.exit("Unable to read snapshot")
