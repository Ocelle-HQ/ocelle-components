import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parsePhases, header, inspectPhase } from "../bin/phase-evidence.mjs";
import { architectureDigest } from "../bin/architecture-evidence.mjs";

const A = "a".repeat(40), B = "b".repeat(40), C = "c".repeat(40);
const phase = { phase:1, title:"Proof", story:"", open:0, total:1, ids:["T001"] };
function receipt() {
  return { base:A, boundary:B, round:1, reviewSections:true, blocking:false, exempt:false,
    review:{phase:"1",round:"1",reviewer:"reviewer-renata",verdict:"approved",base:A,head:B,tdd_check:"pass",
      contract_check:"pass",mutation_check:"pass",checks_check:"pass",plants_check:"pass"},
    tdd:{phase:"1",status:"pass",base:A,head:B,head_exit:0,final_tests_on_base_exit:1,red_commits:[{sha:C,exit_code:1}],problems:[]},
    plants:{base:A,candidate:B,source:"local",exit:"0"} };
}
const equal = (a,b) => a===b;
const inspect = e => inspectPhase(phase,e,equal,true);
test("task parsing requires numbered nonempty phases and unique IDs", () => {
  assert.deepEqual(parsePhases("## Phase 1: Setup\n- [X] T001 a\n## Phase 2: User Story 1\n- [ ] T002 b\n").map(p=>[p.phase,p.total,p.open,p.story]), [[1,1,0,""],[2,1,1,"US1"]]);
  assert.throws(()=>parsePhases("## Phase 1: Setup\n- [X] T001\n## Phase 2: Empty"));
  assert.throws(()=>parsePhases("## Phase 1: Setup\n- [X] T001\n- [X] T001"));
  assert.throws(()=>header("---\nverdict: approved\nverdict: changes_requested\n---"));
});
test("complete evidence is approved",()=>assert.deepEqual(inspect(receipt()).problems,[]));
test("structured missing-module base is permitted only with assertion red on scaffold",()=>{
  const e=receipt(); e.tdd.final_tests_on_base_exit=3;
  assert.ok(inspect(e).problems.includes("TDD pass lacks independent red/green results"));
  e.tdd.final_tests_on_scaffold_exit=1;
  assert.deepEqual(inspect(e).problems,[]);
});
test("all checked tasks do not substitute for independent review or TDD",()=>{
  const e=receipt(); e.review=null; e.tdd=null; e.round=0;
  assert.ok(inspect(e).problems.includes("independent review missing or incomplete"));
  assert.ok(inspect(e).problems.includes("TDD check missing or phase mismatch"));
});
test("stale review, red acceptance check and missing contract review block",()=>{
  const e=receipt(); e.review.head=C; e.review.contract_check="fail"; e.review.checks_check="fail";
  assert.ok(inspect(e).problems.includes("review does not cover the phase boundary"));
  assert.ok(inspect(e).problems.includes("contract fidelity review missing or failed"));
  assert.ok(inspect(e).problems.includes("required check review missing or failed"));
});
test("recorded red or cancelled checks are not green; receipts need a candidate",()=>{
  const e=receipt(); e.tdd.head_exit=1; e.plants.exit="2"; e.review.mutation_check="fail";
  assert.ok(inspect(e).problems.includes("TDD pass lacks independent red/green results"));
  assert.ok(inspect(e).problems.includes("plants result missing, failed or on another base"));
  assert.ok(inspect(e).problems.includes("mutation review missing or failed"));
  e.plants={base:A,candidate:C,source:"ci",exit:"0",run:"https://github.com/org/repo/actions/runs/123"};
  assert.ok(inspect(e).problems.includes("CI plants receipt lacks a bound successful run"));
});
test("operator acceptance cannot waive missing evidence or an open task",()=>{
  const e=receipt(); e.review.verdict="changes_requested";
  e.accepted={phase:"1",accepted_round:"1",accepted_by:"human:owner",head:B};
  assert.equal(inspect(e).verdict,"accepted");
  e.tdd.status="fail";
  assert.notEqual(inspect(e).verdict,"accepted");
  assert.ok(inspectPhase({...phase,open:1},receipt(),equal,true).problems.includes("unfinished tasks"));
});
test("architecture marked phases require current matching clean specialist evidence even with operator acceptance",()=>{
  const e=receipt();e.architectureRequired=true;
  assert.ok(inspect(e).problems.some(x=>x.includes("architecture review")));
  e.architecture={ready:true,digest:"a".repeat(64)};e.review.architecture_digest=e.architecture.digest;
  assert.deepEqual(inspect(e).problems,[]);
  e.architecture.ready=false;e.review.verdict="changes_requested";
  e.accepted={phase:"1",accepted_round:"1",accepted_by:"human:owner",head:B};
  assert.ok(inspect(e).problems.some(x=>x.includes("architecture review")));
});
test("blocking findings cannot coexist with an approved review",()=>{
  const e=receipt(); e.blocking=true;
  assert.ok(inspect(e).problems.includes("no current approval or operator acceptance"));
});
for(const version of [1,2])for(const marked of [false,true])test("native git fixture: evidence-only commits preserve approval; source changes invalidate it (schema=v"+version+", architecture="+marked+")",()=>{
  const root=mkdtempSync(join(tmpdir(),"ocelle-phase-gate-"));
  const path="specs/001-fixture", review=path+"/reviews/phase-1";
  const cli=fileURLToPath(new URL("../bin/phase-evidence.mjs",import.meta.url));
  const git=(...args)=>execFileSync("git",args,{cwd:root,encoding:"utf8",stdio:["ignore","pipe","pipe"]}).trim();
  const write=(name,body)=>{const file=join(root,name);mkdirSync(dirname(file),{recursive:true});writeFileSync(file,body);};
  const commit=message=>{git("add",".");git("commit","-qm",message);return git("rev-parse","HEAD");};
  const run=(mode,...args)=>spawnSync(process.execPath,[cli,mode,path,...args],{cwd:root,encoding:"utf8"});
  try {
    git("init","-q");git("config","user.name","Fixture");git("config","user.email","fixture@example.invalid");
    write(path+"/spec.md","# Spec\n");write(path+"/plan.md","# Plan\n");
    write(path+"/tasks.md","## Phase 1: Setup\n- [ ] T001 prove\n");
    write(path+"/execution-contract.json",JSON.stringify({schema:"ocelle-execution-contract/v"+version,tasks:[{id:"T001",phase:1}],...(marked?{architectureReview:"required",assuranceTasks:[]}:{})}));
    if(marked){write(path+"/design-assurance.json","{}");write(path+"/contracts/probe-evidence/probe.txt","fixture");}
    write(".specify/extensions/story/story-config.yml",'plants_command: "plants"\n');
    const base=commit("design");
    const admission=run("admit-phase","1");
    assert.equal(admission.status,0,admission.stderr);
    assert.deepEqual(JSON.parse(admission.stdout),{ready:true,phase:1});
    write(review+"/base.sha",base+"\n");write(path+"/tasks.md","## Phase 1: Setup\n- [X] T001 prove\n");
    write("src.txt","implementation\n");const head=commit("implementation");
    assert.equal(run("require-all").status,2);
    const e=receipt();e.review.base=base;e.review.head=head;e.tdd.base=base;e.tdd.head=head;e.tdd.red_commits=[{sha:base,exit_code:1}];
    const architecture=JSON.stringify({schema:"ocelle-architecture-review/v1",reviewer:"architect-andy",complete:true,stage:"phase",round:1,phase:1,base,head,topics:["boundaries","compatibility","sequencing","graph-and-inventory","enforcement","integration"].map(id=>({id,assessment:"checked",evidence:"Synthetic control"})),findings:[]});
    if(marked)e.review.architecture_digest=architectureDigest(architecture);
    write(review+"/tdd-check.json",JSON.stringify(e.tdd));
    write(review+"/round-1.md","---\n"+Object.entries(e.review).map(([k,v])=>k+": "+v).join("\n")+"\n---\n\n## Findings\n\nnone\n\n## Test quality\n\nproof\n\n## Contract fidelity\n\nproof\n\n## Checks run\n\nproof\n\n## Earlier findings\n\nnone\n");
    write(review+"/plants.md","- base: "+base+"\n- candidate: "+head+"\n- source: local\n- exit: 0\n");
    commit("review evidence");
    if(marked){assert.match(run("require-all").stderr,/architecture review/);write(review+"/architecture-1.json",architecture);commit("independent specialist receipt");}
    const result=run("require-all");
    assert.equal(result.status,0,result.stderr);assert.deepEqual(JSON.parse(run("units").stdout),[]);
    if(marked){
      const reviewed=git("rev-parse","HEAD");
      write(path+"/design-assurance.json","{\"changed\":true}");commit("assurance drift");
      assert.match(run("require-all").stderr,/approved design drift: design-assurance/);
      git("reset","--hard",reviewed);
      write(path+"/contracts/probe-evidence/probe.txt","changed");commit("probe drift");
      assert.match(run("require-all").stderr,/approved design drift: probe evidence/);
      git("reset","--hard",reviewed);
    }
    write("src.txt","unreviewed change\n");commit("unreviewed");
    assert.equal(run("require-all").status,2);
    write(path+"/tasks.md","## Phase 1: Setup\n- [X] T001 changed scope\n");commit("scope drift");
    assert.match(run("require-all").stderr,/approved design drift/);
  } finally {rmSync(root,{recursive:true,force:true});}
});

