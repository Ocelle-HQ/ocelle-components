import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, realpathSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { architectureRequired, architectureReview } from "../bin/architecture-evidence.mjs";
const A="a".repeat(40),B="b".repeat(40),D="d".repeat(64);
const expected={stage:"phase",phase:1,round:1,head:B,base:A};
const receipt=(overrides={})=>({schema:"ocelle-architecture-review/v1",reviewer:"architect-andy",complete:true,...expected,
  topics:["boundaries","compatibility","sequencing","graph-and-inventory","enforcement","integration"].map(id=>({id,assessment:"checked",evidence:"synthetic fixture"})),findings:[],...overrides});
const review=(r,e=expected)=>architectureReview(JSON.stringify(r),e);
const blocker={id:"ARCH-001",severity:"blocking",route:"remediate",claim:"fixture dependency",evidence:"fixture path",remedy:"fixture remedy"};
test("architecture activation is explicit and invalid values are rejected",()=>{
  assert.equal(architectureRequired({}),false);
  assert.equal(architectureRequired({architectureReview:"required"}),true);
  assert.throws(()=>architectureRequired({architectureReview:false}),/policy/);
});
test("a complete clean receipt passes; missing topics, wrong reviewer, stale candidate, base, phase and round fail",()=>{
  assert.equal(review(receipt()).ready,true);
  for(const overrides of [{topics:[]},{reviewer:"reviewer-renata"},{head:A},{base:B},{phase:2},{round:2},{complete:false}])
    assert.throws(()=>review(receipt(overrides)));
  assert.throws(()=>architectureReview(JSON.stringify(receipt()).replace('"complete":true','"complete":false,"complete":true'),expected),/duplicate/);
});
test("unknown topics block; blocker and operator routes cannot be waived",()=>{
  const r=receipt();r.topics[0].assessment="unknown";
  assert.throws(()=>review(r),/unknown/);
  r.topics[0].finding=blocker.id;r.findings=[blocker];assert.equal(review(r).ready,false);
  r.findings[0]={...blocker,route:"operator"};assert.equal(review(r).operator_required,1);
  r.findings[0].severity="note";assert.throws(()=>review(r),/operator/);
});
test("execution digest rejects stale design and stage mismatch",()=>{
  const e={stage:"execution",round:1,input_digest:D},r=receipt({...e});
  assert.equal(review(r,e).ready,true);
  assert.throws(()=>review(r,{...e,input_digest:"e".repeat(64)}),/stale/);
});
test("native fixture: phase and landing statuses reject stale candidates; legacy skips; scope is limited",()=>{
  const root=realpathSync(mkdtempSync(join(tmpdir(),"andy-fixture-"))), feature="specs/001-fixture";
  const cli=fileURLToPath(new URL("../bin/architecture-evidence.mjs",import.meta.url));
  const guard=fileURLToPath(new URL("../bin/scope-check.sh",import.meta.url));
  const git=(...args)=>execFileSync("git",args,{cwd:root,encoding:"utf8"}).trim();
  const write=(name,body)=>{const file=join(root,name);mkdirSync(dirname(file),{recursive:true});writeFileSync(file,body);};
  const commit=message=>{git("add",".");git("commit","-qm",message);return git("rev-parse","HEAD");};
  const run=(mode,phase,ok=true)=>{const p=spawnSync(process.execPath,[cli,mode,feature,...(phase?[String(phase)]:[])],{cwd:root,encoding:"utf8"});if(!ok){assert.notEqual(p.status,0);return p.stderr;}assert.equal(p.status,0,p.stderr);return JSON.parse(p.stdout);};
  const record=pin=>{const {applicable,file,reused,...values}=pin;write(file,JSON.stringify(receipt(values)));};
  try{
    git("init","-q");git("config","user.name","Synthetic fixture");git("config","user.email","fixture@example.invalid");git("config","commit.gpgsign","false");
    write(feature+"/spec.md","# Fixture");write("src.txt","initial");const main=commit("main");git("update-ref","refs/remotes/origin/main",main);
    assert.equal(run("required").applicable,false);
    write(feature+"/execution-contract.json",JSON.stringify({architectureReview:"required"}));
    const base=commit("contract");write(feature+"/reviews/phase-1/base.sha",base);write("src.txt","candidate");const candidate=commit("phase");
    assert.equal(run("required").applicable,true);assert.match(run("phase-status",1,false),/missing/);
    const pin=run("phase-input",1);record(pin);commit("architecture phase");
    assert.equal(run("phase-status",1).ready,true);assert.equal(run("phase-input",1).reused,true);
    const allowed=spawnSync("bash",[guard,"architecture-phase",candidate],{cwd:root,encoding:"utf8"});assert.equal(allowed.status,0,allowed.stderr);
    write("src.txt","changed");commit("unreviewed");
    assert.match(run("phase-status",1,false),/stale/);
    assert.equal(spawnSync("bash",[guard,"architecture-phase",candidate],{cwd:root}).status,1);
    const lp=run("landing-input");record(lp);commit("landing evidence");assert.equal(run("landing-status").ready,true);
    write("other.txt","another source");commit("changed");assert.match(run("landing-status",undefined,false),/stale/);
  }finally{rmSync(root,{recursive:true,force:true});}
});
