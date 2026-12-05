"""Inert provisioning-only draft, requiring independent publisher digest pins."""
import argparse
import base64
import ctypes
import hashlib
import json
import os
from pathlib import Path
import re
import selectors
import shutil
import signal
import ssl
import subprocess
import stat
import types
import sys
import tarfile
import tempfile
import time
from urllib.error import HTTPError
from urllib.request import HTTPRedirectHandler, HTTPSHandler, ProxyHandler, Request, build_opener

HEAD = "09dd69701fceecfce656c2dfb39c93ad50b09748"
TREE = "7f328c90868237a11392a23257eb1ef4cfc43f38"
BASE = "bba4a28db59585c8eebb9ee4ab8c306666359428"
PREVIEW = "3d5cb2edf03a760dd177d7b56967af18cc13562d"
REMOTE = "https://github.com/Ocelle-HQ/ocelle-components.git"
BRANCH = "refs/heads/advisory/56-tooltip-provisioning-headless-path-09dd697"
WORKFLOW = ".github/workflows/tooltip-provisioning-evidence.yml"
# Independently checked exact publisher distribution metadata.
NODE_DIST_SHA256 = "5848553868b402d3fabb5b09270649977780a390f832155721025a08b5104455"
PNPM_WRAPPER_DIST_INTEGRITY = "sha512-CR0d7nknV1Zhsl2rPCrjHK/BxU1rce1qZgDPDByxBDSkR+rhQBXxsj4ua+3u1535SpMuIWTSgyKA3OP7MvZW0Q=="
PNPM_PAYLOAD_DIST_INTEGRITY = "sha512-RK//8ZLcXGW8A2k8bQOXZDBN1Qu92zN4dYnG1bzj1zoQ1fkZ6jNzZ1AvXtsfGVma795CJtvoaF5bLXf4l/FIUw=="
NODE_URL = "https://nodejs.org/dist/v26.13.0/node-v26.13.0-linux-x64.tar.gz"
NODE_PROVIDER_RELEASE = {
    "assetId": 700265296,
    "tag": "26.13.0-41378513395",
    "reportedPackageSha256": "a7511cc4a13d9812d011c6a2315dabf4623f6288654085ace80167fb8c7f614b",
    "reportedPackageBytes": 63334061,
}
WRAPPER_URL = "https://registry.npmjs.org/pnpm/-/pnpm-12.16.1.tgz"
PAYLOAD_URL = "https://registry.npmjs.org/@pnpm/exe.linux-x64/-/exe.linux-x64-12.16.1.tgz"
BROWSERS = {
    "chromium": ("chromium", "1248", "156.0.8078.4", "chromium-1248/chrome-linux64/chrome", 301186376,
                 "377a9fc07b495c3b8d0ab8ec1fdfd153641759f9756fea34d8dfce4de82f5025"),
    "headless": ("chromium-headless-shell", "1248", "156.0.8078.4", "chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell", 207474000,
                "4fa61f0ba0b4f89b7bec242c32ca16d3bccf69dbfef0651924a9ba8fede5f9d6"),
    "ffmpeg": ("ffmpeg", "1013", None, "ffmpeg-1013/ffmpeg-linux", 5270472,
              "e829f7f8c497178109f4a388247b778a86637bf075d7bba5834c797a9d61a269"),
}
REFERENCE_COMMITS = ["21f04b73e012e2597d04db135ca1ab46ab78bd73", "e728a7003be1af8ee6c22d99f42174608373c6c8"]
ps = Path("/usr/bin/ps")
stop = None
diagnostic = ("invocation", "arguments")
PATHS = {
    "packages/elements/src/tooltip-button.ts": "f5a686e96f3c7538c90dbd51ad2de57429ee3426",
    "pnpm-lock.yaml": "7b883ac9dbdd3866f907a7102f401575bb1f1a69",
    ".node-version": "1dda03ddb06ad1c7da5b913539290187eb7fc5aa",
    "stryker.elements.config.json": "f1a52542503f80fbe36da9271db6b1ebb7846957",
    "vitest.mutation.elements.config.ts": "1f258ed297a5a7e8e932e8f54b016d75cae4ef48",
    "vitest.config.ts": "17893af3f8df99853603ce595573c5b5a46fe60d",
    "gates/lib/mutation/coverage.ts": "1db0a41ef0f02f8749d292b9e4beec88bd53dfb0",
    "gates/lib/mutation/ranges.ts": "8e354f2930fb89eed13c3daa8fbe57dffcddbae5",
    "gates/bin/mutation.ts": "9a446d3bab8ad2559d50430758f267c50fb05899",
    "gates/lib/spawn.ts": "644e2f94383350839d1e8e5e085b18bca5975e48",
    ".github/actions/setup/action.yml": "3c8211a282364e46895d9bdc0d173f85402fddbf",
    ".github/workflows/ci.yml": "ca6d20036f6bc61ba3f4116f68574796dfbebf52",
}
PACKAGE_PATHS = {
    "strykerCli": "node_modules/@stryker-mutator/core/bin/stryker.js",
    "strykerAdapter": "node_modules/@stryker-mutator/vitest-runner/package.json",
    "strykerChecker": "node_modules/@stryker-mutator/typescript-checker/package.json",
    "vitest": "node_modules/vitest/package.json",
    "playwright": "node_modules/playwright/package.json",
}
VERSIONS = {
    "strykerAdapter": "10.1.1", "strykerChecker": "10.1.1",
    "vitest": "5.0.5", "playwright": "1.64.1",
}

