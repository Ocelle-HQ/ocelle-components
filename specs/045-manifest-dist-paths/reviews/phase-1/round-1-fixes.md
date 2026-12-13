# Phase 1, review round 1: how each finding was resolved

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R1-01 | fixed: T001-T017 ticked; T018 stays open until the plant record exists (R1-02) | none (not behavioural) | specs/045-manifest-dist-paths/tasks.md |
| R1-02 | not done by the fixer: the full 329-plant run and `plants.md` are the orchestrator's (the 256 non-visual, non-axe plants were judged as expected in an earlier run; visual and axe not run locally) | none | specs/045-manifest-dist-paths/reviews/phase-1/plants.md |
| R1-03 | fixed: new test pins the exact `sourcePath` rejection message. The code was right, so the stronger test passes at once; it fails against the mutant `throw new Error(\`\`)` applied by hand (3 failures) | `rejects %j with the message naming it, not only an Error` | packages/elements/test/node/manifest.test.ts (end of file) |
| R1-04 | fixed: rejection inputs `dist/x.json` and `dist/x.js.map` added in the same test. They fail against the mutant `/^dist\/(.+)\.js/` applied by hand (2 failures) | same test | packages/elements/test/node/manifest.test.ts |
| R1-05 | fixed: fixture with a named re-export whose declaration has `module` and `package`, and a mixin with both, asserted unchanged with `exists` not asked. It fails against the mutant `typeof value.module === "string" && true` applied by hand | `leaves a { module, package } reference as given and does not ask exists about it` | packages/elements/test/node/manifest.test.ts |
| R1-06 | fixed: test that a raw definition export for a tag with no declaration is kept, after the generated definitions. The code already keeps it (only the mutant dropped it), so no code change; the test fails against the mutant `kept.filter(() => undefined)` applied by hand | `keeps a raw definition export for a tag the module declares no element for, after the definitions it generates` | packages/elements/test/node/manifest.test.ts |
| R1-07 | accepted by the review | none | none |
| R1-08 | noted: reported to the orchestrator as a possible conflict with #121 | none | gates/test/plant-runner.test.ts |
| R1-09 | not taken (optional) | none | gates/test/manifest.test.ts |
| R1-10 | accepted by the review | none | none |
| R1-11 | accepted by the review | none | none |
| R1-12 | fixed: header comment names the source-module location (`sourcePath`) and the unmappable-reference exit 2 | none (comment) | gates/bin/manifest.ts:8-13 |
| R1-13 | not taken: the line is a red assertion line (readme.test.ts:1146) and the TDD replay needs it unchanged | none | packages/elements/test/node/readme.test.ts |
| R1-05 (found by the rerun) | fixed: mutation after the first R1-05 test showed one more survivor, `ConditionalExpression` replaced by `false` on the `typeof rest.package === "string"` disjunct of `withPackages` (packages/elements/scripts/manifest.ts:151). The `./x.ts` fixture was masked by the `sourceReference` test. A second named re-export, `module: "lit/decorators.js"` with `package: "lit"`, kills it (fails against the mutant applied by hand); no code change | same test: `leaves a { module, package } reference as given and does not ask exists about it` | packages/elements/test/node/manifest.test.ts |
