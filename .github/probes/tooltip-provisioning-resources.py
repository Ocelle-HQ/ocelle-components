"""Inert same-allocation cgroup resource measurement. No executable entrypoint."""
import ctypes
import fcntl
import json
import os
from pathlib import PurePosixPath
import platform
import re
import select
import stat
import struct
from contextlib import ExitStack
from dataclasses import dataclass


CGROUP_INIT_INODE = 0xEFFFFFFB
CLONE_NEWCGROUP = 0x02000000
NS_GET_NSTYPE = 0xB703
PROC_SUPER_MAGIC = 0x9FA0
SYSFS_MAGIC = 0x62656572
NSFS_MAGIC = 0x6E736673
CGROUP2_SUPER_MAGIC = 0x63677270
AT_EMPTY_PATH = 0x1000
AT_NO_AUTOMOUNT = 0x0800
STATX_MNT_ID = 0x1000
CGROUP_MOUNT = ("sys", "fs", "cgroup")
DIR = os.O_PATH | os.O_DIRECTORY | os.O_NOFOLLOW | os.O_CLOEXEC
READ = os.O_RDONLY | os.O_NONBLOCK | os.O_NOFOLLOW | os.O_CLOEXEC
status = "invocation"
libc = ctypes.CDLL(None, use_errno=True)
libc.fstatfs.argtypes = (ctypes.c_int, ctypes.c_void_p)
libc.fstatfs.restype = ctypes.c_int
# If libc has no statx entry point, this draft declines without fallback.
statx = getattr(libc, "statx", None)
if statx is not None:
    statx.argtypes = (ctypes.c_int, ctypes.c_char_p, ctypes.c_int, ctypes.c_uint, ctypes.c_void_p)
    statx.restype = ctypes.c_int


def check(label, accepted):
    global status
    status = label
    if not accepted:
        raise ValueError("declined")


def open_owned(stack, path, flags=DIR, at=None):
    fd = os.open(path, flags, dir_fd=at)
    stack.callback(os.close, fd)
    return fd


def filesystem(fd):
    # Linux x86-64 struct statfs begins with signed long f_type.
    data = ctypes.create_string_buffer(256)
    if libc.fstatfs(fd, ctypes.byref(data)):
        raise OSError("filesystem identity unreadable")
    return struct.unpack_from("@l", data)[0]


def descriptor_mount_id(fd):
    # Linux statx UAPI is a 256-byte record. stx_mask is at 0x00 and the
    # conventional vfs mount ID matching mountinfo is at 0x90.
    data = ctypes.create_string_buffer(256)
    if statx is None or statx(fd, b"", AT_EMPTY_PATH | AT_NO_AUTOMOUNT, STATX_MNT_ID, ctypes.byref(data)):
        raise OSError("descriptor mount identity unreadable")
    mask = struct.unpack_from("<I", data, 0x00)[0]
    mount_id = struct.unpack_from("<Q", data, 0x90)[0]
    if not mask & STATX_MNT_ID or not mount_id:
        raise ValueError("descriptor mount identity unavailable")
    return mount_id


def same_mount(fd, parent, magic):
    return filesystem(fd) == magic and descriptor_mount_id(fd) == descriptor_mount_id(parent)


def bounded(fd, cap):
    result = bytearray()
    while len(result) <= cap:
        chunk = os.read(fd, min(8192, cap + 1 - len(result)))
        if not chunk:
            return bytes(result)
        result.extend(chunk)
    raise ValueError("input cap")


def read_at(fd, name, cap, magic):
    with ExitStack() as stack:
        item = open_owned(stack, name, READ, fd)
        if not stat.S_ISREG(os.fstat(item).st_mode) or not same_mount(item, fd, magic):
            raise ValueError("unexpected record type or mount")
        return bounded(item, cap)


def build_id(sysfd):
    with ExitStack() as stack:
        kernel = open_owned(stack, "kernel", DIR, sysfd)
        if not same_mount(kernel, sysfd, SYSFS_MAGIC):
            raise ValueError("kernel notes parent mount drift")
        notes = read_at(kernel, "notes", 128 * 1024, SYSFS_MAGIC)
    offset = 0
    values = []
    while offset < len(notes):
        if len(notes) - offset < 12:
            raise ValueError("short ELF note header")
        namesz, descsz, kind = struct.unpack_from("<III", notes, offset)
        start = offset + 12
        descriptor = start + ((namesz + 3) & ~3)
        end = descriptor + ((descsz + 3) & ~3)
        if end > len(notes) or end <= offset:
            raise ValueError("invalid ELF note lengths")
        if kind == 3 and notes[start:start + namesz] == b"GNU\x00":
            values.append(notes[descriptor:descriptor + descsz].hex())
        offset = end
    if len(values) != 1:
        raise ValueError("missing or ambiguous GNU build-id")
    return values[0]


