"""Additional stock receipt checks for the exact two-file advisory baseline."""
from math import isfinite

TARGET_RANGES = {
    "gates/bin/plants.ts": ((768, 769), (832, 833)),
    "gates/lib/affected-manifests.ts": ((1, 30),),
}

def position(value):
    if not isinstance(value, dict):
        raise ValueError("a source position is not an object")
    coordinates = (value.get("line"), value.get("column"))
    if not all(type(item) is int and item > 0 for item in coordinates):
        raise ValueError("a source position has untyped or nonpositive coordinates")
    return coordinates


def inventory_size(files):
    # Stock 10.1.1 creates a file entry only when appending an actual test.
    if not files:
        raise ValueError("the stock test inventory is missing")
    ids = set()
    for entry in files.values():
        if not isinstance(entry, dict) or not isinstance(entry.get("tests"), list) or not entry["tests"]:
            raise ValueError("a stock test file has no typed test inventory")
        if "source" in entry and not isinstance(entry["source"], str):
            raise ValueError("a stock test file has untyped source")
        for test in entry["tests"]:
            if (not isinstance(test, dict) or not isinstance(test.get("id"), str)
                    or not test["id"] or not isinstance(test.get("name"), str)):
                raise ValueError("a stock test has an untyped identity")
            if test["id"] in ids:
                raise ValueError("a stock test ID is repeated")
            ids.add(test["id"])
            if "location" in test:
                location = test["location"]
                if not isinstance(location, dict):
                    raise ValueError("a stock test location is not an object")
                start = position(location.get("start"))
                if "end" in location and position(location["end"]) < start:
                    raise ValueError("a stock test location is reversed")
    return len(ids)


def validate(report, root, inherited_count):
    counts = inherited_count(report, root)
    config = report["config"]
    vitest = config.get("vitest", {})
    if not (
        config.get("ignoreStatic") is False
        and config.get("coverageAnalysis") == "perTest"
        and config.get("checkers") == ["typescript"]
        and config.get("plugins") == ["@stryker-mutator/vitest-runner", "@stryker-mutator/typescript-checker"]
        and config.get("tsconfigFile") == "tsconfig.json"
        and config.get("jsonReporter", {}).get("fileName") == "reports/mutation/mutation.json"
        and config.get("incremental") is False
        and config.get("disableBail") is False
        and config.get("thresholds") == {"high": 100, "low": 100, "break": 100}
        and vitest.get("configFile") == "vitest.mutation.config.ts"
        and vitest.get("related") is False
    ):
        raise ValueError("the report does not bind ordinary stock coverage and checking")
    if set(report["files"]) != TARGET_RANGES.keys():
        raise ValueError("the mixed baseline must report both exact selected files")
    tests = report["testFiles"]
    test_count = inventory_size(tests)
    rows = []
    for path, file in report["files"].items():
        if not file["mutants"]:
            raise ValueError("a mixed baseline source has no mutant rows")
        lines = file["source"].split("\n")
        for mutant in file["mutants"]:
            start = position(mutant["location"]["start"])
            end = position(mutant["location"]["end"])
            if start > end:
                raise ValueError("a mutant's source range is reversed")
            # Stock locationIncluded requires one selected range to contain both endpoints.
            if not any(low <= start[0] <= end[0] <= high for low, high in TARGET_RANGES[path]):
                raise ValueError("a mutant span is outside a single pinned effective range")
            for line, column in (start, end):
                if line > len(lines) or column > len(lines[line - 1].encode("utf-16-le")) // 2 + 1:
                    raise ValueError("a mutant column is outside the exact original source")
            if "static" in mutant and type(mutant["static"]) is not bool:
                raise ValueError("a mutant has an untyped static flag")
            if not all(isinstance(mutant.get(key), str) for key in ("id", "mutatorName", "replacement")):
                raise ValueError("a mutant has an untyped identity")
            duration = mutant.get("duration")
            completed = mutant.get("testsCompleted")
            if duration is not None and not (
                type(duration) in {int, float} and isfinite(duration) and duration >= 0
            ):
                raise ValueError("a mutant has a malformed duration")
            if completed is not None and not (type(completed) is int and completed >= 0):
                raise ValueError("a mutant has a malformed completed-test count")
            rows.append({
                "file": path, "id": mutant["id"], "status": mutant["status"],
                "operator": mutant["mutatorName"], "replacement": mutant["replacement"],
                "location": mutant["location"], "static": mutant.get("static"),
                "durationMs": duration, "testsCompleted": completed,
            })
    registration_timeouts = [
        row for row in rows
        if row["file"] == "gates/lib/affected-manifests.ts" and row["status"] == "Timeout"
        and 12 <= row["location"]["start"]["line"] <= 19
    ]
    return counts, {
        "testInventoryFiles": len(tests), "testInventoryTests": test_count, "rows": rows,
        "registrationTimeoutRows": len(registration_timeouts),
        "registrationTimeoutsWithMeasuredCost": sum(
            row["durationMs"] is not None and row["testsCompleted"] is not None
            for row in registration_timeouts
        ),
    }
