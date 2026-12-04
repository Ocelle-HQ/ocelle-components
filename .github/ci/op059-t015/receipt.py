from collections import Counter
from hashlib import sha256
import json
import os
from pathlib import Path, PurePosixPath
import stat
import sys


HERE = Path(__file__).parent
PINS = json.loads((HERE / "pins.json").read_text())
GRAPH = json.loads((HERE / "graph.source.json").read_text())
STATUSES = {
    "Killed", "Survived", "NoCoverage", "Timeout", "RuntimeError", "CompileError", "Ignored",
}
TARGETS = {PINS["source"]["path"]}
STOCK_CONCURRENCY = 8
REPORT_LIMIT = 24 * 1024 * 1024
EVENT_LIMIT = 2 * 1024 * 1024
OUTPUT_LIMIT = 512 * 1024


def fingerprint(root):
    root = root.resolve(strict=True)

    def workspace_file(name):
        path = (root / name).resolve(strict=True)
        if not path.is_relative_to(root) or not path.is_file():
            raise ValueError(f"{name} must resolve to a file within the isolated graph")
        return path

    lock = workspace_file("node_modules/.pnpm/lock.yaml").read_bytes()
    if sha256(lock).hexdigest() != PINS["installedLockSha256"]:
        raise ValueError("the installed lock differs from the previously verified normalized graph")
    result = dict(GRAPH)
    files = [
        ".node-version", "pnpm-lock.yaml", "stryker.config.json",
        "vitest.mutation.config.ts", "gates/bin/mutation.ts", "gates/lib/mutation/coverage.ts",
        "node_modules/@stryker-mutator/core/bin/stryker.js",
        "node_modules/@stryker-mutator/core/dist/src/index.js",
        "node_modules/@stryker-mutator/vitest-runner/dist/src/vitest-test-runner.js",
        "node_modules/typescript/lib/typescript.js",
    ]
    for package, version in PINS["tools"].items():
        if package in {"node", "pnpm"}:
            continue
        name = f"node_modules/{package}/package.json"
        if json.loads(workspace_file(name).read_text())["version"] != version:
            raise ValueError(f"installed version differs for {package}")
        files.append(name)
    for name in (
        "packages/elements/node_modules/@ocelle/tokens",
        "packages/styles/node_modules/@ocelle/tokens",
        "storybook/node_modules/@ocelle/tokens",
        "storybook/node_modules/@ocelle/elements",
    ):
        if not (root / name).resolve(strict=True).is_relative_to(root):
            raise ValueError(f"the workspace link {name} escapes the isolated graph")
    config = json.loads(workspace_file("stryker.config.json").read_text())
    if not (
        config["concurrency"] == STOCK_CONCURRENCY
        and config["reporters"] == ["json", "clear-text"]
        and config["jsonReporter"]["fileName"] == "reports/mutation/mutation.json"
    ):
        raise ValueError("unexpected stock concurrency or reporter configuration")
    result["stockConcurrency"] = config["concurrency"]
    result["fileSha256"] = {name: sha256(workspace_file(name).read_bytes()).hexdigest() for name in files}
    return result


def limited_file(path, limit):
    details = path.lstat()
    if not stat.S_ISREG(details.st_mode) or details.st_size > limit:
        raise ValueError(f"{path.name} exceeds its allowed size or is not a regular file")
    with path.open("rb") as source:
        data = source.read(limit + 1)
    if len(data) > limit:
        raise ValueError(f"{path.name} differs from its declared size")
    return data


def count_report(report, root):
    root_value = report.get("projectRoot")
    if root_value != str(root):
        raise ValueError("report projectRoot differs from the exact isolated arm checkout")
    config = report["config"]
    if (
        config["mutate"] != PINS["ranges"].split(",")
        or config["concurrency"] != STOCK_CONCURRENCY
        or config["testRunner"] != "vitest"
        or config["reporters"] != ["json", "clear-text"]
    ):
        raise ValueError("report does not bind the stock argument ranges, concurrency and runner")
    files = report["files"]
    if not isinstance(files, dict) or not set(files).issubset(TARGETS):
        raise ValueError("report lists source outside the exact introductory selection")
    tests = report.get("testFiles", {})
    if not isinstance(tests, dict):
        raise ValueError("report test inventory is not a mapping")
    for name in tests:
        path = PurePosixPath(name)
        if path.is_absolute() or ".." in path.parts or not path.parts:
            raise ValueError("report test file path is outside the checked-out tree")
    statuses = Counter()
    seen = set()
    for path, entry in files.items():
        if entry.get("source") != (root / path).read_bytes().decode():
            raise ValueError("the report's original source differs from the exact selected checkout")
        for mutant in entry["mutants"]:
            key = mutant["id"]
            status = mutant["status"]
            if key in seen or status not in STATUSES:
                raise ValueError("unexpected repeated or unclassified terminal mutant")
            seen.add(key)
            statuses[status] += 1
    return dict(sorted(statuses.items()))