def absolute_parts(value):
    if value == "/":
        return ()
    if len(value) > 4096 or not value.startswith("/") or value.startswith("//"):
        raise ValueError("not a canonical absolute path")
    path = PurePosixPath(value)
    parts = tuple(value[1:].split("/"))
    if any(len(part) > 255 or part in {"", ".", ".."} for part in parts) or str(path) != value:
        raise ValueError("not a canonical absolute path")
    return parts


def mount_path(token):
    # mountinfo uses octal escaping for spaces, tabs, newlines and backslashes.
    substitutions = {"040": " ", "011": "\t", "012": "\n", "134": "\\"}
    if re.search(r"\\(?!040|011|012|134)", token):
        raise ValueError("unrecognized mount escape")
    return absolute_parts(re.sub(r"\\(040|011|012|134)", lambda found: substitutions[found[1]], token))


def namespace_proof(pidfd):
    with ExitStack() as stack:
        proc_ns = open_owned(stack, "ns", DIR, pidfd)
        if not same_mount(proc_ns, pidfd, PROC_SUPER_MAGIC):
            raise ValueError("namespace parent mount drift")
        expected = f"cgroup:[{CGROUP_INIT_INODE}]"
        # Verify the link itself belongs to the held procfs mount before
        # intentionally following the one known namespace magic link.
        link = open_owned(stack, "cgroup", os.O_PATH | os.O_NOFOLLOW | os.O_CLOEXEC, proc_ns)
        if (not stat.S_ISLNK(os.fstat(link).st_mode)
                or not same_mount(link, proc_ns, PROC_SUPER_MAGIC)
                or os.readlink("cgroup", dir_fd=proc_ns) != expected):
            return False
        nsfd = open_owned(stack, "cgroup", os.O_RDONLY | os.O_CLOEXEC, proc_ns)
        return (os.readlink("cgroup", dir_fd=proc_ns) == expected
                and filesystem(nsfd) == NSFS_MAGIC
                and fcntl.ioctl(nsfd, NS_GET_NSTYPE) == CLONE_NEWCGROUP
                and os.fstat(nsfd).st_ino == CGROUP_INIT_INODE)


def unified_membership(pidfd):
    data = read_at(pidfd, "cgroup", 16 * 1024, PROC_SUPER_MAGIC).decode("ascii").splitlines()
    if len(data) != 1 or not data[0].startswith("0::"):
        raise ValueError("unsupported cgroup membership")
    parts = absolute_parts(data[0][3:])
    if not parts or len(parts) > 64 or any(re.fullmatch(r"[A-Za-z0-9._:@+-]{1,255}", x) is None for x in parts):
        raise ValueError("unsupported child membership")
    return parts


def mount_identity(pidfd, member):
    parsed = []
    for line in read_at(pidfd, "mountinfo", 128 * 1024, PROC_SUPER_MAGIC).decode("ascii").splitlines():
        left, sep, right = line.partition(" - ")
        fields, fs = left.split(), right.split()
        if not sep or len(fs) != 3 or len(fields) < 6 or not fields[0].isdecimal():
            raise ValueError("invalid kernel mountinfo record")
        parsed.append((int(fields[0]), mount_path(fields[3]), mount_path(fields[4]), fs[0]))
    mounted = {item for item in parsed if item[2] == CGROUP_MOUNT}
    if len(mounted) != 1:
        raise ValueError("ambiguous standard cgroup mount")
    mount_id, root, point, kind = next(iter(mounted))
    if root or kind != "cgroup2":
        raise ValueError("incomplete cgroup mount root")
    leaf = point + member
    if any(point != at and at[:len(point)] == point and leaf[:len(at)] == at for _, _, at, _ in parsed):
        raise ValueError("cgroup ancestor traversal is shadowed")
    return mount_id


