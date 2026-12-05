"""Retain T017 exact stock capture, with narrowly reviewed mixed-range checking."""
from importlib.util import module_from_spec, spec_from_file_location
import json
from pathlib import Path
import sys

from mixed_report import TARGET_RANGES, validate

HERE = Path(__file__).parent
spec = spec_from_file_location("receipt_t017", HERE / "receipt-t017.py")
stock = module_from_spec(spec)
spec.loader.exec_module(stock)
stock.TARGETS = set(TARGET_RANGES)
stock_count = stock.count_report


def mixed_count(report, root):
    return validate(report, root, stock_count)[0]


stock.count_report = mixed_count
mode, *args = sys.argv[1:]
if mode == "graph" and len(args) == 1:
    print(json.dumps(stock.fingerprint(Path(args[0])), sort_keys=True))
elif mode == "memory" and not args:
    print(json.dumps(stock.memory(), sort_keys=True))
elif mode == "capture" and len(args) == 3:
    run, output, exit_status = Path(args[0]), Path(args[1]), int(args[2])
    stock.capture(run, output, exit_status)
    raw = stock.limited_file(output / "mutation.json", stock.REPORT_LIMIT)
    _, cost = validate(json.loads(raw), run / "checkout", stock_count)
    (output / "cost-evidence.json").write_text(json.dumps(cost, indent=2) + "\n")
else:
    sys.exit("expected graph ROOT, memory, or capture RUN OUTPUT OUTER_EXIT")
