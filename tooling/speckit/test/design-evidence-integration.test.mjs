import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, realpathSync } from "node:fs";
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
    assurance.assumptions=[{id:"RISK-001",risk:"high",claim:"fixture",source:"source.txt",rationale:"fixture",
      probe:{status:"pending",command:"fixture",expected:"fixture",reason:"not proved"}}];
    const beforeAssurance=git("rev-parse","HEAD");
    json("design-assurance.json",assurance);commit("pending assurance");
    assert.equal(scope("assurance-prepare",beforeAssurance).status,0);
    assert.equal(scope("design-regression",beforeAssurance).status,1);
    assert.match(run("assurance","--final",false),/unproved high-risk/);
    assurance.assumptions[0].probe={status:"passed",mode:"local",base,head:base,command:"fixture",
      expected:"fixture",observed:"fixture",exit:0,toolchain:"fixture",evidence:"fixture",isolation:"fixture"};
    json("design-assurance.json",assurance);commit("verified assurance");
    assert.equal(run("assurance","--final").ready,true);
    const p=run("snapshot","plan"),round="reviews/plan/round-1/";
    json(round+"input.json",p);put(round+"base.sha",p.head+"\n");commit("open round");
    const names=["correctness","a11y-security","testability","fresh","architecture"];
    for(const lens of names.slice(0,3))json(round+"lens-"+lens+".yaml",{schema:"review-findings/v1",complete:true,phase:"plan",round:1,lens,input_digest:p.digest,findings:[]});
    assert.match(run("round-input",undefined,false),/lens inventory/);
    json(round+"lens-fresh.yaml",{schema:"review-findings/v1",complete:true,phase:"plan",round:1,lens:"fresh",input_digest:p.digest,findings:[]});
    assert.match(run("round-input",undefined,false),/lens inventory/);
    json(round+"lens-architecture.yaml",{schema:"review-findings/v1",complete:true,phase:"plan",round:1,lens:"architecture",reviewer:"architect-andy",input_digest:p.digest,findings:[]});
    const pins=run("round-input");
    put(round+"refute.md","---\ninput_digest: "+pins.input_digest+"\nlens_digest: "+pins.lens_digest+"\n---\n\n| ID | Verdict | Kind | Decision | Reason |\n|----|----|----|----|----|\n");
    commit("complete clean round");
    assert.equal(run("plan-status","--final").ready,true);

    put("tasks.md","## Phase 1: Setup\n- [ ] T001 Prepare adapter\n## Phase 2: Work\n- [ ] T002 Relocate module\n");
    const contract={schema:"ocelle-execution-contract/v1",architectureReview:"required",
      assuranceTasks:[{id:"INV-001",owner:"T001",verify:["T002"]},{id:"IMP-001",owner:"T001",verify:["T002"]}],
      initialFacts:["old-entry"],tasks:[
      {id:"T001",phase:1,dependsOn:[],requires:["old-entry"],establishes:["adapter"],invalidates:[],covers:["FR-001"],writes:["src/adapter.js"]},
      {id:"T002",phase:2,dependsOn:["T001"],requires:["adapter"],establishes:["new-location"],invalidates:[],covers:["SC-001"],writes:["src/module.js"]}
    ],checkpoints:[
      {after:"T001",requires:["adapter"],evidence:"Build adapter."},
      {after:"T002",requires:["old-entry","new-location"],evidence:"Exercise public entry."}
    ]};
    json("execution-contract.json",contract);commit("tasks and contract");
    assert.equal(run("contract").tasks,2);
    assert.match(run("analysis-status",undefined,false),/missing evidence/);
    const a=run("snapshot","tasks");
    put("analysis-report.md","---\nanalyzed_at: 2026-01-01T00:00:00Z\nhead: "+a.head+"\ninput_digest: "+a.digest+"\ncritical: 0\nhigh: 0\nmedium: 0\nlow: 0\ncoverage: 100\n---\n\n| ID | Category | Severity | Location(s) | Summary | Recommendation |\n|----|----|----|----|----|----|\n");
    commit("analysis");
    assert.match(run("execution-status","--final",false),/execution review missing/);
    const e=run("snapshot","execution");
    json("reviews/execution/check-1.json",{schema:"ocelle-execution-review/v1",complete:true,input_digest:e.digest,head:e.head,topics:["sequencing","compatibility","integration","architecture","verification","repository-drift"].map(id=>({id,assessment:"checked",evidence:"Synthetic control; not production evidence."})),findings:[]});
    commit("independent review");
    assert.match(run("execution-status","--final",false),/architecture-1.json/);
    const arch={schema:"ocelle-architecture-review/v1",reviewer:"architect-andy",complete:true,stage:"execution",round:1,
      input_digest:e.digest,head:e.head,topics:["boundaries","compatibility","sequencing","graph-and-inventory","enforcement","integration"].map(id=>({id,assessment:"checked",evidence:"Synthetic control; not production evidence."})),
      findings:[{id:"ARCH-001",severity:"blocking",route:"remediate",claim:"Bad boundary",evidence:"fixture",remedy:"Correct it"}]};
    json("reviews/execution/architecture-1.json",arch);commit("blocking architecture evidence");
    assert.match(run("execution-status","--final",false),/regression-1.json/);
    const reg={schema:"ocelle-design-regression/v1",reviewer:"reviewer-renata",complete:true,round:1,
      head:e.head,input_digest:e.digest,topics:REGRESSION_TOPICS.map(id=>({id,assessment:"checked",evidence:"Synthetic control"})),
      findings:[{id:"REG-001",severity:"HIGH",route:"tasks",claim:"fixture",evidence:"fixture",remedy:"fixture"}]};
    json("reviews/execution/regression-1.json",reg);commit("blocking regression evidence");
    assert.equal(run("execution-status").blocking,2);
    assert.match(run("execution-status","--final",false),/not ready/);
    // A subsequent pass independently rechecks both reports, preserving the previous record.
    const next=run("architecture-input");assert.equal(next.round,2);assert.equal(next.reused,false);
    json("reviews/execution/architecture-2.json",{...arch,round:2,findings:[]});commit("clean architecture evidence");
    assert.equal(run("architecture-input").reused,true);
    const rp=run("regression-input");assert.equal(rp.round,2);assert.equal(rp.reused,false);
    const beforeRegression=git("rev-parse","HEAD");
    json("reviews/execution/regression-2.json",{...reg,round:2,findings:[]});commit("clean regression evidence");
    assert.equal(scope("design-regression",beforeRegression).status,0);
    assert.equal(scope("execution-review",beforeRegression).status,1);
    assert.equal(run("regression-input").reused,true);
    const prior=JSON.parse(execFileSync("git",["show","HEAD:"+feature+"/reviews/execution/check-1.json"],{cwd:root,encoding:"utf8"}));
    json("reviews/execution/check-2.json",prior);commit("second independent review");
    assert.equal(run("execution-status","--final").ready,true);
    assert.equal(run("entry").applicable,true);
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