def verify_controls(stack, sysfd, membership, mount_id):
    fsdir = open_owned(stack, "fs", DIR, sysfd)
    if not same_mount(fsdir, sysfd, SYSFS_MAGIC):
        raise ValueError("cgroup parent mount drift")
    current = open_owned(stack, "cgroup", DIR, fsdir)
    if filesystem(current) != CGROUP2_SUPER_MAGIC or descriptor_mount_id(current) != mount_id:
        raise ValueError("cgroup root fd identity drift")
    try:
        os.stat("memory.max", dir_fd=current, follow_symlinks=False)
    except FileNotFoundError:
        pass
    else:
        raise ValueError("unexpected memory.max at initial root")
    for step in membership:
        current = open_owned(stack, step, DIR, current)
        if filesystem(current) != CGROUP2_SUPER_MAGIC or descriptor_mount_id(current) != mount_id:
            raise ValueError("ancestor fd identity drift")
        for control in ("memory.max", "memory.current"):
            with ExitStack() as leaf:
                control_fd = open_owned(leaf, control, os.O_PATH | os.O_NOFOLLOW | os.O_CLOEXEC, current)
                if (not stat.S_ISREG(os.fstat(control_fd).st_mode)
                        or filesystem(control_fd) != CGROUP2_SUPER_MAGIC
                        or descriptor_mount_id(control_fd) != mount_id):
                    raise ValueError("unreadable ancestor control metadata")
    check("leaf-membership", True)
    procs = open_owned(stack, "cgroup.procs", READ, current)
    if (not stat.S_ISREG(os.fstat(procs).st_mode) or filesystem(procs) != CGROUP2_SUPER_MAGIC
            or descriptor_mount_id(procs) != mount_id):
        raise ValueError("unreadable leaf process control")
    pids = bounded(procs, 64 * 1024).splitlines()
    return all(pid.isdigit() for pid in pids) and str(os.getpid()).encode() in pids


def observe(expected_release, expected_build_id):
    check("running-kernel", platform.machine() == "x86_64" and os.uname().release == expected_release)
    with ExitStack() as stack:
        root = open_owned(stack, "/")
        procfd = open_owned(stack, "proc", DIR, root)
        sysfd = open_owned(stack, "sys", DIR, root)
        check("system-filesystems", filesystem(procfd) == PROC_SUPER_MAGIC and filesystem(sysfd) == SYSFS_MAGIC)
        check("kernel-build-id", True)
        check("kernel-build-id", build_id(sysfd) == expected_build_id)
        check("proc-process-view", True)
        pid = str(os.getpid())
        check("proc-process-view", os.readlink("self", dir_fd=procfd) == pid)
        pidfd = open_owned(stack, pid, DIR, procfd)
        check("proc-process-view", same_mount(pidfd, procfd, PROC_SUPER_MAGIC))
        check("initial-cgroup-namespace", True)
        check("initial-cgroup-namespace", namespace_proof(pidfd))
        check("unified-membership", True)
        member = unified_membership(pidfd)
        check("full-cgroup-mount", True)
        mount_id = mount_identity(pidfd, member)
        check("ancestor-control-metadata", True)
        check("leaf-membership", verify_controls(stack, sysfd, member, mount_id))
        check("stable-authority", True)
        check("stable-authority", namespace_proof(pidfd) and unified_membership(pidfd) == member
              and mount_identity(pidfd, member) == mount_id)
    return {"scope": "guest-cgroup-v2-ancestry-only", "authority": "full-visible",
            "ancestorLevels": len(member), "resourceFloorEvaluated": False}


EXPECTED_RELEASE = "7.0.0-1020-azure"
EXPECTED_BUILD_ID = "b530e15eb61dde5acc8a282f36d9a3359b802742"
INITIAL_DISK_FLOOR = 4_000_000_000
RUNNING_DISK_FLOOR = 3_000_000_000
MEMORY_FLOOR = 4 * 1024**3


@dataclass(frozen=True)
class Headroom:
    disk_bytes: int
    memory_bytes: int
    nonroot_ancestors: int
    finite_ancestors: int
    binding: tuple


def free_on_fd(fd):
    usage = os.fstatvfs(fd)
    if usage.f_frsize <= 0 or usage.f_bavail < 0:
        raise ValueError("invalid filesystem capacity")
    return usage.f_frsize * usage.f_bavail


def mem_available_kib(procfd):
    text = read_at(procfd, "meminfo", 64 * 1024, PROC_SUPER_MAGIC)
    fields = re.findall(rb"^MemAvailable:[ \t]+([0-9]{1,16})[ \t]+kB$", text, re.M)
    if len(fields) != 1:
        raise ValueError("missing or ambiguous guest available memory")
    return int(fields[0])


def open_memory_field(stack, directory, name, mount_id):
    fd = open_owned(stack, name, READ, directory)
    if (not stat.S_ISREG(os.fstat(fd).st_mode)
            or filesystem(fd) != CGROUP2_SUPER_MAGIC
            or descriptor_mount_id(fd) != mount_id):
        raise ValueError("memory field escaped verified hierarchy")
    return fd


