"""Check the four new receipts from one authorized, fresh private #61 probe."""
import json
from pathlib import Path
import sys

expected_file, receipt_dir, probe_head = sys.argv[1:]
expected = json.loads(Path(expected_file).read_text())
receipts = Path(receipt_dir)

def first_line(name):
    with (receipts / name).open() as stream:
        return json.loads(stream.readline())

def selected(rows):
    return [(row["project"], row["file"]) for row in rows]

def assertion_key(row):
    source = row.get("source") or {}
    helper = row.get("helper") or {}
    return (row["project"], row["file"], row["test"], source.get("text"), source.get("occurrence"),
            helper.get("file"), helper.get("text"), helper.get("occurrence"))

def verify_assertions(rows):
    assert len(rows) == 4
    assert {assertion_key(row) for row in rows} == {
        assertion_key(row) for row in expected["historicalAssertions"]
    }
    assert {assertion_key(row): row["source"]["line"] for row in rows} == {
        assertion_key(row): row["source"]["line"] for row in expected["historicalAssertions"]
    }

def verify_legacy(identity):
    inputs = identity["inputs"]
    assert inputs["producer"] == expected["producer"] and inputs["candidate"] == probe_head
    assert inputs["base"] == inputs["replayBase"] == expected["base"] and inputs.get("upstream") is None
    assert inputs["descriptorBlob"] == expected["declarationBlob"]
    assert inputs["producerScopeBlob"] == expected["producerScope"]["committed"]["blob"]
    assert inputs["witnessPaths"] == expected["producerScope"]["paths"]
    declaration = json.loads(Path(expected_file).with_name("replay-legacy-inputs.json").read_text())
    assert inputs["support"] == [
        {**entry, "baseBlob": entry["producerBlob"] if index == 0 else None,
         "effectiveBlob": entry["producerBlob"], "effectiveMode": "100644"}
        for index, entry in enumerate(declaration["support"])
    ]
    assert {(row["path"], row["blob"], row["mode"]) for row in identity["witnesses"]} == {
        (row["file"], row["blob"], row["mode"]) for row in expected["historicalFiles"]
    }

report = first_line("tdd-check.json")
assert report["status"] == "pass" and report["problems"] == []
assert report["head"] == probe_head and report["base"] == expected["base"]
assert report["final_tests_on_base_exit"] == 1 and report["head_exit"] == 0
assert report["final_tests_on_scaffold_exit"] is None
assert report.get("replay_upstream") is None
assert len(report["red_commits"]) == 1
(red,) = report["red_commits"]
base = report["focused"]["base"]
head = report["focused"]["head"]
assert red["label"] == "phase" and red["sha"] == expected["producer"] and red["exit_code"] == 1
for name, record, status, revision in (
    ("red", red, "red", expected["producer"]),
    ("base", base, "red", expected["replayBase"]),
    ("head", head, "green", probe_head),
):
    filename = {"red": "check-red-phase.log", "base": "check-final-tests-on-base.log", "head": "check-head.log"}[name]
    header = first_line(filename)
    assert record["resumed"] is False
    assert header["revision"] == revision and header["mode"] == name
    assert header["input"] == record["input"]
    assert record["evidence"]["status"] == status and header["evidence"] == record["evidence"]
    assert header["selected"] == record["selected"]
    if name == "head":
        assert "legacy" not in record and "legacy" not in header and header.get("overlay") is None
        assert sorted(selected(record["selected"])) == sorted(selected(expected["finalFiles"]))
        assert record["evidence"]["assertions"] == []
    else:
        assert selected(record["selected"]) == selected(expected["historicalFiles"])
        assert header.get("overlay") == (probe_head if name == "base" else None)
        assert header["legacy"] == record["legacy"]
        verify_legacy(record["legacy"])
        verify_assertions(record["evidence"]["assertions"])
assert base["legacy"]["selected"] == red["selected"]
print("Verified exact producer and replay-base four-assertion identities, and independent complete six-file head.")
