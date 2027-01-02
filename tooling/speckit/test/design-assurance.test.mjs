import test from "node:test";
import assert from "node:assert/strict";
import { planAssurance, assuranceTasks, regressionReview, REGRESSION_TOPICS } from "../bin/design-assurance.mjs";
const base = "a".repeat(40), head = "b".repeat(40), digest = "d".repeat(64);
import { sampleAssurance } from "./design-assurance-fixture.mjs";
const risk = (probe) => ({id:"RISK-001",risk:"high",claim:"fixture assertion",source:"source.txt:1",rationale:"risk fixture",probe});
const passed = {status:"passed",mode:"ci",base,head,command:"synthetic command",expected:"fixture result",
  observed:"fixture result",exit:0,toolchain:"fixture runtime",evidence:"fixture log",isolation:"fixture worktree",
  run:"https://github.com/example/repo/actions/runs/123"};
const c = () => ({tasks:[{id:"T001",dependsOn:[]},{id:"T002",dependsOn:["T001"]},{id:"T003",dependsOn:[]}],
  assuranceTasks:[{id:"INV-001",owner:"T001",verify:["T002"]},{id:"IMP-001",owner:"T001",verify:["T001"]}]});
const r = (overrides={})=>({schema:"ocelle-design-regression/v1",reviewer:"reviewer-renata",complete:true,round:1,
  head,input_digest:digest,topics:REGRESSION_TOPICS.map(id=>({id,assessment:"checked",evidence:"fixture"})),
  findings:[],...overrides});
test("assurance requires all categories, both scope and invariants, unique obligations and meaningful status",()=>{
  assert.equal(planAssurance(sampleAssurance(base)).ready,true);
  for (const mutate of [
    a=>a.impact.pop(), a=>a.impact.push(a.impact[0]), a=>a.invariants=[],
    a=>delete a.invariants[0].transitive, a=>delete a.invariants[0].error,
    a=>a.impact[0].obligations=[], a=>a.impact[1].obligations=a.impact[0].obligations,
    a=>a.impact[1].evidence="", a=>a.impact[0].obligations[0].decisionEvidence=""
  ]) {const a=sampleAssurance(base);mutate(a);assert.throws(()=>planAssurance(a));}
});
test("high risk requires an observed passing scoped probe, including CI URL and matching base",()=>{
  const a=sampleAssurance(base);
  a.assumptions=[risk({status:"pending",command:"fixture",expected:"fixture",reason:"not available"})];
  assert.deepEqual(planAssurance(a).pending,["RISK-001"]);
  a.assumptions[0].probe={...a.assumptions[0].probe,status:"failed"};
  assert.equal(planAssurance(a).ready,false);
  a.assumptions[0].probe=passed;
  assert.equal(planAssurance(a).ready,true);
  for(const overrides of [{base:head},{head:"short"},{exit:1},{run:"https://example.com/run"},{observed:""},{isolation:""}]){
    a.assumptions[0].probe={...passed,...overrides};assert.throws(()=>planAssurance(a));
  }
});
test("every declared obligation has a real owner and ordered proof tasks",()=>{
  const assurance=planAssurance(sampleAssurance(base));
  assert.equal(assuranceTasks(assurance,c()).mapped,2);
  for(const mutate of [x=>x.assuranceTasks.pop(),x=>x.assuranceTasks.push(x.assuranceTasks[0]),
    x=>x.assuranceTasks[0].owner="T999",x=>x.assuranceTasks[0].verify=[],x=>x.assuranceTasks[0].verify=["T003"],
    x=>x.assuranceTasks[0].verify=["T999"]]){
    const x=c();mutate(x);assert.throws(()=>assuranceTasks(assurance,x));
  }
});
test("regression receipt rejects missing/stale/partial or mismatched rounds, and blocks unknown or findings",()=>{
  const snapshot={digest};assert.equal(regressionReview(r(),snapshot,1).ready,true);
  for(const overrides of [{reviewer:"planner-pim"},{topics:[]},{round:2},{complete:false},{input_digest:base}]){
    assert.throws(()=>regressionReview(r(overrides),snapshot,1));
  }
  const x=r();x.topics[0].assessment="unknown";
  assert.throws(()=>regressionReview(x,snapshot,1),/unknown/);
  const f={id:"REG-001",severity:"HIGH",route:"tasks",claim:"fixture",evidence:"fixture",remedy:"fixture"};
  x.topics[0].finding=f.id;x.findings=[f];
  assert.equal(regressionReview(x,snapshot,1).ready,false);
  x.findings=[{...f,severity:"MEDIUM",route:"operator"}];
  assert.equal(regressionReview(x,snapshot,1).operator_required,1);
});
