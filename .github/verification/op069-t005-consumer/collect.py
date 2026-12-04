"""Run #61's stock phase command and retain fresh receipts in a private hosted job."""
import hashlib
import json
import os
from pathlib import Path
import stat
import subprocess
import sys
import tempfile
import time

PROBE = "d0ab7b25d9aafdc69df59af702052e76b80fa265"
PROBE_TREE = "d3683bf107b5425e531e41cf04da19e965193b4e"
FEATURE = "ops/061-overlay-motion-test"
PHASE = Path(FEATURE) / "reviews" / "phase-1"
RECEIPTS = ("tdd-check.json", "check-red-phase.log", "check-final-tests-on-base.log", "check-head.log")
LEDGER = ("base.sha", "red-commits", "test-scope.txt")
MAX_RECEIPT_BYTES = 192 * 1024
TRANSPORT = Path(__file__).resolve().parent


def output(*argv):
    return subprocess.check_output(argv, text=True).strip()


def bounded_bytes(path):
    metadata = path.stat(follow_symlinks=False)
    if not stat.S_ISREG(metadata.st_mode) or metadata.st_size > MAX_RECEIPT_BYTES:
        raise ValueError(f"receipt is not a bounded regular file: {path.name}")
    contents = path.read_bytes()
    if len(contents) != metadata.st_size:
        raise ValueError(f"receipt changed during collection: {path.name}")
    return contents


def digest(contents):
    return hashlib.sha256(contents).hexdigest()


def require(condition, message):
    if not condition:
        raise ValueError(message)


def write_json(path, record):
    path.write_text(json.dumps(record, sort_keys=True, indent=2) + "\n")


def validate_pin(expected):
    require(output("git", "rev-parse", "HEAD") == PROBE, "incorrect consumer revision")
    require(output("git", "rev-parse", "HEAD^{tree}") == PROBE_TREE, "incorrect consumer tree")
    require(output("git", "rev-parse", "HEAD^") == expected["consumer"], "incorrect original consumer parent")
    require(not output("git", "status", "--porcelain=v1"), "consumer source changed before replay")
    require(not Path("reports/story-evidence").exists(), "unexpected prior replay cache")
    require(not (PHASE / "replay-upstream.sha").exists(), "unexpected historical upstream")
    require((PHASE / "base.sha").read_text().strip() == expected["base"], "incorrect original phase base")
    require((PHASE / "red-commits").read_text().strip() == f"phase {expected['producer']}", "incorrect producer ledger")
    require((PHASE / "test-scope.txt").read_text().splitlines() == expected["headScope"]["paths"],
            "incorrect committed current scope")
    for path, entry in expected["runnerFilesToRestore"].items():
        require(output("git", "rev-parse", f"HEAD:{path}") == entry["blob"], "incorrect runner blob")
    for name in (*RECEIPTS, "red-phase.log"):
        require(digest(bounded_bytes(PHASE / name)) == expected["provenanceReceipts"][name]["sha256"],
                "archived receipt bytes changed before fresh replay")


def runtime():
    node = output("node", "--version")
    pnpm = output("pnpm", "--version")
    chromium = json.loads(output(
        "node", "-e",
        """
const fs = require('node:fs');
const path = require('node:path');
const local = require('node:module').createRequire(require.resolve('playwright'));
const registry = path.join(path.dirname(local.resolve('playwright-core/package.json')), 'browsers.json');
const headless = JSON.parse(fs.readFileSync(registry, 'utf8')).browsers.find(
  item => item.name === 'chromium-headless-shell'
);
console.log(JSON.stringify({ playwright: require('playwright/package.json').version, vitest: require('vitest/package.json').version, headless }));
""",
    ))
    require(node == "v26.13.0" and pnpm == "12.16.1", "unexpected Node or pnpm")
    require(chromium["vitest"] == "5.0.5", "unexpected Vitest version")
    require(chromium["playwright"] == "1.64.1" and chromium["headless"]["revision"] == "1248"
            and chromium["headless"]["browserVersion"] == "156.0.8078.4", "unexpected Playwright Chromium pin")
    return {"node": node, "pnpm": pnpm, **chromium}