RESOURCE_SAMPLER_SHA256 = "64c5a70e478c8824700114864ae66aebdbef2b78a020a0fe47c1277159c177f2"
EXPECTED_IMAGE = "20261129.29.1"


def load_sampler():
    path = Path(__file__).with_name("tooltip-provisioning-resources.py")
    cap = 64 * 1024
    fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK | os.O_CLOEXEC)
    with os.fdopen(fd, "rb") as stream:
        info = os.fstat(stream.fileno())
        require(stat.S_ISREG(info.st_mode) and 0 < info.st_size <= cap, "resource sampler source shape")
        source = stream.read(cap + 1)
    require(len(source) == info.st_size and hashlib.sha256(source).hexdigest() == RESOURCE_SAMPLER_SHA256,
            "resource sampler source drift")
    module = types.ModuleType("tooltip_provisioning_resources")
    module.__file__ = str(path)
    sys.modules[module.__name__] = module
    exec(compile(source, str(path), "exec"), module.__dict__)
    return module


class ResourceGuard:
    def __init__(self, module, descriptor, subject_descriptor):
        self.module = module
        self.descriptor = descriptor
        self.subject_descriptor = subject_descriptor
        self.binding = None
        self.count = 0

    def sample(self, *, initial=False, leader=None):
        prior = diagnostic
        try:
            measured, leader_ticks = self.module.admit_readiness(
                self.descriptor, self.subject_descriptor, initial=initial, leader=leader
            )
        except (OSError, UnicodeError, ValueError, IndexError):
            checkpoint("resources", self.module.status)
            raise
        checkpoint("resources", "allocation-binding")
        if initial:
            require(self.binding is None, "duplicate initial resource admission")
            self.binding = measured.binding
        require(self.binding is not None and measured.binding == self.binding,
                "resource authority or limit identity changed across samples")
        self.count += 1
        checkpoint(*prior)
        return leader_ticks

    def receipt(self):
        require(self.binding is not None and self.count >= 5, "incomplete same-allocation resource checks")
        return {
            "scope": "same-process-guest-cgroup-v2-live",
            "checksPassed": self.count,
            "diskFilesystems": ["private", "tmp", "subject"],
            "setupProcessObservation": "owned-direct-leader-verified; descendants-drained",
            "memoryFloorBytes": self.module.MEMORY_FLOOR,
            "initialDiskFloorBytes": self.module.INITIAL_DISK_FLOOR,
            "runningDiskFloorBytes": self.module.RUNNING_DISK_FLOOR,
            "samplerSha256": RESOURCE_SAMPLER_SHA256,
            "priorIdleMeasurementReceipt": "0c6133d23c4a00a29956aafa042612bee1ffaecd",
        }


def raw_identity(pid):
    try:
        # comm can contain spaces and right parentheses; fields after its last
        # delimiter start at state (field 3), PPID (4), start ticks (22).
        stat = Path(f"/proc/{pid}/stat").read_text(errors="surrogateescape")
    except (FileNotFoundError, ProcessLookupError):
        return None
    if not stat.startswith(f"{pid} ("):
        raise RuntimeError("unexpected proc identity")
    fields = stat.rsplit(") ", 1)[1].split()
    return int(fields[1]), int(fields[19])


def census():
    monitor = os.getpid()
    process = subprocess.Popen(
        [str(ps), "--no-headers", "--ppid", str(monitor), "-o", "pid=,ppid="],
        stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
        env={"LC_ALL": "C"},
    )
    try:
        code, stdout, stderr = collect_metadata(process, 2, honour_stop=False)
    finally:
        if process.poll() is None:
            process.kill()
        process.wait(timeout=2)
    require(code in (0, 1) and not stderr, "invalid private child census")
    candidates = {}
    for row in stdout.decode().splitlines():
        try:
            pid, ppid = map(int, row.split())
        except ValueError as exc:
            raise RuntimeError("invalid child census row") from exc
        if pid <= 1 or ppid != monitor:
            raise RuntimeError("unexpected census ownership")
        identity = raw_identity(pid)
        if identity is not None and identity[0] == monitor:
            candidates[pid] = identity
    return candidates


def signal_children(sig):
    signalled = set()
    for child, identity in census().items():
        try:
            fd = os.pidfd_open(child)
            try:
                if raw_identity(child) == identity:
                    signal.pidfd_send_signal(fd, sig)
                    signalled.add(child)
            finally:
                os.close(fd)
        except ProcessLookupError:
            continue
    return signalled


def no_waitable_children():
    # Caller must collect its Popen leader first to retain the wrapper result.
    try:
        while os.waitpid(-1, os.WNOHANG)[0]:
            pass
    except ChildProcessError:
        return True
    return False


