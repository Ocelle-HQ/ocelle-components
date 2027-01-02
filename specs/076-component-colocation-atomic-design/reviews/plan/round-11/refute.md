---
input_digest: be4c99e75a3e4741b5d161a363ab789f93aa41508d25510110f1d84be897055b
lens_digest: c2832c45a995ed9532c35127b5664bfe162d046684fcbc0f700fb2eb949997a2
---

# Squad round 11: refute

| ID | Verdict | Kind | Decision | Reason |
|----|---------|------|----------|--------|
| PLAN-ARCHITECTURE-11-001 | confirmed | fix | - | Defect holds, one lens evidence clause partially refuted. Re-probed at b4cd63e4e: packages/elements/test holds 261 .test.ts files (175 top + 63 browser + 1 browser-file + 10 node + 8 harness + 4 build), census 261 stated at research.md:292/669, plan.md:47, tasks.md:20; gate-decisions.md:163 says "across all 239 test files". 239 IS a reproducible reading — 175+63+1 = 239, the directory subset excluding node/harness/build (the reading the round-11 fresh lens's asset-edge census used) — so "matches no reproducible reading" is wrong; but it is an undefined subset, not the corpus, and the note's corpus-wide "all … 239" wording still contradicts the mission census in the audit trail later rounds cite. Substance verified at the true census: a relative-import scan over all 261 files yields exactly two static non-.ts targets (test/link.test.ts:6 woff2?url; test/personal-rail.test.ts:7 css?raw — the only further grep hit, "./${module}" at test/node/manifest.test.ts:265/420, is a template literal, not an import), and vite/client.d.ts '*?raw'/'*?url' wildcards confirmed, so the detection model reproduces. Fix: correct 239→261 at gate-decisions.md:163 (substance holds corpus-wide, so the corpus figure is unambiguously right; no operator trade-off — technical fix only). |