def field_value(fd, allow_unlimited=False):
    os.lseek(fd, 0, os.SEEK_SET)
    raw = bounded(fd, 64)
    if allow_unlimited and raw == b"max\n":
        return None
    if re.fullmatch(rb"[0-9]{1,20}\n", raw) is None:
        raise ValueError("invalid memory control")
    value = int(raw)
    if value > 2**64 - 1:
        raise ValueError("invalid memory value")
    return value


def memory_fields(stack, sysfd, member, mount_id):
    fsdir = open_owned(stack, "fs", DIR, sysfd)
    if not same_mount(fsdir, sysfd, SYSFS_MAGIC):
        raise ValueError("cgroup parent mount drift")
    current = open_owned(stack, "cgroup", DIR, fsdir)
    if filesystem(current) != CGROUP2_SUPER_MAGIC or descriptor_mount_id(current) != mount_id:
        raise ValueError("cgroup root fd identity drift")
    rows = []
    for name in member:
        current = open_owned(stack, name, DIR, current)
        if filesystem(current) != CGROUP2_SUPER_MAGIC or descriptor_mount_id(current) != mount_id:
            raise ValueError("ancestor fd identity drift")
        rows.append((open_memory_field(stack, current, "memory.max", mount_id),
                     open_memory_field(stack, current, "memory.current", mount_id)))
    return rows


def control_identity(rows):
    return tuple(tuple((info.st_dev, info.st_ino)
                       for info in (os.fstat(cap_fd), os.fstat(used_fd)))
                 for cap_fd, used_fd in rows)


def memory_sweep(rows):
    # Every current is native hierarchical usage for its own ancestor. A
    # finite constrained ancestor may be tighter than its immediate child.
    caps = []
    margins = []
    for cap_fd, used_fd in rows:
        cap = field_value(cap_fd, allow_unlimited=True)
        used = field_value(used_fd)
        caps.append(cap)
        if cap is not None:
            margins.append(max(0, cap - used))
    return caps, margins


@dataclass(frozen=True)
class Leader:
    pid: int
    pidfd: int
    start_ticks: int | None = None


def leader_running(leader):
    monitor = select.poll()
    monitor.register(leader.pidfd, select.POLLIN)
    result = monitor.poll(0)
    if not result:
        return True
    if len(result) != 1 or result[0][0] != leader.pidfd or result[0][1] & (select.POLLERR | select.POLLNVAL):
        raise ValueError("invalid leader pidfd state")
    if result[0][1] & (select.POLLIN | select.POLLHUP):
        return False
    raise ValueError("unexpected leader pidfd state")


def allocation_directory_identity(fd):
    info = os.fstat(fd)
    return info.st_dev, info.st_ino, descriptor_mount_id(fd)


def verify_leader(procfd, membership, leader, subject_fd, *, must_be_live):
    if not leader_running(leader):
        if must_be_live:
            raise ValueError("stock leader exited before binding")
        return leader.start_ticks
    try:
        with ExitStack() as stack:
            child = open_owned(stack, str(leader.pid), DIR, procfd)
            if not same_mount(child, procfd, PROC_SUPER_MAGIC):
                raise ValueError("leader proc mount drift")
            raw = read_at(child, "stat", 16 * 1024, PROC_SUPER_MAGIC)
            if not raw.startswith(f"{leader.pid} (".encode()) or b") " not in raw:
                raise ValueError("invalid leader process identity")
            fields = raw.rsplit(b") ", 1)[1].split()
            if len(fields) < 20 or int(fields[1]) != os.getpid():
                raise ValueError("setup leader is not our direct child")
            ticks = int(fields[19])
            if ticks <= 0 or (leader.start_ticks is not None and leader.start_ticks != ticks):
                raise ValueError("setup leader start identity drift")
            if not namespace_proof(child) or unified_membership(child) != membership:
                raise ValueError("setup leader cgroup drift")
            cwd_link = open_owned(stack, "cwd", os.O_PATH | os.O_NOFOLLOW | os.O_CLOEXEC, child)
            if not stat.S_ISLNK(os.fstat(cwd_link).st_mode) or not same_mount(cwd_link, child, PROC_SUPER_MAGIC):
                raise ValueError("setup leader cwd link drift")
            cwd = open_owned(stack, "cwd", DIR & ~os.O_NOFOLLOW, child)
            if allocation_directory_identity(cwd) != allocation_directory_identity(subject_fd):
                raise ValueError("setup leader subject working directory drift")
    except (FileNotFoundError, ProcessLookupError):
        if must_be_live or leader_running(leader):
            raise
        return leader.start_ticks
    if not leader_running(leader) and must_be_live:
        raise ValueError("stock leader exited before binding")
    return ticks