test("native phase admission rejects unsupported schemas separately from mismatched task inventories",()=>{
  const root=mkdtempSync(join(tmpdir(),"ocelle-phase-admission-"));
  const path="specs/001-fixture";
  const cli=fileURLToPath(new URL("../bin/phase-evidence.mjs",import.meta.url));
  const git=(...args)=>execFileSync("git",args,{cwd:root,encoding:"utf8",stdio:["ignore","pipe","pipe"]}).trim();
  const cases=[
    {contract:{schema:"ocelle-execution-contract/v3",tasks:[{id:"T001",phase:1}]},expected:/unsupported execution contract schema/},
    {contract:null,expected:/unsupported execution contract schema/},
    {contract:{tasks:[{id:"T001",phase:1}]},expected:/unsupported execution contract schema/},
    ...[1,2].flatMap(version=>[
      {contract:{schema:"ocelle-execution-contract/v"+version,tasks:[{id:"T002",phase:1}]},expected:/task inventory disagrees/},
      {contract:{schema:"ocelle-execution-contract/v"+version,tasks:[{id:"T001",phase:2}]},expected:/task inventory disagrees/},
      {contract:{schema:"ocelle-execution-contract/v"+version,tasks:[]},expected:/task inventory disagrees/},
      {contract:{schema:"ocelle-execution-contract/v"+version,tasks:[null]},expected:/task inventory disagrees/},
      {contract:{schema:"ocelle-execution-contract/v"+version},expected:/task inventory disagrees/},
    ]),
  ];
  try {
    git("init","-q");git("config","user.name","Fixture");git("config","user.email","fixture@example.invalid");
    mkdirSync(join(root,path),{recursive:true});
    writeFileSync(join(root,path,"tasks.md"),"## Phase 1: Setup\n- [ ] T001 prove\n");
    for(const [index,{contract,expected}] of cases.entries()){
      writeFileSync(join(root,path,"execution-contract.json"),JSON.stringify(contract));
      git("add",".");git("commit","-qm","case "+index);
      const result=spawnSync(process.execPath,[cli,"admit-phase",path,"1"],{cwd:root,encoding:"utf8"});
      assert.equal(result.status,2,JSON.stringify(contract));
      assert.match(result.stderr,expected,JSON.stringify(contract));
    }
  } finally {rmSync(root,{recursive:true,force:true});}
});
