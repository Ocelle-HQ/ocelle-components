import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, realpathSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

import { sampleAssurance } from "./design-assurance-fixture.mjs";
import { REGRESSION_TOPICS } from "../bin/design-assurance.mjs";

const cli = fileURLToPath(new URL("../bin/design-evidence.mjs",import.meta.url));
test("design evidence survives record commits, rejects missing/stale records and observes upstream drift", () => {
  const root=realpathSync(mkdtempSync(join(tmpdir(),"ocelle-design-evidence-")));
  const feature="specs/001-fixture", path=name=>join(root,feature,name);
  function git(...args){return execFileSync("git",args,{cwd:root,encoding:"utf8"}).trim();}
  function put(name,content){const p=path(name);mkdirSync(dirname(p),{recursive:true});writeFileSync(p,content);}
  function json(name,value){put(name,JSON.stringify(value)+"\n");}
  function commit(message){git("add","--all");git("commit","-qm",message);}
  function run(mode,arg,ok=true) {
    const p=spawnSync(process.execPath,[cli,mode,feature,...(arg?[arg]:[])],{cwd:root,encoding:"utf8"});
    if(!ok){assert.notEqual(p.status,0,p.stdout);return p.stderr;}
    assert.equal(p.status,0,p.stderr);return JSON.parse(p.stdout);
  }
  try {
    git("init","-q");git("config","user.name","Synthetic fixture");git("config","user.email","fixture@example.invalid");
    git("config","commit.gpgsign","false");
    writeFileSync(join(root,"source.txt"),"fixture\n");
    writeFileSync(join(root,"package.json"),JSON.stringify({engines:{node:"fixture",pnpm:"fixture"}}));
    mkdirSync(join(root,"specs/000-upstream"),{recursive:true});writeFileSync(join(root,"specs/000-upstream/plan.md"),"approved upstream interface\n");
    put("spec.md","- **FR-001**: Preserve the public format.\n- **SC-001**: The entry works.\n");
    put("plan.md","## Design\nPreserve the public entry.\n");
    commit("fixture design");
    const base=git("rev-parse","HEAD");
    const guard=fileURLToPath(new URL("../bin/scope-check.sh",import.meta.url));
    const scope=(role,from)=>spawnSync("bash",[guard,role,from],{cwd:root,encoding:"utf8"});
    git("update-ref","refs/remotes/origin/main",base);
    assert.match(run("spec-status",undefined,false),/no spec check/);
    const s=run("snapshot","spec");
    put("reviews/spec/check-1.md","---\ncheck: 1\nverdict: clean\ninput_digest: "+s.digest+"\n---\n\n| ID | Severity | Where | Finding | Fix |\n|----|----|----|----|----|\n");
    commit("spec review");
    assert.equal(run("spec-status").verdict,"clean");

    assert.match(run("assurance","--final",false),/missing evidence/);
    const assurance=sampleAssurance(base);
    assurance.schema="ocelle-design-assurance/v2";
    assurance.baselineDependencies={mode:"dependent",rationale:"Synthetic provisional dependency",upstream:[{id:"UP-001",issue:151,designSha:base,approval:"Fixture design approval",landingRef:"refs/remotes/origin/landing",contracts:[{id:"C-001",designPath:"specs/000-upstream/plan.md",blob:git("rev-parse",base+":specs/000-upstream/plan.md"),expectation:"Interface stays compatible",verification:"Compare source fixture"}]}]};
    assurance.requirementChecks=["FR-001","SC-001"].map(id=>({id,behavior:"Preserve",positive:"Compare",negative:"Reject",scope:"Fixture",source:"spec.md"}));
    assurance.assumptions=[{id:"RISK-001",risk:"high",kind:"isolated-mechanism",claimKind:"positive",claim:"fixture",source:"source.txt",rationale:"fixture",
      probe:{status:"pending",command:"fixture",expected:"fixture",reason:"not proved"}}];
    const beforeAssurance=git("rev-parse","HEAD");
    json("design-assurance.json",assurance);commit("pending assurance");
    assert.equal(scope("assurance-prepare",beforeAssurance).status,0);
    assert.equal(scope("design-regression",beforeAssurance).status,1);
    assert.match(run("assurance","--final",false),/unproved high-risk/);
    assurance.assumptions[0].probe={status:"passed",mode:"local",base,head:base,command:"fixture",
      expected:"fixture",observed:"fixture",exit:0,toolchain:"fixture",evidence:"fixture",isolation:"fixture",
      subject:"baseline",limits:"fixture only",assertion:"fixture expected equality",versions:{node:"fixture"},receipt:"contracts/probe-evidence/risk-001.md",receiptDigest:createHash("sha256").update("fixture\n").digest("hex")};
    put("contracts/probe-evidence/risk-001.md","fixture\n");
    const probeHead=assurance.assumptions[0].probe.head;
    assurance.assumptions[0].probe.head="f".repeat(40);
    assurance.assumptions[0].probe.subject="changed-tree";
    json("design-assurance.json",assurance);commit("incorrect probe revision");
    assert.match(run("assurance","--final",false),/probe head is missing/);
    assurance.assumptions[0].probe.head=probeHead;
    assurance.assumptions[0].probe.subject="baseline";
    json("design-assurance.json",assurance);commit("verified assurance");
    assert.equal(run("assurance","--final").ready,true);
    const p=run("snapshot","plan"),round="reviews/plan/round-1/";
    json(round+"input.json",p);put(round+"base.sha",p.head+"\n");commit("open round");
    const names=["correctness","a11y-security","testability","fresh","architecture"];
    for(const lens of names.slice(0,3))json(round+"lens-"+lens+".yaml",{schema:"review-findings/v1",complete:true,phase:"plan",round:1,lens,input_digest:p.digest,findings:[],...(lens==="testability"?{reviewer:"tester-timmy"}:{})});
    assert.match(run("round-input",undefined,false),/lens inventory/);
    json(round+"lens-fresh.yaml",{schema:"review-findings/v1",complete:true,phase:"plan",round:1,lens:"fresh",input_digest:p.digest,findings:[]});
    assert.match(run("round-input",undefined,false),/lens inventory/);
    json(round+"lens-architecture.yaml",{schema:"review-findings/v1",complete:true,phase:"plan",round:1,lens:"architecture",reviewer:"architect-andy",input_digest:p.digest,findings:[]});
    const pins=run("round-input");
    put(round+"refute.md","---\ninput_digest: "+pins.input_digest+"\nlens_digest: "+pins.lens_digest+"\n---\n\n| ID | Verdict | Kind | Decision | Reason |\n|----|----|----|----|----|\n");
    commit("complete clean round");
    assert.equal(run("plan-status","--final").ready,true);
    // Construct a confirmed and repaired round: verification is necessary but not a fresh-eyes pass.
    const planFinding={id:"PLAN-FRESH-1-001",severity:3,mandatory:true,obligation:"FR-001",title:"Fixture defect",claim:"Plan missed assertion",evidence:[{artifact:"plan.md",code:"source.txt"}],remedies:["Add assertion"]};
    json(round+"lens-fresh.yaml",{schema:"review-findings/v1",complete:true,phase:"plan",round:1,lens:"fresh",input_digest:p.digest,findings:[planFinding]});
    const repairedPins=run("round-input");
    put(round+"refute.md","---\ninput_digest: "+repairedPins.input_digest+"\nlens_digest: "+repairedPins.lens_digest+"\n---\n\n| ID | Verdict | Kind | Decision | Reason |\n|----|----|----|----|----|\n| PLAN-FRESH-1-001 | confirmed | fix | - | Fixture |\n");
    put("plan.md","## Design\nPreserve the public entry and assert the emitted artifact.\n");commit("repair plan");
    const verifyPins=run("verify-input");
    put(round+"verify-1.md","---\ninput_digest: "+verifyPins.input_digest+"\nrefute_digest: "+verifyPins.refute_digest+"\n---\n\n| ID | Status | Reason |\n|----|----|----|\n| PLAN-FRESH-1-001 | resolved | Assertion added |\n");commit("verify specific fix");
    assert.equal(run("plan-status").unresolved,0);assert.equal(run("plan-status").fresh_eyes_required,true);
    assert.match(run("plan-status","--final",false),/fresh-eyes round/);
    const fresh=run("snapshot","plan"),round2="reviews/plan/round-2/";
    json(round2+"input.json",fresh);put(round2+"base.sha",fresh.head+"\n");commit("next fresh round");
    for(const lens of ["fresh","architecture","testability"])json(round2+"lens-"+lens+".yaml",{schema:"review-findings/v1",complete:true,phase:"plan",round:2,lens,input_digest:fresh.digest,findings:[],...(lens==="architecture"?{reviewer:"architect-andy"}:lens==="testability"?{reviewer:"tester-timmy"}:{})});
    const freshPins=run("round-input");
    put(round2+"refute.md","---\ninput_digest: "+freshPins.input_digest+"\nlens_digest: "+freshPins.lens_digest+"\n---\n\n| ID | Verdict | Kind | Decision | Reason |\n|----|----|----|----|----|\n");commit("fresh independent clean round");
    assert.equal(run("plan-status","--final").ready,true);

    put("tasks.md","## Phase 1: Setup\n- [ ] T001 Prepare adapter\n## Phase 2: Work\n- [ ] T002 Relocate module\n");
    const contract={schema:"ocelle-execution-contract/v2",architectureReview:"required",implementationTestingReview:"required",
      assuranceTasks:[{id:"INV-001",owner:"T001",verify:["T002"]},{id:"IMP-001",owner:"T001",verify:["T002"]}],
      requirementProofs:[
        {id:"FR-001",owner:"T001",verify:"T002",behavior:"Old format remains valid",positive:"Compare output",negative:"Invalid format fails",scope:"Public entry"},
        {id:"SC-001",owner:"T002",verify:"T002",behavior:"Public entry works",positive:"Import output",negative:"Missing module fails",scope:"Consumer build"}
      ],initialFacts:["old-entry"],tasks:[
      {id:"T001",phase:1,dependsOn:[],requires:["old-entry"],establishes:["adapter"],invalidates:[],covers:["FR-001"],writes:["src/adapter.js"],moves:[]},
      {id:"T002",phase:2,dependsOn:["T001"],requires:["adapter"],establishes:["new-location"],invalidates:[],covers:["SC-001"],writes:["src/old.js","src/module.js"],moves:[{from:"src/old.js",to:"src/module.js"}]}
    ],checkpoints:[
      {after:"T001",requires:["adapter"],evidence:"Build adapter."},
      {after:"T002",requires:["old-entry","new-location"],evidence:"Exercise public entry."}
    ]};
    const {implementationTestingReview,...unmarked}=contract;
    json("execution-contract.json",unmarked);
    assert.match(run("contract",undefined,false),/implementationTestingReview policy/);
    json("execution-contract.json",contract);commit("tasks and contract");
    assert.equal(run("contract").tasks,2);
    assert.match(run("analysis-status",undefined,false),/missing evidence/);
    const topics=["sequencing","compatibility","integration","architecture","verification","repository-drift"].map(id=>({id,assessment:"checked",evidence:"Synthetic control; not production evidence."}));
    const proofChecks=["FR-001","SC-001","INV-001","IMP-001"].map(id=>({id,assessment:"checked",evidence:"Synthetic proof"}));
    const hash=content=>createHash("sha256").update(content).digest("hex");
    function blind(round,findings=[]){
      const input=run("blind-input");assert.equal(input.round,round);assert.equal(input.reused,false);
      const review={schema:"ocelle-execution-review/v2",complete:true,round,input_digest:input.input_digest,head:input.head,topics,findings,proofChecks};
      const before=git("rev-parse","HEAD");
      json("reviews/execution/blind-"+round+".json",review);commit("blind review");
      assert.equal(scope("execution-blind",before).status,0);
      assert.equal(scope("execution-review",before).status,1);
      assert.equal(run("blind-input").reused,true);
      return hash(JSON.stringify(review)+"\n");
    }
    const blindDigest=blind(1);
    const a=run("snapshot","tasks");
    put("analysis-report.md","---\nanalyzed_at: 2026-01-01T00:00:00Z\nhead: "+a.head+"\ninput_digest: "+a.digest+"\ncritical: 0\nhigh: 0\nmedium: 0\nlow: 0\ncoverage: 100\n---\n\n| ID | Category | Severity | Location(s) | Summary | Recommendation |\n|----|----|----|----|----|----|\n");
    commit("analysis");
    assert.match(run("execution-status","--final",false),/execution review missing/);
    const e=run("snapshot","execution");
    json("reviews/execution/check-1.json",{schema:"ocelle-execution-review/v2",complete:true,round:1,input_digest:e.digest,head:e.head,blind_digest:blindDigest,topics,findings:[]});
    commit("independent review");
    assert.match(run("execution-status","--final",false),/architecture-1.json/);
    const arch={schema:"ocelle-architecture-review/v1",reviewer:"architect-andy",complete:true,stage:"execution",round:1,
      input_digest:e.digest,head:e.head,topics:["boundaries","compatibility","sequencing","graph-and-inventory","enforcement","integration"].map(id=>({id,assessment:"checked",evidence:"Synthetic control; not production evidence."})),
      findings:[{id:"ARCH-001",severity:"blocking",mandatory:true,obligation:"Fixture contract",route:"remediate",claim:"Bad boundary",evidence:"fixture",remedy:"Correct it"}]};
    json("reviews/execution/architecture-1.json",arch);commit("blocking architecture evidence");
    assert.match(run("execution-status","--final",false),/regression-1.json/);
    const reg={schema:"ocelle-design-regression/v1",reviewer:"reviewer-renata",complete:true,round:1,
      head:e.head,input_digest:e.digest,topics:REGRESSION_TOPICS.map(id=>({id,assessment:"checked",evidence:"Synthetic control"})),
      findings:[{id:"REG-001",severity:"HIGH",mandatory:true,obligation:"Fixture contract",route:"tasks",claim:"fixture",evidence:"fixture",remedy:"fixture"}]};
    json("reviews/execution/regression-1.json",reg);commit("blocking regression evidence");
    assert.match(run("execution-status","--final",false),/testing-1.json/);
    const testing={schema:"ocelle-testing-review/v1",reviewer:"tester-timmy",complete:true,round:1,head:e.head,input_digest:e.digest,
      proofChecks:proofChecks.map(p=>({...p,positive:"Observable valid fixture",negative:"Observable broken fixture",scope:"Fixture test"})),findings:[]};
    json("reviews/execution/testing-1.json",testing);commit("testing evidence");
    assert.equal(run("execution-status").blocking,2);
    assert.match(run("execution-status","--final",false),/not ready/);
    // A subsequent pass independently rechecks both reports, preserving the previous record.
    // A next round cannot use the specialist receipts before a blind receipt.
    assert.match(run("architecture-input",undefined,false),/blind-2.json/);
    const blind2=blind(2);
    const next=run("architecture-input");assert.equal(next.round,2);assert.equal(next.reused,false);
    json("reviews/execution/architecture-2.json",{...arch,round:2,findings:[]});commit("clean architecture evidence");
    assert.equal(run("architecture-input").reused,true);
    const rp=run("regression-input");assert.equal(rp.round,2);assert.equal(rp.reused,false);
    const beforeRegression=git("rev-parse","HEAD");
    json("reviews/execution/regression-2.json",{...reg,round:2,findings:[]});commit("clean regression evidence");
    assert.equal(scope("design-regression",beforeRegression).status,0);
    assert.equal(scope("execution-review",beforeRegression).status,1);
    assert.equal(run("regression-input").reused,true);
    const tp=run("testing-input");assert.equal(tp.round,2);assert.equal(tp.reused,false);
    const beforeTesting=git("rev-parse","HEAD");
    json("reviews/execution/testing-2.json",{...testing,round:2});commit("clean testing evidence");
    assert.equal(scope("testing-execution",beforeTesting).status,0);assert.equal(scope("execution-review",beforeTesting).status,1);
    assert.equal(run("testing-input").reused,true);
    const prior=JSON.parse(execFileSync("git",["show","HEAD:"+feature+"/reviews/execution/check-1.json"],{cwd:root,encoding:"utf8"}));
    json("reviews/execution/check-2.json",{...prior,round:2,blind_digest:blind2});commit("second independent review");
    assert.equal(run("execution-status","--final").ready,true);
    assert.equal(run("baseline-status").ready,false);
    assert.match(run("entry",undefined,false),/baseline-reconciliation-1.json/);
    git("update-ref","refs/remotes/origin/landing",base);
    const bi=run("baseline-input");
    const baselineReceipt={schema:"ocelle-baseline-reconciliation/v1",reviewer:"verifier-vera",complete:true,input_digest:bi.input_digest,
      upstream:[{id:"UP-001",designSha:base,landedSha:base,targetTip:base,landingEvidence:"fixture merge",contracts:[{id:"C-001",result:"match",evidence:"fixture content compared",landed:[{path:"source.txt",blob:git("rev-parse",base+":source.txt")}]}]}]};
    const beforeBaseline=git("rev-parse","HEAD");
    json("reviews/execution/baseline-reconciliation-1.json",baselineReceipt);commit("baseline review");
    assert.equal(scope("baseline-reconciliation",beforeBaseline).status,0);
    assert.match(run("entry",undefined,false),/baseline-approval-1.json/);
    json("reviews/execution/baseline-approval-1.json",{schema:"ocelle-baseline-approval/v1",accepted_by:"human:operator",input_digest:bi.input_digest,receipt_digest:hash(JSON.stringify(baselineReceipt)+"\n"),rationale:"fixture operator approval"});commit("baseline approval");
    assert.equal(run("entry").applicable,true);
    const cleanHead=git("rev-parse","HEAD");
    // Omit an independent blind finding in reconciliation: even an otherwise green collection fails.
    const lowMandatory={id:"EXEC-001",severity:"LOW",mandatory:true,obligation:"Fixture MUST",route:"tasks",claim:"Bad contract",evidence:"Fixture",remedy:"Fix"};
    const third=blind(3,[lowMandatory]);
    json("reviews/execution/check-3.json",{...prior,round:3,blind_digest:third});commit("omit blind issue");
    assert.match(run("execution-status",undefined,false),/omitted or altered blind finding/);
    json("reviews/execution/check-3.json",{...prior,round:3,blind_digest:third,findings:[lowMandatory]});
    json("reviews/execution/architecture-3.json",{...arch,round:3,findings:[]});
    json("reviews/execution/regression-3.json",{...reg,round:3,findings:[]});
    json("reviews/execution/testing-3.json",{...testing,round:3});commit("retain blind blocker");
    assert.equal(run("execution-status").blocking,1);
    assert.equal(run("execution-status").can_defer,false);
    git("reset","--hard",cleanHead);
    // Explicit deferral is restricted to non-mandatory medium findings and exact receipt bytes.
    const thirdMedium=blind(3);
    const medium={id:"REG-002",severity:"MEDIUM",mandatory:false,route:"tasks",claim:"Residual risk",evidence:"Fixture",remedy:"Follow up"};
    json("reviews/execution/check-3.json",{...prior,round:3,blind_digest:thirdMedium});
    json("reviews/execution/architecture-3.json",{...arch,round:3,findings:[]});
    json("reviews/execution/regression-3.json",{...reg,round:3,findings:[medium]});
    json("reviews/execution/testing-3.json",{...testing,round:3});commit("medium blocker");
    const status=run("execution-status");
    assert.equal(status.blocking,1);assert.equal(status.can_defer,true);
    assert.match(run("execution-status","--final",false),/not ready/);
    const decision={schema:"ocelle-execution-deferral/v1",accepted_by:"human:operator",...status.deferral_input,
      findings:[{id:"REG-002",rationale:"Synthetic residual risk",followUp:"Fixture issue"}]};
    json("reviews/execution/deferral-3.json",decision);commit("synthetic operator decision");
    assert.equal(run("execution-status","--final").ready,true);
    json("reviews/execution/regression-3.json",{...reg,round:3,findings:[{...medium,evidence:"Changed"}]});commit("changed receipt");
    assert.match(run("execution-status","--final",false),/stale or invalid execution deferral/);
    git("reset","--hard",cleanHead);
    git("commit","--allow-empty","-qm","same tree, different commit identity");
    assert.equal(run("execution-status","--final").ready,true);
    const original=git("rev-parse","HEAD");
    put("tasks.md","## Phase 1: Setup\n- [ ] T001 Prepare adapter with changed semantics\n## Phase 2: Work\n- [ ] T002 Relocate module\n");
    commit("modify reviewed input");
    assert.match(run("execution-status","--final",false),/stale review/);
    git("reset","--hard",original);
    assert.equal(run("execution-status","--final").ready,true);
    git("update-ref","refs/remotes/origin/main",original);
    assert.match(run("execution-status","--final",false),/stale review/);
  } finally {rmSync(root,{recursive:true,force:true});}
});
