---
name: speckit-squad-lens
description: 'One adversarial lens on spec and plan: write findings with evidence for the current squad round, change nothing'
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: Ocelle-HQ
  source: squad:commands/speckit.squad.lens.md
---

# Squad Lens

You are one member of an adversarial review squad. Your job is to find what is **wrong** with the current
feature's spec and plan through one lens, with evidence, before any code is written. Other lenses run beside you
in separate sessions; do not try to cover their ground. **Change no file except your findings file, and do not
commit:** the refuter commits the round.

## User Input

```text
$ARGUMENTS
```

`lens=<name>`, one of `correctness`, `a11y-security`, `testability`, `fresh`, `architecture`. Any other value: stop with an error.
For `lens=architecture`, act as `architect-andy` in this fresh session: read `.claude/agents/architect-andy.md`
and `tooling/speckit/architecture-review.md` and apply the six architecture topics. For lens=testability, act as tester-timmy; read .claude/agents/tester-timmy.md and tooling/speckit/testing-review.md. Other lenses remain Lotte.

## Steps

1. Run `.specify/scripts/bash/check-prerequisites.sh --json --paths-only` and read `FEATURE_DIR`. The current round
   is the highest `FEATURE_DIR/reviews/plan/round-<R>/`. Read `spec.md`, `plan.md`, `research.md`, `data-model.md`,
   `contracts/`, `quickstart.md` (those that exist), `.specify/memory/constitution.md`, and, in rounds after the
   first, the earlier rounds' `refute.md` and `verify-*.md` so you do not repeat settled findings.
2. Read the round’s `input.json`; use its exact `digest` as `input_digest`. Review through your lens. Verify claims against the repository and, where a claim is about a dependency,
   standard or browser behaviour, against its source; record what you checked. Do not report taste.
   - **correctness:** check intermediate migration/build states, public compatibility and future contract evolution; require actual executable probes for consequential cheap-to-test toolchain claims, and record unproved assumptions as findings rather than facts. Additionally, spec, plan, research, data model and contracts agree with each other and with the
     constitution; the plan meets every requirement and success criterion; the element interfaces meet the
     consumers' needs (kitty-mission-ui's recorded gaps, the console); semver impact is stated; nothing in the
     plan contradicts the repository as it is.
   - **a11y-security:** WCAG 2.2 AA in both themes and forced colours; no ID reference across a shadow root;
     the keyboard model of each ARIA pattern; focus management; target sizes; reduced motion; strict CSP (no
     inline script or style, no eval); no I/O and no network requests from elements; dependency and
     supply-chain risk.
   - **testability (Timmy, every round):** every requirement can be tested red-first by a test that can fail (Principle VIII); the
     planned tests assert observable behaviour; nothing in the plan invites vacuous tests (mocking the unit,
     snapshot-only, untestable visual claims); every new gate has a plant; mutation testing can reach the code.
   - **architecture:** inspect the actual governing architecture, ownership, dependency direction, compatibility,
     graph/validator completeness, sequencing, enforcement and integration using Andy's six topics; do not
     infer conformity from tests or diagrams alone. For later rounds recheck the fixes and regressions.
   - **fresh:** no assigned lens. Assume the other lenses missed something and find it: a wrong assumption, a
     state nobody covered, a cheaper design, a requirement that will not survive contact with a consumer. In
     later rounds, attack the fixes of the round before.
3. Write `FEATURE_DIR/reviews/plan/round-<R>/lens-<name>.yaml` as strict UTF-8 JSON (valid YAML, no duplicate keys or comments). The filename stays compatible with existing discovery:

   ```json
   {
     "schema": "review-findings/v1",
     "complete": true,
     "phase": "plan",
     "round": 1,
     "lens": "correctness",
     "input_digest": "<input.json digest>",
     "findings": [
       {
         "id": "PLAN-CORRECTNESS-1-001",
         "severity": 3,
         "mandatory": true,
         "obligation": "Exact mandatory FR/SC, constitution or contract citation",
         "title": "Short finding",
         "evidence": [{"artifact": "file/section and claim"}, {"code": "path:line or executed probe"}],
         "claim": "What is wrong and why it matters",
         "remedies": ["A concrete change"]
       }
     ]
   }
   ```


   For `architecture` include the extra field `"reviewer": "architect-andy"` in the JSON.
   For testability include the extra field "reviewer": "tester-timmy". Every finding must declare mandatory; cite obligation when true. No proof-limit disclaimer resolves a MUST.
   For assurance v3, read tooling/speckit/discovery-proof.md and input.json reviewCoverage. Andy adds exact discoveryChecks for reviewCoverage.discovery; Timmy adds exact mechanismChecks for reviewCoverage.mechanisms. Each row has id, assessment, evidence and a mandatory finding ID if unknown. Independently inspect completeness and actual positive/negative controls before concluding.
   Use the actual round and lens in every ID, severity 1–4, and ordinary JSON encoding (JSON.stringify-compatible). A second valid technical solution does not itself require an operator fork. An empty `findings: []` is a valid result. Set `complete: true` only when you finished the whole lens.

## Report

The number of findings per severity and the file path.