def fresh_results(destination, expected):
    receipts = {}
    for name in RECEIPTS:
        contents = bounded_bytes(PHASE / name)
        sha256 = digest(contents)
        if sha256 == expected["provenanceReceipts"][name]["sha256"]:
            continue
        (destination / name).write_bytes(contents)
        receipts[name] = sha256
    require(digest(bounded_bytes(PHASE / "red-phase.log")) == expected["provenanceReceipts"]["red-phase.log"]["sha256"],
            "historical red receipt changed")
    for name in LEDGER:
        path = PHASE / name
        contents = bounded_bytes(path)
        tracked = subprocess.check_output(["git", "show", f"HEAD:{path}"])
        require(contents == tracked, f"source ledger changed during replay: {name}")
        (destination / name).write_bytes(contents)
    return receipts


def main():
    destination = Path(sys.argv[1])
    destination.mkdir()
    expected = json.loads((TRANSPORT / "expected-identities.json").read_text())
    identity = {
        "workflowHead": os.environ["GITHUB_SHA"],
        "run": int(os.environ["GITHUB_RUN_ID"]),
        "attempt": int(os.environ["GITHUB_RUN_ATTEMPT"]),
        "tested": PROBE,
        "tree": PROBE_TREE,
        "base": expected["base"],
        "producer": expected["producer"],
        "feature": FEATURE,
        "phase": 1,
        "vitestMaxWorkers": 1,
        "runnerOs": os.environ.get("RUNNER_OS"),
        "runnerArch": os.environ.get("RUNNER_ARCH"),
        "runnerImage": os.environ.get("ImageVersion"),
    }
    write_json(destination / "identity.json", identity)
    validate_pin(expected)
    identity["runtime"] = runtime()
    write_json(destination / "identity.json", identity)
    command = ["timeout", "--signal=TERM", "--kill-after=90s", "3600s",
               "bash", ".specify/extensions/story/scripts/tdd-check.sh", "1"]
    started = time.monotonic()
    with tempfile.TemporaryDirectory(prefix="s61.", dir="/tmp") as temporary:
        env = dict(os.environ, TMPDIR=temporary, VITEST_MAX_WORKERS="1",
                   SPECIFY_FEATURE_DIRECTORY=FEATURE, SPECIFY_FEATURE_NO_PERSIST="1")
        with tempfile.TemporaryFile() as stdout, tempfile.TemporaryFile() as stderr:
            run = subprocess.run(command, env=env, stdout=stdout, stderr=stderr, check=False)
            elapsed = time.monotonic() - started
            stdout_size = stdout.tell()
            stderr_size = stderr.tell()
            stdout.seek(0)
            stdout_matches = (
                stdout_size <= MAX_RECEIPT_BYTES
                and stdout.read(MAX_RECEIPT_BYTES) == bounded_bytes(PHASE / "tdd-check.json")
            )
    status = {
        "argv": command,
        "elapsedSeconds": elapsed,
        "exit": run.returncode,
        "stdoutMatchesCanonicalReport": stdout_matches,
        "stdoutBytes": stdout_size,
        "stderrBytes": stderr_size,
        "verified": False,
    }
    write_json(destination / "invocation.json", status)
    status["freshReceipts"] = fresh_results(destination, expected)
    write_json(destination / "invocation.json", status)
    if run.returncode != 0 or not stdout_matches or set(status["freshReceipts"]) != set(RECEIPTS):
        print("Canonical replay did not produce all fresh receipts through the ordinary command.", file=sys.stderr)
        return 2
    verification = subprocess.run(
        [sys.executable, "-E", str(TRANSPORT / "verify-result.py"),
         str(TRANSPORT / "expected-identities.json"), str(destination), PROBE],
        stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=False,
    )
    status["verified"] = verification.returncode == 0
    write_json(destination / "invocation.json", status)
    if not status["verified"]:
        print("Exact four-plus-four historical and complete six-file head proof did not pass.", file=sys.stderr)
        return 1
    print(verification.stdout.decode().strip())
    return 0


if __name__ == "__main__":
    sys.exit(main())
