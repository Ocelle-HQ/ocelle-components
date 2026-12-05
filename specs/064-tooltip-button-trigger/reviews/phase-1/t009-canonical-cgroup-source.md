# T009 exact Canonical cgroup source evidence

The matched running kernel GNU build ID is `b530e15eb61dde5acc8a282f36d9a3359b802742`. Its signed Ubuntu package identifies source `linux-azure-7.0 7.0.0-1020.21~24.04.2` through the authenticated Built-Using field. The Canonical Azure Noble repository's exact release tag `Ubuntu-azure-7.0-7.0.0-1020.21_24.04.2` resolved to annotated object `2f150d75b8541072834f7a147b2ea923bcb52389` and peeled source commit `751d253cc988566d242a5a16a04ed7dc2cff548b`. The primary proof here uses the exact archive components authenticated by the signed Ubuntu index and source metadata, independently of the tag read.

The original 254,937,830-byte source stream matched its declared SHA-256 `c6343795c8c7e4feff55f5b309365c8e0eaf49cd6abcb412e32315313f149536`. The 7,197,424-byte Ubuntu delta matched SHA-256 `a0723ba1316febfb7c36a56ed2407673426a7d8563913150541748f81e5044ae`. Twelve named regular source members were selected from the verified original stream. The six corresponding changed-file sections in the exact Ubuntu delta applied with zero fuzz. The pre/post hashes in this receipt bind the reviewed original and reconstructed file bytes. Only manifests, the compact scope and source locations are retained here.

| Exact file and line | Observed implementation |
| --- | --- |
| `include/uapi/linux/nsfs.h:8,16,52,87` and `include/linux/proc_ns.h:46` | NS_GET_NSTYPE command encoding, reserved initial cgroup namespace inode and namespace type. |
| `kernel/cgroup/cgroup.c:249–254`, `kernel/cgroup/namespace.c:112–145`, `fs/nsfs.c:239–240,370–379`, `fs/proc/namespaces.c:78–108` | Initial namespace object tied to the initial CSS set, task cgroup namespace lookup, ioctl type and proc namespace link text generated from the task namespace inode. |
| `kernel/cgroup/cgroup.c:2282–2317` | Cgroup v2 mount uses its cgroup filesystem root. Non-initial cgroup namespaces substitute their own namespace root dentry. |
| `fs/proc_namespace.c:135–146`, `fs/stat.c:303–308,731`, `include/uapi/linux/stat.h:159–160,216` | Mountinfo prints the visible mount ID and root. Ordinary STATX_MNT_ID returns the same conventional ID and has the documented statx layout. |
| `mm/memcontrol.c:4659–4697`, `kernel/cgroup/cgroup.c:4517–4522` | The default memory current and maximum files are excluded at the actual hierarchy root. |

These source lines support testing actual descriptor identity and full guest hierarchy visibility. They establish no facts about the namespace or memory availability of a new runner. No source was compiled or executed, and no authority or setup outcome is claimed.
