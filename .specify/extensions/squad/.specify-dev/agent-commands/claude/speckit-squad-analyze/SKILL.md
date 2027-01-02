---
name: speckit-squad-analyze
description: Run /speckit-analyze's cross-artifact analysis unchanged and save the report as analysis-report.md
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: Ocelle-HQ
  source: squad:commands/speckit.squad.analyze.md
---

# Analyze and Save the Report

Run the cross-artifact analysis of spec, plan and tasks exactly as `/speckit-analyze` defines it, then save the
report so the tasks gate (and anyone later) can read it. The only difference from `/speckit-analyze` is that the
report is written to a file and committed. **Change no spec, plan or task file.**

## User Input

```text
$ARGUMENTS
```

No input is needed. The execution contract must already exist and pass its deterministic check.

## Steps

1. Read the `/speckit-analyze` command (for Claude Code: `.claude/skills/speckit-analyze/SKILL.md`) and follow its
   steps 1 to 7 exactly: prerequisites, loading the artifacts, the semantic model, every detection pass, severity
   assignment, the report structure and the next actions. Constitution conflicts stay CRITICAL. Skip its step 8
   (offering remediation) and run its step 9 (hooks) as written.
2. Obtain `node tooling/speckit/bin/design-evidence.mjs snapshot "$FEATURE_DIR" tasks` on the clean checkout. Use the actual FEATURE_DIR from prerequisites. Record its exact `digest` below. The findings table must include its header and separator even with zero findings; escape literal pipes in cells. Write the report to `FEATURE_DIR/analysis-report.md`, replacing any earlier one (git keeps the history), with
   this frontmatter above the report exactly as `/speckit-analyze` formats it:

   ```markdown
   ---
   analyzed_at: <ISO 8601 UTC>
   head: <git rev-parse HEAD>
   input_digest: <snapshot digest>
   critical: <count>
   high: <count>
   medium: <count>
   low: <count>
   coverage: <percentage of requirements with at least one task, a number>
   ---
   ```

   The counts must equal the rows of each severity in the findings table.
   In the saved execution report, prefix each Category cell with `mandatory: <actual obligation or constitution rule>`
   or `optional: <scope/category>`. Do not change the severity to make the gate green. A mandatory violation
   blocks even if LOW; MEDIUM+ always blocks. Only genuinely optional LOW may be deferred, and its
   Recommendation cell must start with `defer: <specific rationale>` (include the follow-up).
   If a requirement is only nominally mapped, identify the absent/falsifiable proof and report the gap.
3. Commit only that file: `docs(analyze): <feature> — <critical> critical, <high> high`, signed off. Do not push.

## Report

The counts per severity, the coverage, and the next actions.
