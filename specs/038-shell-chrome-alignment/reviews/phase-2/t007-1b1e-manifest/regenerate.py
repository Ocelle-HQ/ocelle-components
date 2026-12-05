import copy
import json
from pathlib import Path
import sys

old_main, new_main = map(Path, sys.argv[1:])
manifest_path = "packages/elements/custom-elements.json"
rail = "src/ocelle-personal-rail.ts"
names = (
    "fail-lost-attribute", "fail-undescribed-attribute", "fail-undescribed-css-part",
    "fail-undescribed-css-property", "fail-undescribed-event", "fail-undescribed-property",
    "fail-undescribed-slot", "pass-reordered",
)


def module(doc):
    return next(row for row in doc["modules"] if row["path"] == rail)


def declaration(doc):
    return next(row for row in module(doc)["declarations"] if row.get("tagName") == "ocelle-personal-rail")


def reverse_keys(value):
    if isinstance(value, dict):
        return {key: reverse_keys(item) for key, item in reversed(value.items())}
    return value


def serialise(value):
    return json.dumps(value, ensure_ascii=False, indent=2) + "\n"


before = json.loads(old_main.read_bytes())
generated = json.loads(new_main.read_bytes())
stripped = copy.deepcopy(generated)
additions = []
for field, name in (("attributes", "divider-at-end"), ("members", "dividerAtEnd")):
    entries = declaration(stripped)[field]
    matches = [index for index, row in enumerate(entries) if row.get("name") == name]
    assert len(matches) == 1
    index = matches[0]
    entry = entries.pop(index)
    assert entry["description"].strip()
    additions.append((field, index, entry))
assert stripped == before, "stock manifest generation changed unrelated public surface"
assert additions[0][2]["fieldName"] == "dividerAtEnd"
assert additions[1][2]["attribute"] == "divider-at-end"
for name in names:
    fixture = Path("gates/plants/manifest") / name / "tree" / manifest_path
    original = fixture.read_text()
    overlay = json.loads(original)
    assert serialise(overlay) == original, f"nonstandard original formatting for {name}"
    assert module(overlay) == module(before), f"preexisting rail delta in {name}"
    for field, index, entry in additions:
        declaration(overlay)[field].insert(index, reverse_keys(entry) if name == "pass-reordered" else entry)
    assert module(overlay) == module(generated)
    fixture.write_text(serialise(overlay))