def drain(process):
    start = time.monotonic()
    stable = 0
    late = False
    while stable < 2:
        process.poll()
        elapsed = time.monotonic() - start
        try:
            if process.returncode is not None and no_waitable_children() and not census():
                stable += 1
            else:
                stable = 0
                signal_children(signal.SIGTERM if elapsed < 12 else signal.SIGKILL)
        except (OSError, RuntimeError, subprocess.SubprocessError):
            stable = 0
            print("Teardown census failed.", file=sys.stderr, flush=True)
            # If no child remains, the kernel ECHILD result is independently
            # authoritative. Fail the evidence and record this degraded path.
            if process.returncode is not None and no_waitable_children():
                return False
        if elapsed >= 20 and not late:
            print("Process cleanup exceeded bound; retaining lock until private descendants exit.", file=sys.stderr, flush=True)
            late = True
        time.sleep(0.1)
    return not late




def checkpoint(stage, check):
    global diagnostic
    diagnostic = (stage, check)


def require(condition, label):
    if not condition:
        raise RuntimeError(label)


def on_signal(signum, _frame):
    global stop
    stop = signum


def sha(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def collect_metadata(process, seconds, *, honour_stop):
    deadline = time.monotonic() + seconds
    streams = {process.stdout: bytearray(), process.stderr: bytearray()}
    cap = 64 * 1024
    try:
        with selectors.DefaultSelector() as mux:
            for stream in streams:
                os.set_blocking(stream.fileno(), False)
                mux.register(stream, selectors.EVENT_READ)
            code = process.poll()
            while mux.get_map() or code is None:
                remaining = deadline - time.monotonic()
                require(remaining > 0 and (not honour_stop or stop is None), "metadata command deadline")
                for event, _ in mux.select(min(0.1, remaining)):
                    stream = event.fileobj
                    retained = streams[stream]
                    data = os.read(stream.fileno(), min(8192, cap - len(retained) + 1))
                    if not data:
                        mux.unregister(stream)
                        continue
                    require(len(retained) + len(data) <= cap, "metadata command output cap")
                    retained.extend(data)
                code = process.poll()
        return code, bytes(streams[process.stdout]), bytes(streams[process.stderr])
    finally:
        for stream in streams:
            stream.close()


def command(argv, env, cwd=Path("/"), deadline=15):
    process = subprocess.Popen(argv, env=env, cwd=cwd, stdin=subprocess.DEVNULL,
                               stdout=subprocess.PIPE, stderr=subprocess.PIPE, start_new_session=True)
    try:
        code, stdout, stderr = collect_metadata(process, deadline, honour_stop=True)
        require(code == 0 and not stderr, "trusted metadata command failed")
        return stdout.decode().strip()
    finally:
        require(drain(process), "metadata command descendants could not be certified drained")


def event_facts():
    expected = {"GITHUB_REPOSITORY": "Ocelle-HQ/ocelle-components",
                "GITHUB_EVENT_NAME": "push", "GITHUB_REF": BRANCH, "GITHUB_RUN_ATTEMPT": "1",
                "GITHUB_WORKFLOW_REF": f"Ocelle-HQ/ocelle-components/{WORKFLOW}@{BRANCH}",
                "RUNNER_OS": "Linux", "RUNNER_ARCH": "X64", "RUNNER_ENVIRONMENT": "github-hosted",
                "GITHUB_ACTOR": "MOES-Media", "GITHUB_ACTOR_ID": "34285209",
                "GITHUB_TRIGGERING_ACTOR": "MOES-Media", "GITHUB_JOB": "provisioning-evidence"}
    checkpoint("admission", "event-environment")
    require(all(os.environ.get(k) == v for k, v in expected.items()), "host event identity drift")
    oid = os.environ["GITHUB_SHA"]
    require(re.fullmatch(r"[a-f0-9]{40}", oid) and os.environ["GITHUB_WORKFLOW_SHA"] == oid,
            "host workflow identity drift")
    checkpoint("admission", "branch-creation-payload")
    event_path = Path(os.environ["GITHUB_EVENT_PATH"])
    require(event_path.is_file() and event_path.stat().st_size <= 1024 * 1024, "unexpected event payload")
    event = json.loads(event_path.read_bytes())
    require(event.get("created") is True and event.get("deleted") is False
            and event.get("before") == "0" * 40 and event.get("ref") == BRANCH
            and event.get("after") == oid and event.get("forced") is False
            and event["repository"]["full_name"] == expected["GITHUB_REPOSITORY"]
            and event["sender"]["login"] == "MOES-Media" and event["sender"]["id"] == 34285209,
            "event does not identify a fresh branch creation")
    checkpoint("admission", "provider-image-metadata")
    require(re.fullmatch(r"[0-9]{1,20}", os.environ["GITHUB_RUN_ID"])
            and os.environ["ImageVersion"] == EXPECTED_IMAGE, "provider identity malformed")
    return {"carrier": oid, "run": int(os.environ["GITHUB_RUN_ID"]), "attempt": 1,
            "imageVersion": os.environ["ImageVersion"], "arch": "x64", "workflowPath": WORKFLOW}


def git_env():
    return {"PATH": "/usr/bin:/bin", "HOME": "/nonexistent", "LC_ALL": "C",
            "GIT_CONFIG_NOSYSTEM": "1", "GIT_CONFIG_GLOBAL": "/dev/null",
            "GIT_NO_REPLACE_OBJECTS": "1", "GIT_TERMINAL_PROMPT": "0"}


def subject_facts(workspace, expect_clean=True):
    env = git_env()
    subject = workspace / "subject"
    def git(*args):
        return command(["/usr/bin/git", "-C", subject, *args], env)
    checkpoint("subject", "checkout-identity")
    require(git("rev-list", "--parents", "-n1", "HEAD") == f"{HEAD} {BASE} {PREVIEW}"
            and git("rev-parse", "HEAD^{tree}") == TREE
            and not git("status", "--porcelain", "--untracked-files=normal" if expect_clean else "--untracked-files=no"),
            "subject checkout drift")
    checkpoint("subject", "protected-files")
    for path, oid in PATHS.items():
        require(git("hash-object", "--no-filters", "--", path) == oid, "protected setup blob drift")
    require(json.loads((subject / "package.json").read_bytes())["packageManager"] == "pnpm@12.16.1",
            "package manager lock drift")
    checkpoint("subject", "public-refs")
    refs = command(["/usr/bin/git", "-c", "credential.helper=", "-c", "http.followRedirects=false",
                    "ls-remote", REMOTE, "refs/heads/main", "refs/pull/145/head", "refs/pull/145/merge", BRANCH],
                   env, deadline=25)
    expected_refs = {"refs/heads/main": BASE, "refs/pull/145/head": PREVIEW, "refs/pull/145/merge": HEAD,
                     BRANCH: os.environ["GITHUB_SHA"]}
    require(sorted(refs.splitlines()) == sorted(f"{oid}\t{name}" for name, oid in expected_refs.items()),
            "public base, PR head or synthetic merge ref drift")
    return {"head": HEAD, "tree": TREE, "parents": [BASE, PREVIEW], "publicRefs": expected_refs,
            "lockBlob": PATHS["pnpm-lock.yaml"], "lockSha256": sha(subject / "pnpm-lock.yaml")}


def publisher_pins():
    checkpoint("admission", "publisher-pins")
    require(re.fullmatch(r"[a-f0-9]{64}", NODE_DIST_SHA256) is not None, "reviewed Node distribution hash absent")
    for value in (PNPM_WRAPPER_DIST_INTEGRITY, PNPM_PAYLOAD_DIST_INTEGRITY):
        require(re.fullmatch(r"sha512-[A-Za-z0-9+/]{86}==", value) is not None, "reviewed npm distribution integrity absent")


class NoFollow(HTTPRedirectHandler):
    def reject_redirect(self, req, fp, code, message, headers):
        raise HTTPError(req.full_url, code, message, headers, fp)

    http_error_301 = reject_redirect
    http_error_302 = reject_redirect
    http_error_303 = reject_redirect
    http_error_307 = reject_redirect
    http_error_308 = reject_redirect


def acquire(url, cap, target, expected):
    algorithm = "sha512" if expected.startswith("sha512-") else "sha256"
    digest = hashlib.new(algorithm)
    client = build_opener(ProxyHandler({}), HTTPSHandler(context=ssl.create_default_context()), NoFollow())
    deadline = time.monotonic() + 55
    try:
        response = client.open(Request(url, headers={"Accept-Encoding": "identity"}), timeout=12)
    except HTTPError as error:
        error.close()
        raise RuntimeError("publisher acquisition failed") from None
    with response, target.open("xb") as file:
        sizes = response.headers.get_all("Content-Length", [])
        require(response.status == 200 and response.url == url and response.headers.get("Content-Encoding","identity") == "identity"
                and len(sizes) == 1 and re.fullmatch(r"[0-9]{1,9}", sizes[0]), "invalid publisher body framing")
        size = int(sizes[0])
        require(0 < size <= cap, "unexpected publisher archive size")
        remaining = size
        while remaining:
            require(stop is None and time.monotonic() < deadline, "publisher acquisition deadline")
            chunk = response.read1(min(256 * 1024, remaining))
            require(bool(chunk), "truncated publisher archive")
            digest.update(chunk)
            file.write(chunk)
            remaining -= len(chunk)
        require(not response.read1(1), "excess publisher bytes")
    actual = digest.hexdigest() if algorithm == "sha256" else "sha512-" + base64.b64encode(digest.digest()).decode()
    require(actual == expected, "publisher distribution checksum mismatch")


def reviewed_members(path, members):
    found = {}
    total = 0
    with tarfile.open(path, "r|gz") as archive:
        for i, member in enumerate(archive):
            total += member.size
            require(i < 24000 and total <= 320 * 1024**2 and stop is None, "publisher tar census exceeded")
            if member.name not in members:
                continue
            require(member.name not in found and member.isfile() and 0 < member.size <= 180 * 1024**2,
                    "invalid publisher tar member")
            with archive.extractfile(member) as stream:
                found[member.name] = hashlib.file_digest(stream, "sha256").hexdigest()
    require(set(found) == set(members), "publisher archive members absent")
    return found


def verified_pnpm_members(archive_path):
    found = {}
    manifest = None
    with tarfile.open(archive_path, "r|gz") as archive:
        total = 0
        seen = set()
        for entry in archive:
            require(entry.name not in seen and entry.isfile()
                    and re.fullmatch(r"package/[a-zA-Z0-9_.-]{1,100}", entry.name)
                    and entry.name != "package/.." and entry.size > 0, "unexpected pnpm archive record")
            seen.add(entry.name)
            total += entry.size
            require(len(seen) <= 4 and total <= 64 * 1024**2 and stop is None, "native pnpm archive inventory drift")
            with archive.extractfile(entry) as stream:
                prefix = stream.read(20)
                if entry.name == "package/package.json":
                    require(20 <= entry.size <= 16384, "native pnpm package manifest size")
                    data = prefix + stream.read()
                    manifest = hashlib.sha256(data).hexdigest()
                    meta = json.loads(data)
                    require(meta["name"] == "@pnpm/exe.linux-x64" and meta["version"] == "12.16.1"
                            and meta["os"] == ["linux"] and meta["cpu"] == ["x64"], "publisher metadata drift")
                elif len(prefix) == 20 and prefix[:7] == b"\x7fELF\x02\x01\x01":
                    require(entry.mode & 0o111 and int.from_bytes(prefix[18:20], "little") == 62,
                            "publisher native member ELF drift")
                    h = hashlib.sha256(prefix)
                    while chunk := stream.read(256 * 1024):
                        require(stop is None,"native pnpm member read interrupted")
                        h.update(chunk)
                    found[entry.name.removeprefix("package/")] = h.hexdigest()
    require(len(seen) == 4 and len(found) == 1 and manifest is not None, "unique native package executable absent")
    member, = found
    return member, found[member], manifest


def executable(path, *, report=None):
    if report is not None:
        report("executable-mode")
    require(path.is_file() and os.access(path, os.X_OK), "installed executable absent")
    if report is not None:
        report("elf-header")
    with path.open("rb") as f:
        h = f.read(20)
    require(len(h) == 20 and h[:7] == b"\x7fELF\x02\x01\x01" and int.from_bytes(h[18:20], "little") == 62,
            "installed executable architecture mismatch")
    if report is not None:
        report("reference-digest")
    return sha(path)


def safe_path(root, path):
    actual = path.resolve(strict=True)
    require(actual.is_relative_to(root) and re.fullmatch(r"[a-zA-Z0-9@._/+-]{1,512}", str(actual)),
            "installed component escaped approved root")
    return actual


def tooling(private, subject, env):
    checkpoint("tools", "node-resolution")
    node = safe_path(Path("/opt/hostedtoolcache/node"), Path(shutil.which("node") or ""))
    toolroot = Path("/home/runner/setup-pnpm")
    pnpm_home = toolroot / "node_modules/.bin"
    updated_bin = pnpm_home / "bin"
    shim = updated_bin / "pnpm"
    checkpoint("tools", "pnpm-command-resolution")
    require(os.environ.get("PNPM_HOME") == str(pnpm_home)
            and os.environ.get("PROVISION_PNPM_BIN_DEST") == str(updated_bin)
            and shutil.which("pnpm") == str(shim), "pnpm self-update resolution drift")
    shim_real = safe_path(toolroot, shim)
    # The action's bootstrap remains in PNPM_HOME. Self-update writes the target
    # command in PNPM_HOME/bin and installs the package into PNPM_HOME/global.
    checkpoint("tools", "pnpm-package-topology")
    manifests = {safe_path(toolroot, p) for p in (pnpm_home / "global/v11").glob(
        "*/node_modules/.pnpm/*/node_modules/@pnpm/exe.linux-x64/package.json")}
    payload_archive = private / "pnpm-payload.tgz"
    checkpoint("tools", "pnpm-publisher-transfer")
    acquire(PAYLOAD_URL, 35 * 1024**2, payload_archive, PNPM_PAYLOAD_DIST_INTEGRITY)
    checkpoint("tools", "pnpm-archive-members")
    member, payload_sha, manifest_sha = verified_pnpm_members(payload_archive)
    payload_archive.unlink()
    checkpoint("tools", "pnpm-installed-member")
    matches = {p for p in manifests if sha(p) == manifest_sha}
    require(len(matches) == 1, "verified installed native pnpm package not uniquely resolved")
    manifest, = matches
    payload = safe_path(manifest.parent, manifest.parent / member)
    require(executable(payload) == payload_sha, "installer native pnpm differs from publisher bytes")
    # The updated command may be a generated script; take its observed bytes
    # and bind the actual reviewed native payload used for every stock command.
    checkpoint("tools", "node-installed-elf")
    expected = {"node": executable(node), "pnpm": payload_sha, "pnpmManifest": manifest_sha}
    archive = private / "node.tgz"
    checkpoint("tools", "node-publisher-transfer")
    acquire(NODE_URL, 75 * 1024**2, archive, NODE_DIST_SHA256)
    checkpoint("tools", "node-archive-member")
    wanted = {"node-v26.13.0-linux-x64/bin/node": expected["node"]}
    require(reviewed_members(archive, wanted) == wanted, "installed Node differs from upstream archive member")
    archive.unlink()
    wrapper = private / "pnpm-wrapper.tgz"
    checkpoint("tools", "pnpm-distribution-reference")
    acquire(WRAPPER_URL, 2 * 1024**2, wrapper, PNPM_WRAPPER_DIST_INTEGRITY)
    wrapper.unlink()
    checkpoint("tools", "node-version")
    require(command([node, "--version"], env) == "v26.13.0", "Node version drift")
    checkpoint("tools", "pnpm-version")
    require(command([payload, "--version"], env, subject) == "12.16.1", "pnpm version drift")
    checkpoint("tools", "system-tool-inventory")
    return (node, payload, {
        "node": {"path": str(node), "sha256": expected["node"], "distributionSha256": NODE_DIST_SHA256, "version": "26.13.0",
                 "providerReleaseMetadata": NODE_PROVIDER_RELEASE},
        "pnpmInstallRoot": str(toolroot),
        "pnpmShim": {"path": str(shim),"resolvedPath":str(shim_real),"sha256":sha(shim_real)},
        "pnpmBootstrapPath": str(pnpm_home / "pnpm"),
        "pnpmPayload": {"path": str(payload),"sha256":expected["pnpm"],"version":"12.16.1"},
        "pnpmPayloadManifest": {"path": str(manifest),"sha256":expected["pnpmManifest"]},
        "pnpmPublisher": {"wrapperReferenceIntegrity": PNPM_WRAPPER_DIST_INTEGRITY,
                          "payloadIntegrity": PNPM_PAYLOAD_DIST_INTEGRITY},
        "ps": system_tool("/usr/bin/ps", "procps"), "openssl": system_tool("/usr/bin/openssl","openssl"),
    })


def system_tool(name, package):
    path = Path(name).resolve(strict=True)
    require(path == Path(name), "system tool path drift")
    version = command(["/usr/bin/dpkg-query","-W","-f=${Package} ${Version} ${Architecture}",package],git_env())
    require(re.fullmatch(r"[A-Za-z0-9. :+~-]{1,160}",version) is not None,"unsafe package metadata")
    return {"path": name,"sha256": executable(path),"package":version,"publisherMemberVerified":False}


def bounded_setup(argv, env, subject, guard, timebox):
    expires = time.monotonic() + timebox
    guard.sample()
    require(time.monotonic() < expires and stop is None, "setup interrupted or exceeded deadline")
    with selectors.DefaultSelector() as mux:
        child = subprocess.Popen(argv, cwd=subject, env=env, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE,
                                 stderr=subprocess.PIPE, start_new_session=True)
        counters = {}
        pidfd = None
        try:
            checkpoint_before_leader = diagnostic
            checkpoint("resources", "stock-leader-pidfd")
            pidfd = os.pidfd_open(child.pid)
            leader = guard.module.Leader(child.pid, pidfd)
            ticks = guard.sample(leader=leader)
            require(ticks is not None, "setup leader binding incomplete")
            leader = guard.module.Leader(child.pid, pidfd, ticks)
            checkpoint(*checkpoint_before_leader)
            for stream in (child.stdout,child.stderr):
                os.set_blocking(stream.fileno(),False)
                mux.register(stream,selectors.EVENT_READ)
                counters[stream.fileno()] = 0
            status = None
            while mux.get_map() or status is None:
                require(time.monotonic() < expires and stop is None, "setup interrupted or exceeded deadline")
                guard.sample(leader=leader)
                require(time.monotonic() < expires and stop is None, "setup interrupted or exceeded deadline")
                for event, _ in mux.select(0.2):
                    stream = event.fileobj
                    chunk = os.read(stream.fileno(),65536)
                    if not chunk:
                        mux.unregister(stream)
                        continue
                    counters[stream.fileno()] += len(chunk)
                    require(counters[stream.fileno()] <= 512*1024, "setup stream cap")
                status = child.poll()
            require(status == 0, "stock setup failed")
        finally:
            if pidfd is not None:
                os.close(pidfd)
            child.stdout.close()
            child.stderr.close()
            require(drain(child), "setup descendants could not be certified drained")
    guard.sample()
    require(time.monotonic() < expires and stop is None, "setup interrupted or exceeded deadline")
    return {"exit": 0, "stdoutBytes": next(iter(counters.values())), "stderrBytes": list(counters.values())[1]}


def inventory(node, subject, browser_root, env, *, phase):
    require(phase in ("online-inventory", "offline-inventory"), "unknown inventory phase")
    previous_diagnostic = diagnostic

    root = subject / "node_modules"
    result = {}
    for key, rel in PACKAGE_PATHS.items():
        checkpoint(phase, f"{key}-path")
        path = safe_path(root, subject / rel)
        checkpoint(phase, f"{key}-digest")
        result[key] = {"path": str(path.relative_to(subject)),"sha256":sha(path)}
        if key in VERSIONS:
            checkpoint(phase, f"{key}-version")
            require(json.loads(path.read_bytes())["version"] == VERSIONS[key],"locked package version drift")
    checkpoint(phase, "stryker-core-manifest-path")
    core = safe_path(root, subject/"node_modules/@stryker-mutator/core/package.json")
    checkpoint(phase, "stryker-core-manifest-version")
    require(json.loads(core.read_bytes())["version"]=="10.1.1","Stryker manifest version drift")
    checkpoint(phase, "stryker-core-manifest-digest")
    result["strykerCoreManifest"]={"path":str(core.relative_to(subject)),"sha256":sha(core)}
    for key in ("strykerAdapter","strykerChecker"):
        package=subject/result[key]["path"]
        checkpoint(phase, f"{key}-export")
        rel=json.loads(package.read_bytes())["exports"]["."]
        require(rel=="./dist/src/index.js","adapter/checker entrypoint drift")
        checkpoint(phase, f"{key}-entry-path")
        entry=safe_path(package.parent,package.parent/rel)
        checkpoint(phase, f"{key}-entry-digest")
        result[key+"Entry"]={"path":str(entry.relative_to(subject)),"sha256":sha(entry)}
    resolver = "import { createRequire } from 'node:module';process.stdout.write(createRequire(process.argv[1]).resolve('playwright-core/package.json'));"
    checkpoint(phase, "playwright-core-resolver")
    resolved = command([node,"--input-type=module","-e",resolver,subject/result["playwright"]["path"]],env,subject)
    checkpoint(phase, "playwright-core-resolver-path")
    manifest = safe_path(root, Path(resolved))
    checkpoint(phase, "playwright-core-manifest-shape")
    require(manifest.name=="package.json" and manifest.parent.name=="playwright-core","unexpected package topology")
    checkpoint(phase, "playwright-core-manifest-version")
    meta=json.loads(manifest.read_bytes())
    require(meta["name"]=="playwright-core" and meta["version"]=="1.64.1","Playwright core drift")
    checkpoint(phase, "playwright-registry-path")
    registry = safe_path(manifest.parent,manifest.parent/"browsers.json")
    for key,path in (("playwrightCore",manifest),("browserRegistry",registry)):
        checkpoint(phase, f"{key}-digest")
        result[key]={"path":str(path.relative_to(subject)),"sha256":sha(path)}
    checkpoint(phase, "playwright-registry-read")
    browser_rows = json.loads(registry.read_bytes())["browsers"]
    for key,(name,rev,version,relative,size,reference) in BROWSERS.items():
        checkpoint(phase, f"{key}-registry-row")
        row, = [entry for entry in browser_rows if entry["name"]==name]
        checkpoint(phase, f"{key}-registry-revision")
        require(row["revision"]==rev and (version is None or row["browserVersion"]==version),"browser revision drift")
        path=browser_root/relative
        checkpoint(phase, f"{key}-installed-path")
        require(safe_path(browser_root,path)==path, "installed browser path drift")
        checkpoint(phase, f"{key}-installed-size")
        require(path.stat().st_size==size, "installed browser length drift")
        require(executable(path, report=lambda detail: checkpoint(phase, f"{key}-{detail}"))==reference,
                "installed browser differs from the HTTPS reference")
        result[key]={"path":relative,"bytes":size,"sha256":reference,"revision":rev}
    checkpoint(*previous_diagnostic)
    return result


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("phase",choices=["precheck","inspect"])
    args=parser.parse_args()
    publisher_pins()
    checkpoint("admission", "sample-source")
    sampler = load_sampler()
    os.umask(0o077)
    workspace=Path(os.environ["GITHUB_WORKSPACE"]).resolve(strict=True)
    provider=event_facts()
    subject=workspace/"subject"
    checkpoint("admission", "subreaper")
    for sig in (signal.SIGTERM,signal.SIGINT,signal.SIGHUP):
        signal.signal(sig,on_signal)
    require(ctypes.CDLL(None,use_errno=True).prctl(36,1,0,0,0)==0 and hasattr(os,"pidfd_open")
            and hasattr(signal,"pidfd_send_signal"),"child subreaper unavailable")
    facts=subject_facts(workspace)
    if args.phase=="precheck":
        require(no_waitable_children() and not census() and stop is None, "metadata precheck cleanup incomplete")
        return
    carrier=workspace/"carrier"
    checkpoint("admission", "carrier-workflow-blob")
    provider["workflowBlob"]=command(["/usr/bin/git","-C",carrier,"rev-parse",f"{provider['carrier']}:{WORKFLOW}"],git_env())
    provider["probeSha256"]=sha(Path(__file__).resolve())
    runner_temp=Path(os.environ["RUNNER_TEMP"]).resolve(strict=True)
    pending=runner_temp/"tooltip-provisioning-pending"
    complete=runner_temp/"tooltip-provisioning-complete"
    checkpoint("admission", "fresh-private-allocation")
    require(not os.path.lexists(pending) and not os.path.lexists(complete),"prior evidence directories exist")
    for name in ("node_modules","reports/mutation",".stryker-tmp"):
        require(not os.path.lexists(subject/name),"unexpected preexisting subject outputs")
    with tempfile.TemporaryDirectory(prefix="tp56.", dir="/tmp") as tmp, sampler.ExitStack() as descriptors:
        private=Path(tmp)
        checkpoint("admission", "initial-resource-measurement")
        root_fd = sampler.open_owned(descriptors, "/")
        temp_fd = sampler.open_owned(descriptors, "tmp", sampler.DIR, root_fd)
        private_fd = sampler.open_owned(descriptors, private.name, sampler.DIR, temp_fd)
        subject_fd = sampler.open_owned(descriptors, subject, sampler.DIR)
        guard = ResourceGuard(sampler, private_fd, subject_fd)
        guard.sample(initial=True)
        for name in ("home","tmp","browser","cache","store","xdg-cache","xdg-data","xdg-config","bin"):
            (private/name).mkdir()
        env={"PATH":"/usr/bin:/bin","HOME":str(private/"home"),"LANG":"C.UTF-8","TMPDIR":str(private/"tmp"),"CI":"true",
             "XDG_CACHE_HOME":str(private/"xdg-cache"),"XDG_DATA_HOME":str(private/"xdg-data"),"XDG_CONFIG_HOME":str(private/"xdg-config"),
             "PLAYWRIGHT_BROWSERS_PATH":str(private/"browser"),"PNPM_CONFIG_CACHE_DIR":str(private/"cache"),
             "PNPM_CONFIG_STORE_DIR":str(private/"store"),"PNPM_CONFIG_VERIFY_DEPS_BEFORE_RUN":"false"}
        node,pnpm,tools=tooling(private,subject,env)
        guard.sample()
        checkpoint("setup", "pnpm-private-alias")
        alias=private/"bin/pnpm"
        alias.symlink_to(pnpm)
        env["PATH"]=f"{private/'bin'}:{node.parent}:/usr/bin:/bin"
        checkpoint("setup", "online")
        online=bounded_setup([pnpm,"run","setup:online"],env,subject,guard,900)
        checkpoint("setup", "online-package-inventory")
        packages=inventory(node,subject,private/"browser",env,phase="online-inventory")
        offline={**env,"PNPM_CONFIG_OFFLINE":"true"}
        expected={"verify-deps-before-run":"false","offline":"true","cache-dir":env["PNPM_CONFIG_CACHE_DIR"],
                  "store-dir":env["PNPM_CONFIG_STORE_DIR"]}
        checkpoint("setup", "offline-configuration")
        for key,value in expected.items():
            require(command([pnpm,"config","get",key],offline,subject)==value,"offline setup configuration drift")
        checkpoint("setup", "offline")
        offline_result=bounded_setup([pnpm,"run","setup:offline"],offline,subject,guard,180)
        checkpoint("setup", "post-offline-inventory")
        require(executable(node)==tools["node"]["sha256"] and executable(pnpm)==tools["pnpmPayload"]["sha256"]
                and alias.readlink()==pnpm, "post-provisioning installed tools drift")
        offline_packages = inventory(node, subject, private/"browser", env, phase="offline-inventory")
        checkpoint("offline-inventory", "same-inventory")
        require(packages == offline_packages, "post-provisioning installed packages drift")
        guard.sample()
        resource_evidence = guard.receipt()
        checkpoint("cleanup", "subject-output-check")
        require(not any(os.path.lexists(subject/name) for name in ("reports/mutation",".stryker-tmp")),
                "unexpected Mutation outputs")
        checkpoint("cleanup", "descendant-check")
        require(no_waitable_children() and not census() and stop is None,"process evidence incomplete")
    # Stock outputs belong to the isolated hosted subject, and remain within this runner only.
    require(subject_facts(workspace,False)==facts and stop is None,"final subject custody drift")
    checkpoint("evidence", "render-manifest")
    evidence={"provider":provider,"subject":facts,"tools":tools,"installed":packages,"browserReferences":REFERENCE_COMMITS,
              "setup":{"online":online,"offline":offline_result},"resources":resource_evidence,"classification":"provisioning-metadata-only"}
    body=(json.dumps(evidence,indent=2,sort_keys=True)+"\n").encode()
    require(len(body)<=65536 and not os.path.lexists(pending) and not os.path.lexists(complete),"evidence size or path drift")
    checkpoint("evidence", "write-pending")
    pending.mkdir()
    with (pending/"manifest.json").open("xb") as output:
        output.write(body)
    with (pending/"SHA256SUMS").open("x") as output:
        output.write(hashlib.sha256(body).hexdigest()+"  manifest.json\n")
    require(stop is None and not os.path.lexists(complete),"evidence promotion interrupted")
    checkpoint("evidence", "promote-complete")
    pending.rename(complete)
    require(stop is None,"evidence promotion interrupted")


if __name__=="__main__":
    try:
        main()
    except Exception:
        stage, check = diagnostic
        raise SystemExit(f"Tooltip provisioning evidence declined stage={stage} check={check}.") from None
