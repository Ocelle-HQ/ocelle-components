import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, realpathSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { phaseTestingRequired, phaseTestingIds, phaseTestingReview, previousTesting, priorPhaseTesting } from "../bin/phase-testing-evidence.mjs";
const A="a".repeat(40), B="b".repeat(40);
const contract={schema:"ocelle-execution-contract/v2",implementationTestingReview:"required",
  tasks:[{id:"T001",phase:1,covers:["FR-001"]},{id:"T002",phase:2,covers:["FR-002"]}],
  requirementProofs:[{id:"FR-001",owner:"T001",verify:"T002"},{id:"FR-002",owner:"T002",verify:"T002"}],
  assuranceTasks:[{id:"INV-001",owner:"T001",verify:["T002"]}],
  checkpoints:[{after:"T001"},{after:"T002"}]};
const ids=phaseTestingIds(contract,1);
const expected={phase:1,round:1,base:A,head:B,proofIds:ids,previous:{digest:null,ids:[]}};
const observation=(input,overrides={})=>({input,expected:"intended observable result",actual:"observed",output:"fixture output",command:"run isolated fixture",environment:"pinned node",mode:"local",exitCode:0,status:"matched",...overrides});
const receipt=(e=expected)=>({schema:"ocelle-phase-testing-review/v1",reviewer:"tester-timmy",complete:true,phase:e.phase,round:e.round,base:e.base,head:e.head,
  previous_digest:e.previous.digest,previous:[],findings:[],
  controls:[{id:"CONTROL-001",covers:e.proofIds,citation:"spec.md FR-001 and approved checkpoint",scope:"candidate fixture",
    positive:observation("one valid identity"),negative:observation("duplicate identity")} ]});
