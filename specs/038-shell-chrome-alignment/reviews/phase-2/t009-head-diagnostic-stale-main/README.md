# T009 diagnostic with a stale main pin

GitHub Actions run 47532357317 and job 145712147676 finished on the exact diagnostic carrier `835368acc8f9e82d1ea2b7d0a742bc2e1798a850`. The diagnostic step shell succeeded. The final custody step failed with exit 1. GitHub skipped the upload and native result reporting steps, and the run's artifact list was empty.

The carrier pinned main to `bba4a28db59585c8eebb9ee4ab8c306666359428`. Main advanced to `a67dcbe9ee18c51379820acb6bb32490f14ae07c` during the run, which invalidated the exact final pin. The public log shows the final seal's exit status and omits the failing assertion as well as the native command exit and its redirected output. The excerpt removes terminal color escapes and retains three relevant published lines.

The locally retained decoded provider log is 223034 bytes with SHA-256 `fe3dc12cf3128689f2f7eee166bd7daeee2e8e988f837c92d2f7667771b54b1c`. This receipt records a custody failure. The native diagnostic outcome remains unavailable and the canonical phase stays pending.

[GitHub Actions job](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47532357317/job/145712147676)