def measure_current_allocation(private_fd, subject_fd, *, leader=None):
    """Measure only this process and its authenticated private and subject filesystems."""
    check("running-kernel", platform.machine() == "x86_64" and os.uname().release == EXPECTED_RELEASE)
    with ExitStack() as stack:
        root = open_owned(stack, "/")
        procfd = open_owned(stack, "proc", DIR, root)
        sysfd = open_owned(stack, "sys", DIR, root)
        check("system-filesystems", filesystem(procfd) == PROC_SUPER_MAGIC and filesystem(sysfd) == SYSFS_MAGIC)
        check("kernel-build-id", True)
        check("kernel-build-id", build_id(sysfd) == EXPECTED_BUILD_ID)
        check("proc-process-view", True)
        pid = str(os.getpid())
        check("proc-process-view", os.readlink("self", dir_fd=procfd) == pid)
        pidfd = open_owned(stack, pid, DIR, procfd)
        check("proc-process-view", same_mount(pidfd, procfd, PROC_SUPER_MAGIC))
        check("initial-cgroup-namespace", True)
        check("initial-cgroup-namespace", namespace_proof(pidfd))
        check("unified-membership", True)
        member = unified_membership(pidfd)
        check("full-cgroup-mount", True)
        mount_id = mount_identity(pidfd, member)
        check("ancestor-control-metadata", True)
        check("leaf-membership", verify_controls(stack, sysfd, member, mount_id))

        leader_ticks = None
        if leader is not None:
            check("stock-leader-membership", True)
            leader_ticks = verify_leader(procfd, member, leader, subject_fd, must_be_live=leader.start_ticks is None)

        check("private-allocation", True)
        private = os.fstat(private_fd)
        check("private-allocation", stat.S_ISDIR(private.st_mode) and private.st_uid == os.geteuid()
              and stat.S_IMODE(private.st_mode) == 0o700)
        subject = os.fstat(subject_fd)
        check("subject-allocation", stat.S_ISDIR(subject.st_mode) and subject.st_uid == os.geteuid())
        tmpfd = open_owned(stack, "tmp", DIR, root)
        check("ancestor-sample", True)
        rows = memory_fields(stack, sysfd, member, mount_id)
        before_controls = control_identity(rows)
        caps1, margins1 = memory_sweep(rows)
        guest1 = mem_available_kib(procfd) * 1024
        disk1 = min(free_on_fd(private_fd), free_on_fd(tmpfd), free_on_fd(subject_fd))
        caps2, margins2 = memory_sweep(rows)
        guest2 = mem_available_kib(procfd) * 1024
        disk2 = min(free_on_fd(private_fd), free_on_fd(tmpfd), free_on_fd(subject_fd))
        check("stable-limits", caps1 == caps2)
        check("stable-authority", True)
        check("stable-authority", namespace_proof(pidfd) and unified_membership(pidfd) == member
              and mount_identity(pidfd, member) == mount_id
              and verify_controls(stack, sysfd, member, mount_id))
        check("stable-control-descriptors", True)
        after_controls = memory_fields(stack, sysfd, member, mount_id)
        check("stable-control-descriptors", control_identity(after_controls) == before_controls)
        check("final-limit-reread", True)
        check("final-limit-reread",
              [field_value(cap_fd, allow_unlimited=True) for cap_fd, _ in after_controls] == caps2)
        if leader is not None:
            check("stock-leader-membership", True)
            confirmed_leader = Leader(leader.pid, leader.pidfd, leader_ticks)
            verify_leader(procfd, member, confirmed_leader, subject_fd, must_be_live=leader.start_ticks is None)
        binding = (mount_id, member, before_controls, tuple(caps2),
                   allocation_directory_identity(private_fd), allocation_directory_identity(subject_fd))
        return (Headroom(min(disk1, disk2), min(guest1, guest2, *margins1, *margins2),
                         len(member), len(margins1), binding), leader_ticks)


def admit_readiness(private_fd, subject_fd, *, initial, leader=None):
    if type(initial) is not bool:
        raise ValueError("invalid admission stage")
    headroom, leader_ticks = measure_current_allocation(private_fd, subject_fd, leader=leader)
    disk_floor = INITIAL_DISK_FLOOR if initial else RUNNING_DISK_FLOOR
    check("disk-floor", headroom.disk_bytes >= disk_floor)
    check("memory-floor", headroom.memory_bytes >= MEMORY_FLOOR)
    return headroom, leader_ticks
