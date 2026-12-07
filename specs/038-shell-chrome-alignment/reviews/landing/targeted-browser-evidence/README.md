# Integrated shell and rail browser checks

The exact PR #150 head `cd5342ceac17311ca7d39d0e63e5dab36d8df89b` completed 108 targeted native Chromium tests. The in-process project passed 63 cases across top bar, app-shell actions and reflow, and personal rail. The built strict-CSP project passed 45 app-shell and personal-rail cases. The native reports cover the mixed-accessory regression, normal and forced-colour reflow, divider placement, and the retained Initials cases. The worktree, Git index and lockfile matched before and after the checks.

These receipts support the integrated review. Required CI verifies the same candidate through the repository's full workflow. [Draft PR](https://github.com/Ocelle-HQ/ocelle-components/pull/150) · [Required CI](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47723698834)
