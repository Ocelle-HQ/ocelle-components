import test from "node:test";
import assert from "node:assert/strict";
import { analysis, specCheck, planRound, executionContract, executionReview } from "../bin/design-evidence-core.mjs";

const digest = "a".repeat(64);
const other = "b".repeat(64);
const head = "c".repeat(40);
const spec = "- **FR-001**: Preserve the public format.\n- **SC-001**: The old entry works.\n";
const tasks = "## Phase 1: Setup\n- [ ] T001 Prepare compatibility layer\n## Phase 2: Work\n- [ ] T002 Relocate module\n";
const contract = () => ({
  schema: "ocelle-execution-contract/v1",
  initialFacts: ["old-entry"],
  tasks: [
    {id:"T001",phase:1,dependsOn:[],requires:["old-entry"],establishes:["adapter"],invalidates:[],covers:["FR-001"],writes:["src/adapter.js"]},
    {id:"T002",phase:2,dependsOn:["T001"],requires:["adapter"],establishes:["new-location"],invalidates:[],covers:["SC-001"],writes:["src/module.js"]}
  ],
  checkpoints: [
    {after:"T001",requires:["adapter"],evidence:"Build the compatibility layer."},
    {after:"T002",requires:["old-entry","new-location"],evidence:"Exercise the public entry."}
  ]
});
const snapshot = {digest,head};
const analysisText = (fields="", rows="") => "---\nanalyzed_at: 2026-01-01T00:00:00Z\nhead: "+head+"\ninput_digest: "+digest+"\ncritical: 0\nhigh: 0\nmedium: 0\nlow: 0\ncoverage: 100\n"+fields+"---\n\n| ID | Category | Severity | Location(s) | Summary | Recommendation |\n|----|----|----|----|----|----|\n"+rows+"\n";
const specText = (verdict="clean",rows="") => "---\ncheck: 1\nverdict: "+verdict+"\ninput_digest: "+digest+"\n---\n\n| ID | Severity | Where | Finding | Fix |\n|----|----|----|----|----|\n"+rows+"\n";
const lenses = ["correctness","a11y-security","testability","fresh","architecture"];
const lens = (name, findings=[]) => ({schema:"review-findings/v1",complete:true,phase:"plan",round:1,lens:name,input_digest:digest,findings,...(name==="architecture"?{reviewer:"architect-andy"}:name==="testability"?{reviewer:"tester-timmy"}:{})});
const finding = {id:"PLAN-CORRECTNESS-1-001",severity:3,mandatory:false,title:"A compatibility gap",evidence:[{artifact:"plan.md",code:"src/module.js"}],claim:"Missing precondition.",remedies:["Add the precondition."]};
const table = (rows="") => "| ID | Verdict | Kind | Decision | Reason |\n|----|----|----|----|----|\n"+rows+"\n";
const verify = (rows="", d=digest) => "---\ninput_digest: "+d+"\n---\n\n| ID | Status | Reason |\n|----|----|----|\n"+rows+"\n";
const round = (overrides={}) => ({round:1,input:snapshot,expected:lenses,lenses:Object.fromEntries(lenses.map(n=>[n,lens(n)])),refute:table(),verify:null,verifyNumber:0,accept:null,current:snapshot,...overrides});
const review = (overrides={}) => ({schema:"ocelle-execution-review/v1",complete:true,input_digest:digest,head,topics:["sequencing","compatibility","integration","architecture","verification","repository-drift"].map(id=>({id,assessment:"checked",evidence:"Reviewed pinned design and source."})),findings:[],...overrides});