def memory():
    mount = Path("/sys/fs/cgroup")
    lines = Path("/proc/self/cgroup").read_text().splitlines()
    relative = next((line[3:] for line in lines if line.startswith("0::")), None)
    if relative is None:
        return {"available": False}
    root = (mount / relative.lstrip("/")).resolve()
    if not root.is_relative_to(mount) or not (root / "memory.events").is_file():
        return {"available": False}

    def metric(name):
        try:
            value = (root / name).read_text().strip()
        except OSError:
            return None
        return int(value) if value.isascii() and value.isdecimal() else value if value == "max" else None

    try:
        memory_events = (root / "memory.events").read_text()
    except OSError:
        return {"available": False}
    events = {}
    for line in memory_events.splitlines():
        key, value = line.split()
        if key in {"high", "max", "oom", "oom_kill", "oom_group_kill"}:
            events[key] = int(value)
    return {
        "available": True, "current": metric("memory.current"), "max": metric("memory.max"),
        "peak": metric("memory.peak"), "events": events,
    }


def instrumented_source(checkout, output):
    sandbox = checkout / ".stryker-tmp"
    if not sandbox.is_dir() or sandbox.is_symlink():
        return {"copies": 0, "sha256": None}
    target = Path(PINS["source"]["path"])
    copies = []
    for directory, _, filenames in os.walk(sandbox, followlinks=False):
        if target.name not in filenames:
            continue
        path = Path(directory) / target.name
        if path.parts[-len(target.parts):] == target.parts and not path.is_symlink():
            copies.append(path)
    if len(copies) != 1:
        return {"copies": len(copies), "sha256": None}
    try:
        data = limited_file(copies[0], OUTPUT_LIMIT)
    except (OSError, ValueError):
        return {"copies": 1, "sha256": None, "excluded": "artifact-bound"}
    if b"__stryker__" not in data:
        return {"copies": 1, "sha256": None}
    (output / "instrumented-affected-manifests.ts").write_bytes(data)
    return {"copies": 1, "sha256": sha256(data).hexdigest()}


def capture(run, output, status):
    for file in ("gate.stdout", "gate.stderr"):
        (output / file).write_bytes(limited_file(run / file, OUTPUT_LIMIT))
    event_path = run / "child-events.jsonl"
    event_data = limited_file(event_path, EVENT_LIMIT) if event_path.exists() else b""
    events = [json.loads(line) for line in event_data.splitlines()]
    (output / "child-events.jsonl").write_bytes(event_data)

    identity = json.loads((output / "identity.json").read_text())
    initial_end = [event for event in events if event["kind"] == "initial-end"]
    initial_tests = [event["tests"] for event in initial_end]
    gate_start = [event for event in events if event["kind"] == "gate-start"]
    gate_return = [event for event in events if event["kind"] == "gate-return"]
    children = [event for event in events if event["kind"] == "child-start"]
    child_return = [event for event in events if event["kind"] == "child-close"]
    times = [event["timeMs"] for event in events]

    checkout = run / "checkout"
    instrumented = instrumented_source(checkout, output)
    original_report = checkout / "reports/mutation/mutation.json"
    report_data = None
    statuses = None
    if original_report.exists() or original_report.is_symlink():
        report_data = limited_file(original_report, REPORT_LIMIT)
        statuses = count_report(json.loads(report_data), checkout)
        (output / "mutation.json").write_bytes(report_data)

    complete = (
        status in {0, 1}
        and times == sorted(times)
        and len(gate_start) == len(gate_return) == len(children) == len(child_return) == 1
        and gate_start[0]["head"] == identity["head"]
        and gate_start[0]["base"] == identity["base"]
        and gate_start[0]["mode"] == "live"
        and children[0]["matchedArgv"] is True
        and children[0]["matchedEnvironment"] is True
        and child_return[0]["code"] in {0, 1}
        and child_return[0]["signal"] is None
        and gate_return[0]["code"] == status
        and gate_return[0]["observedChildren"] == 1
        and gate_return[0]["telemetryComplete"] is True
        and len(initial_tests) == 1
        and type(initial_tests[0]) is int and initial_tests[0] > 0
        and gate_start[0]["timeMs"] <= children[0]["timeMs"] <= initial_end[0]["timeMs"]
        <= child_return[0]["timeMs"] <= gate_return[0]["timeMs"]
        and statuses is not None
        and sum(statuses.values()) > 0
    )
    summary = {
        "complete": complete,
        "outerExit": status,
        "censoredExit": status in {124, 137},
        "initialTests": initial_tests,
        "stockGateExit": gate_return[0]["code"] if len(gate_return) == 1 else None,
        "reportSha256": sha256(report_data).hexdigest() if report_data is not None else None,
        "statuses": statuses,
        "instrumentedSource": instrumented,
    }
    (output / "summary.json").write_text(json.dumps(summary, indent=2) + "\n")
    if not complete:
        raise ValueError("an incomplete control cannot establish a stock verdict")


if __name__ == "__main__":
    mode, *args = sys.argv[1:]
    if mode == "graph" and len(args) == 1:
        print(json.dumps(fingerprint(Path(args[0])), sort_keys=True))
    elif mode == "memory" and not args:
        print(json.dumps(memory(), sort_keys=True))
    elif mode == "capture" and len(args) == 3:
        capture(Path(args[0]), Path(args[1]), int(args[2]))
    else:
        sys.exit("expected graph ROOT, memory, or capture RUN OUTPUT OUTER_EXIT")