const blocker={id:"PHASE-TEST-001",severity:"blocking",route:"remediate",claim:"duplicate accepted",evidence:"observed acceptance",remedy:"add red test and reject duplicate"};
const judge=(r,e=expected)=>phaseTestingReview(JSON.stringify(r),e);
test("activation and inventory cover phase tasks, owner/verify requirements, assurance and checkpoint",()=>{
  assert.equal(phaseTestingRequired({}),false);
  assert.equal(phaseTestingRequired(contract),true);
  assert.throws(()=>phaseTestingRequired({...contract,implementationTestingReview:false}),/policy/);
  assert.deepEqual(ids,["FR-001","INV-001","T001","checkpoint:T001"]);
  assert.deepEqual(phaseTestingIds(contract,2),["FR-001","FR-002","INV-001","T002","checkpoint:T002"]);
  assert.throws(()=>phaseTestingIds({...contract,checkpoints:[]},1),/checkpoint/);
});
test("independent phase testing receipt rejects wrong candidate, identity, phase, round, missing coverage and vacuous control",()=>{
  assert.equal(judge(receipt()).ready,true);
  for(const mutate of [
    r=>r.reviewer="reviewer-renata",r=>r.head=A,r=>r.base=B,r=>r.round=2,r=>r.phase=2,r=>r.complete=false,
    r=>r.controls=[],r=>r.controls[0].covers=["T001"],r=>r.controls[0].covers=[...ids,"OTHER"],
    r=>r.controls[0].negative=null,r=>r.controls[0].negative.input=r.controls[0].positive.input,
    r=>r.controls[0].negative.output="",r=>r.controls[0].negative.exitCode=null,
    r=>r.controls[0].negative.mode="prediction",r=>r.controls[0].negative.mode="ci",
    r=>r.previous_digest="a".repeat(64),r=>r.controls[0].negative.status="mismatch",r=>r.controls[0].negative.status="unknown"
  ]){const r=receipt();mutate(r);assert.throws(()=>judge(r));}
});
test("a green positive control cannot waive duplicate acceptance or unavailable negative control",()=>{
  for(const status of ["mismatch","unknown"]){
    const r=receipt();r.controls[0].negative.status=status;r.controls[0].negative.finding=blocker.id;r.findings=[blocker];
    assert.equal(judge(r).ready,false);assert.equal(judge(r).blocking,1);
    r.findings[0]={...blocker,severity:"note"};assert.throws(()=>judge(r),/blocking/);
  }
  const r=receipt();r.findings=[{...blocker,route:"operator"}];assert.equal(judge(r).operator_required,1);
});
test("prior blockers must be reconciled, never silently dropped or marked unresolved without a new blocker",()=>{
  const first=receipt();first.findings=[blocker];first.controls[0].negative={...first.controls[0].negative,status:"mismatch",finding:blocker.id};
  const prev=previousTesting(JSON.stringify(first),1,2),e={...expected,round:2,previous:prev};
  const second=receipt(e);assert.throws(()=>judge(second,e),/inventory mismatch/);
  second.previous=[{id:blocker.id,status:"unresolved",evidence:"still accepts duplicate"}];assert.throws(()=>judge(second,e),/unresolved/);
  second.previous=[{id:blocker.id,status:"resolved",evidence:"independent duplicate probe now rejects"}];assert.equal(judge(second,e).ready,true);
});
test("human change-request rounds do not overwrite or waive the last specialist receipt",()=>{
 const r=receipt();r.findings=[blocker];const bytes=JSON.stringify(r),prev=previousTesting(bytes,1,2);
 const files={"round-1.md":"---\nreviewer: reviewer-renata\nphase_testing_digest: "+prev.digest+"\n---\n",
  "phase-testing-1.json":bytes,"round-2.md":"---\nreviewer: human:operator (operator round, recorded by the orchestrator)\nverdict: changes_requested\n---\n"};
 assert.deepEqual(priorPhaseTesting(p=>files[p]??null,1,3),prev);
 files["round-1.md"]="---\nreviewer: reviewer-renata\nphase_testing_digest: wrong\n---\n";
 assert.throws(()=>priorPhaseTesting(p=>files[p]??null,1,3),/not bound/);
 delete files["phase-testing-1.json"];assert.throws(()=>priorPhaseTesting(p=>files[p]??null,1,3),/missing/);
});
test("native receipt-only role, digest binding, completion and admission fail closed; legacy pin stays unchanged",()=>{
  const root=realpathSync(mkdtempSync(join(tmpdir(),"ocelle-phase-testing-"))), feature="specs/001-fixture",dir=feature+"/reviews/phase-1";
  const cli=fileURLToPath(new URL("../bin/phase-testing-evidence.mjs",import.meta.url));
  const gate=fileURLToPath(new URL("../bin/phase-evidence.mjs",import.meta.url));
  const git=(...args)=>execFileSync("git",args,{cwd:root,encoding:"utf8",stdio:["ignore","pipe","pipe"]}).trim();
  const write=(path,data)=>{const file=join(root,path);mkdirSync(dirname(file),{recursive:true});writeFileSync(file,typeof data==="string"?data:JSON.stringify(data));};
  const commit=msg=>{git("add","-A");git("commit","-qsm",msg);return git("rev-parse","HEAD");};
  const run=(mode,...args)=>spawnSync(process.execPath,[cli,mode,feature,...args],{cwd:root,encoding:"utf8"});
  const units=(mode,...args)=>spawnSync(process.execPath,[gate,mode,feature,...args],{cwd:root,encoding:"utf8"});
  const ok=r=>{assert.equal(r.status,0,r.stderr);return JSON.parse(r.stdout);};
  try{
    git("init","-q");git("config","user.name","Fixture");git("config","user.email","fixture@example.invalid");
    write(feature+"/spec.md","# Spec\n");write(feature+"/plan.md","# Plan\n");write(feature+"/design-assurance.json","{}");write(feature+"/contracts/gate.md","Reject duplicates\n");
    write(feature+"/tasks.md","## Phase 1: Setup\n- [ ] T001 prove\n## Phase 2: Next\n- [ ] T002 continue\n");
    const {implementationTestingReview,...legacy}=contract;write(feature+"/execution-contract.json",legacy);commit("legacy");
    assert.equal(ok(run("required")).applicable,false);
    write(feature+"/execution-contract.json",contract);const base=commit("approved design");
    write(dir+"/base.sha",base);write(feature+"/tasks.md","## Phase 1: Setup\n- [X] T001 prove\n## Phase 2: Next\n- [ ] T002 continue\n");
    write("src.txt","implementation");const candidate=commit("implementation");
    const i=ok(run("input","1"));assert.equal(i.reused,false);assert.deepEqual(i.proofIds,ids);
    assert.notEqual(run("status","1").status,0);
    const r=receipt(i);write(i.file,r);write(dir+"/other-receipt.json","bad");commit("bad review");assert.match(run("check","1",candidate).stderr,/exact receipt/);
    git("reset","--hard",candidate);write(i.file,r);commit("receipt");const status=ok(run("check","1",candidate));assert.equal(status.ready,true);
    assert.equal(ok(run("input","1")).reused,true);
    const review={phase:1,round:1,reviewer:"reviewer-renata",verdict:"approved",base,head:candidate,tdd_check:"pass",contract_check:"pass",mutation_check:"pass",checks_check:"pass",plants_check:"not_applicable"};
    const writeReview=()=>write(dir+"/round-1.md","---\n"+Object.entries(review).map(([k,v])=>k+": "+v).join("\n")+"\n---\n\n"+["Findings","Test quality","Checks run","Earlier findings","Contract fidelity"].map(x=>"## "+x+"\n\nnone\n").join("\n"));
    write(dir+"/tdd-check.json",{phase:1,status:"pass",base,head:candidate,head_exit:0,final_tests_on_base_exit:1,red_commits:[{sha:base,exit_code:1}],problems:[]});
    writeReview();commit("missing digest");
    assert.match(units("require-phase","1").stderr,/phase testing review/);
    assert.match(units("admit-phase","2").stderr,/phase testing review/);
    review.phase_testing_digest=status.digest;writeReview();const reviewed=commit("bound review");
    assert.equal(ok(units("require-phase","1")).verdict,"approved");
    assert.equal(ok(units("admit-phase","2")).ready,true);
    // Unknown negative remains blocking even if the latest verdict is recorded as operator-accepted.
    r.controls[0].negative={...r.controls[0].negative,status:"unknown",finding:blocker.id};r.findings=[blocker];write(i.file,r);
    review.phase_testing_digest=judge(r,i).digest;review.verdict="changes_requested";writeReview();
    write(dir+"/operator-accepted.md","---\nphase: 1\naccepted_round: 1\naccepted_by: human:fixture\nhead: "+candidate+"\n---\n");commit("blocked acceptance");
    assert.match(units("require-phase","1").stderr,/phase testing review/);
    git("reset","--hard",reviewed);write("src.txt","changed");commit("stale");
    assert.match(units("require-phase","1").stderr,/phase testing review/);
    git("reset","--hard",reviewed);write(feature+"/contracts/gate.md","weakened");commit("contract drift");
    assert.match(units("require-phase","1").stderr,/approved design drift: contracts/);
  }finally{rmSync(root,{recursive:true,force:true});}
});
test("native and interactive wiring invokes fresh Timmy before Andy and Renata; copies stay in sync",()=>{
 const file=p=>readFileSync(new URL("../../../"+p,import.meta.url),"utf8");
 const native=file("tooling/speckit/workflows/ocelle-story/workflow.yml");
 assert.equal(native,file(".specify/workflows/ocelle-story/workflow.yml"));
 assert.ok(native.indexOf("id: testing-phase-review")<native.indexOf("id: architecture-review"));
 assert.ok(native.indexOf("id: testing-phase-check")<native.indexOf("id: review\n"));
 const skill=file(".claude/skills/ocelle-run/SKILL.md");
 assert.ok(skill.indexOf("testing-phase-input N")<skill.indexOf("`mode=architecture phase=N`"));
 assert.match(skill,/testing-phase-check N <prior-head>/);
 assert.match(file("tooling/speckit/extensions/story/commands/speckit.story.review.md"),/phase_testing_digest/);
 assert.equal(JSON.parse(file(".specify/workflows/workflow-registry.json")).workflows["ocelle-story"].version,"1.4.0");
});