test("analysis: complete empty report passes, missing or malformed cannot become zero",()=>{
  assert.equal(analysis(analysisText(),snapshot).critical,0);
  assert.throws(()=>analysis("",snapshot),/frontmatter/);
  assert.throws(()=>analysis(analysisText().replace("critical: 0\n",""),snapshot),/critical/);
  assert.throws(()=>analysis(analysisText("critical: 0\n"),snapshot),/duplicate/);
  assert.throws(()=>analysis(analysisText().replace("| ID | Category","| X | Category"),snapshot),/table/);
  assert.throws(()=>analysis(analysisText().replace("coverage: 100","coverage: 101"),snapshot),/coverage/);
});
test("analysis: count and freshness must match actual rows and inputs",()=>{
  const text=analysisText("", "| A1 | Consistency | HIGH | plan | Contradiction | Fix |");
  assert.throws(()=>analysis(text,snapshot),/count/);
  assert.equal(analysis(text.replace("high: 0","high: 1"),snapshot).high,1);
  assert.throws(()=>analysis(analysisText(),{...snapshot,digest:other}),/stale/);
  assert.throws(()=>analysis(analysisText("", "| A1 | Consistency | HIGH | plan | Contradiction |"),snapshot),/row/);
});
test("spec: missing, inconsistent, stale and malformed verdicts fail closed",()=>{
  assert.equal(specCheck(specText(),1,snapshot).verdict,"clean");
  assert.throws(()=>specCheck("",1,snapshot),/frontmatter/);
  assert.throws(()=>specCheck(specText("clean","| SPEC-1-01 | blocking | spec | Gap | Fix |"),1,snapshot),/verdict/);
  assert.throws(()=>specCheck(specText(),2,snapshot),/check/);
  assert.throws(()=>specCheck(specText(),1,{...snapshot,digest:other}),/stale/);
});
test("squad: all required completed lenses and dispositions are mandatory",()=>{
  assert.equal(planRound(round()).ready,true);
  const a=round();delete a.lenses.fresh;
  assert.throws(()=>planRound(a),/lens inventory/);
  const b=round();b.lenses.fresh.complete=false;
  assert.throws(()=>planRound(b),/incomplete/);
  const d=round();delete d.lenses.architecture;assert.throws(()=>planRound(d),/lens inventory/);
  const e=round();e.lenses.architecture.reviewer="lens-lotte";assert.throws(()=>planRound(e),/architecture lens reviewer/);
  const c=round();c.lenses.correctness.findings=[finding];
  assert.throws(()=>planRound(c),/disposition/);
  c.refute=table("| PLAN-CORRECTNESS-1-001 | confirmed | fix | - | Proven |");
  assert.equal(planRound(c).unresolved,1);
  assert.equal(planRound(c).ready,false);
});
test("squad: missing or stale verification never counts as resolved",()=>{
  const a=round();a.lenses.correctness.findings=[finding];
  a.refute=table("| PLAN-CORRECTNESS-1-001 | confirmed | fix | - | Proven |");
  a.verifyNumber=1;a.verify=verify();
  assert.throws(()=>planRound(a),/verification/);
  a.verify=verify("| PLAN-CORRECTNESS-1-001 | resolved | Proof |");
  assert.equal(planRound(a).ready,true);
  a.current={...snapshot,digest:other};
  assert.equal(planRound(a).ready,false);
  assert.equal(planRound(a).unresolved,1);
});
test("squad: explicit operator acceptance cannot hide incomplete or stale evidence",()=>{
  const a=round();a.lenses.correctness.findings=[finding];
  a.refute=table("| PLAN-CORRECTNESS-1-001 | confirmed | fix | - | Proven |");
  a.verifyNumber=1;a.verify=verify("| PLAN-CORRECTNESS-1-001 | unresolved | Still open |");
  a.accept={round:1,accepted_verify:1,accepted_by:"human:operator",input_digest:digest};
  assert.equal(planRound(a).ready,true);
  a.current={...snapshot,digest:other};
  assert.equal(planRound(a).ready,false);
});
test("execution contract: valid ordered work passes",()=>{
  assert.equal(executionContract(contract(),spec,tasks).tasks,2);
});
test("execution contract: later producer and later dependency are rejected",()=>{
  const a=contract();a.tasks[0].requires=["new-location"];
  assert.throws(()=>executionContract(a,spec,tasks),/precondition/);
  const b=contract();b.tasks[0].dependsOn=["T002"];
  assert.throws(()=>executionContract(b,spec,tasks),/earlier/);
});
test("execution contract: missing explicit producer, invalidated fact and unowned requirements fail",()=>{
  const a=contract();a.tasks[1].dependsOn=[];
  assert.throws(()=>executionContract(a,spec,tasks),/prerequisite/);
  const b=contract();b.tasks[0].invalidates=["old-entry"];
  assert.throws(()=>executionContract(b,spec,tasks),/checkpoint/);
  const c=contract();c.tasks[1].covers=[];
  assert.throws(()=>executionContract(c,spec,tasks),/coverage/);
});
test("execution contract: unknown task, wrong phase, duplicate and unsafe write path fail",()=>{
  const a=contract();a.tasks[1].id="T999";
  assert.throws(()=>executionContract(a,spec,tasks),/inventory/);
  const b=contract();b.tasks[1].phase=1;
  assert.throws(()=>executionContract(b,spec,tasks),/phase/);
  const c=contract();c.tasks[1].dependsOn=["T001","T001"];
  assert.throws(()=>executionContract(c,spec,tasks),/duplicate/);
  const d=contract();d.tasks[1].writes=["../escape"];
  assert.throws(()=>executionContract(d,spec,tasks),/write path/);
});
test("execution contract: parallel overlapping paths and absent phase checkpoint fail",()=>{
  const t="## Phase 1: Work\n- [ ] T001 [P] Prepare\n- [ ] T002 [P] Relocate\n";
  const a=contract();a.tasks[1].phase=1;a.tasks[1].dependsOn=[];a.tasks[1].requires=["old-entry"];a.tasks[1].writes=["src/adapter.js"];a.checkpoints=[a.checkpoints[1]];
  assert.throws(()=>executionContract(a,spec,t),/parallel/);
  const b=contract();b.checkpoints.pop();
  assert.throws(()=>executionContract(b,spec,tasks),/checkpoint/);
});
test("execution review: exact topics, freshness, incomplete and unsupported checks",()=>{
  assert.equal(executionReview(review(),snapshot).blocking,0);
  assert.throws(()=>executionReview(review({complete:false}),snapshot),/incomplete/);
  assert.throws(()=>executionReview(review({topics:[]}),snapshot),/topic/);
  assert.throws(()=>executionReview(review(),{...snapshot,digest:other}),/stale/);
  const a=review();a.topics[0].assessment="unknown";
  assert.throws(()=>executionReview(a,snapshot),/unknown/);
});
test("execution review: findings route real design decisions to operator",()=>{
  const f={id:"EXEC-001",severity:"HIGH",route:"tasks",claim:"Bad order",evidence:"T002 precedes its dependency",remedy:"Correct prerequisites"};
  assert.equal(executionReview(review({findings:[f]}),snapshot).blocking,1);
  assert.equal(executionReview(review({findings:[{...f,route:"operator"}]}),snapshot).operator_required,1);
  assert.throws(()=>executionReview(review({findings:[f,f]}),snapshot),/duplicate/);
});

test("mandatory plan findings cannot be accepted, including mandatory duplicate",()=>{
  const a=round();
  a.lenses.correctness.findings=[finding];
  const duplicate={...finding,id:"PLAN-TESTABILITY-1-001",mandatory:true,obligation:"FR-001"};
  a.lenses.testability.findings=[duplicate];
  a.refute=table("| PLAN-CORRECTNESS-1-001 | confirmed | fix | - | Proven |\n| PLAN-TESTABILITY-1-001 | duplicate | - | - | Duplicate of PLAN-CORRECTNESS-1-001 |");
  a.verifyNumber=1;a.verify=verify("| PLAN-CORRECTNESS-1-001 | unresolved | Still open |");
  a.accept={round:1,accepted_verify:1,accepted_by:"human:operator",input_digest:digest};
  assert.equal(planRound(a).mandatory_unresolved,1);
  assert.equal(planRound(a).ready,false);
});
