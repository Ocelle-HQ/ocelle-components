"""Git low-level content merge driver. Admit only complete reviewed pinned tuples."""

from hashlib import sha256
import json
from pathlib import Path
import re
import stat
import sys


def require(ok, label):
    if not ok:
        raise ValueError(label)


def load(path):
    info = path.lstat()
    require(stat.S_ISREG(info.st_mode) and info.st_size <= 2 * 1024**2, "bounded regular input required")
    return path.read_bytes()


def file_id(data):
    return sha256(data).hexdigest()


def run():
    manifest_path, evidence, ancestor, ours, theirs, pathname = sys.argv[1:]
    manifest = Path(manifest_path)
    root = manifest.parent.resolve(strict=True)
    spec = json.loads(load(manifest))
    require(re.fullmatch(r"[a-zA-Z0-9._/-]+", pathname) is not None, "unsafe path")
    row = spec.get(pathname)
    require(isinstance(row, dict), "unqualified path")
    inputs = [load(Path(filename)) for filename in (ancestor, ours, theirs)]
    actual = [file_id(data) for data in inputs]
    require(actual == row["inputSha256"], "ancestor, ours or theirs hash differs")
    if row["resolution"] is None:
        with Path(evidence).open("a") as log:
            log.write(json.dumps({"path": pathname, "inputSha256": actual, "outcome": "observed-unresolved"}) + "\n")
        return 1
    relative = Path(row["resolution"])
    require(relative == Path("resolutions") / pathname, "unqualified resolution path")
    resolved = (root / relative).resolve(strict=True)
    require(root in resolved.parents and not (root / relative).is_symlink(), "unsafe resolution path")
    body = load(resolved)
    require(file_id(body) == row["resolutionSha256"], "resolution hash differs")
    require(not re.search(rb"(?m)^(?:<{7,}|={7,}|>{7,})(?: |\r?$)", body), "unresolved conflict marker")
    with Path(evidence).open("a") as log:
        log.write(json.dumps({"path": pathname, "inputSha256": actual, "outcome": "approved",
                              "outputSha256": row["resolutionSha256"]}) + "\n")
    Path(ours).write_bytes(body)
    return 0


if __name__ == "__main__":
    try:
        sys.exit(run())
    except (ValueError, KeyError, TypeError, OSError):
        sys.stderr.write("exact replay merge input or resolution declined\n")
        sys.exit(1)
