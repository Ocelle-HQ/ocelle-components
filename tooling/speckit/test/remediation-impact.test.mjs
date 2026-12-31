import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, realpathSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { TOPICS, relatedIds, validateImpact, validateImpactReview, digest } from "../bin/remediation-impact.mjs";
import { sampleAssurance } from "./design-assurance-fixture.mjs";
import { REGRESSION_TOPICS } from "../bin/design-assurance.mjs";
const cli=fileURLToPath(new URL("../bin/design-evidence.mjs",import.meta.url));
const feature="specs/001-fixture", finding="PLAN-FRESH-1-001", evidence="Synthetic fixture inspected source and exact controls";
function fixture(enhanced=false){
  const root=realpathSync(mkdtempSync(join(tmpdir(),"ocelle-impact-")));
  const git=(...args)=>execFileSync("git",args,{cwd:root,encoding:"utf8",stdio:["ignore","pipe","pipe"]}).trim();
  const put=(name,body)=>{const p=join(root,feature,name);mkdirSync(dirname(p),{recursive:true});writeFileSync(p,body);};
  const json=(name,data)=>put(name,JSON.stringify(data,null,2)+"\n");
  const commit=(label)=>{git("add","-A");git("commit","-qsm",label);};
  const r=(mode,arg,ok=true)=>{const p=spawnSync(process.execPath,[cli,mode,feature,...(arg?[arg]:[])],{cwd:root,encoding:"utf8"});if(!ok){assert.notEqual(p.status,0,p.stdout);return p.stderr;}assert.equal(p.status,0,p.stderr);return JSON.parse(p.stdout);};
  git("init","-q");git("config","user.name","Fixture");git("config","user.email","fixture@example.invalid");
  writeFileSync(join(root,"source.ts"),"export const fixture=1;\n");
  if(enhanced)writeFileSync(join(root,"package.json"),JSON.stringify({engines:{node:process.versions.node}}));
  put("spec.md","- FR-001: Preserve the entry.\n- SC-001: Entry works.\n");
  put("plan.md","FR-001 uses initial proof.\n");put("contracts/layout.md","FR-001 consumer uses proof.\n");
  commit("baseline");const base=git("rev-parse","HEAD");git("update-ref","refs/remotes/origin/main",base);
  const a=sampleAssurance(base);a.schema="ocelle-design-assurance/v2";a.baselineDependencies={mode:"independent",rationale:"fixture independent",upstream:[]};
  a.requirementChecks=["FR-001","SC-001"].map(id=>({id,behavior:"Preserve",positive:"Compare",negative:"Reject",scope:"Fixture",source:"spec.md"}));
  if(enhanced){
    a.schema="ocelle-design-assurance/v3";
    a.discoveryInventories=[{id:"POP-001",purpose:"fixture source",selectors:[{root:"source.ts",suffixes:[]}],scopeRationale:evidence,method:evidence,limits:evidence,members:[{source:"source.ts",classification:"module",owner:"fixture",consumers:evidence,disposition:"preserve",target:"source.ts",checkpoint:"phase 1",verification:evidence,evidence}]}];
    a.mechanisms=[{id:"MECH-001",kind:"proposed",obligations:["FR-001","SC-001","INV-001","IMP-001"],claim:evidence,source:evidence,scope:evidence,checkpoint:"phase 1",rationale:evidence,positive:{command:"valid check",expected:"accept"},negative:{command:"invalid check",expected:"reject",failureReason:"contract violation"}}];
  }
  json("design-assurance.json",a);json("reviews/plan/remediation-policy.json",{schema:"ocelle-remediation-policy/v"+(enhanced?2:1)});commit("policy and assurance");
  const round=(n,confirmed,omitCoverage=false)=>{
    const p=r("snapshot","plan"),dir="reviews/plan/round-"+n+"/";json(dir+"input.json",p);put(dir+"base.sha",p.head+"\n");commit("open round");
    for(const lens of n===1?["correctness","a11y-security","testability","fresh","architecture"]:["fresh","architecture","testability"]){
      json(dir+"lens-"+lens+".yaml",{schema:"review-findings/v1",complete:true,phase:"plan",round:n,lens,input_digest:p.digest,...(lens==="architecture"?{reviewer:"architect-andy",...(enhanced&&!omitCoverage?{discoveryChecks:[{id:"POP-001",assessment:"checked",evidence}]}:{})}:lens==="testability"?{reviewer:"tester-timmy",...(enhanced&&!omitCoverage?{mechanismChecks:[{id:"MECH-001",assessment:"checked",evidence}]}:{})}:{}),findings:confirmed&&lens==="fresh"?[{id:finding,severity:3,mandatory:true,obligation:"FR-001",title:"Proof too weak",claim:"Plan fails FR-001",evidence:[{artifact:"plan.md",code:"source.ts"}],remedies:["Fix proof"]}]:[]});
    }
    const pin=r("round-input");put(dir+"refute.md","---\ninput_digest: "+pin.input_digest+"\nlens_digest: "+pin.lens_digest+"\n---\n\n| ID | Verdict | Kind | Decision | Reason |\n|---|---|---|---|---|\n"+(confirmed?"| "+finding+" | confirmed | fix | - | Fixture defect |\n":""));commit("refute");
  };
  const draft=(stage)=>{const p=r("remediation-preview",stage);
    return {p,report:{schema:"ocelle-remediation-impact/v"+(enhanced?2:1),stage,round:p.round,pass:p.pass,before_digest:p.before_digest,after:p.after,requiredIds:p.requiredIds,files:p.changes.map(x=>({...x,evidence})),findings:p.findingIds.map(id=>({id,status:"repaired",rootCause:"Fixture counterexample",resolution:"Fixture change",evidence,files:["plan.md"],obligations:p.requiredIds})),obligations:p.requiredIds.map(id=>({id,evidence})),topics:TOPICS.map(id=>({id,evidence})),downstream:p.downstream,...(enhanced?{populationIds:p.populationIds,classSearches:p.findingIds.length?[{id:"CLASS-001",findingIds:p.findingIds,defect:"fixture class",scope:"repository",scopeRationale:evidence,artifacts:["plan.md"],populations:[{id:"POP-001",method:evidence,result:evidence,evidence}],method:evidence,counterexample:evidence,result:evidence,limits:evidence,siblings:[],status:"closed"}]:[]}:{})}};
  };
  const report=(stage,mutate=x=>x)=>{const {p,report}=draft(stage);json(p.report.slice(feature.length+1),mutate(report));commit("fix impact");return p;};
  const closure=(blocked=false)=>{
    const v=r("verify-input"), i=v.impact, rev={schema:"ocelle-remediation-review/v1",reviewer:"verifier-vera",complete:true,stage:"plan",round:i.round,pass:i.pass,impact_digest:i.impact_digest,checks:i.keys.map(id=>({id,status:blocked&&id==="topic:verification-and-negative-controls"?"blocking":"checked",evidence,...(blocked?{remedy:"Reconcile selector"}:{})}))};
    json(i.review.slice(feature.length+1),rev);const sha=digest(readFileSync(join(root,i.review),"utf8"));
    put("reviews/plan/round-"+i.round+"/verify-"+i.pass+".md","---\ninput_digest: "+v.input_digest+"\nrefute_digest: "+v.refute_digest+"\nimpact_digest: "+i.impact_digest+"\nimpact_review_digest: "+sha+"\n---\n\n| ID | Status | Reason |\n|---|---|---|\n| "+finding+" | resolved | Fixture independently verified |\n");commit("verification and impact closure");
  };
  return {root,git,put,json,commit,r,round,draft,report,closure,close:()=>rmSync(root,{recursive:true,force:true})};
}
test("plan repair cannot reach verification without exact report, collateral blocker carries into next pass",()=>{
  const f=fixture();try{
    f.round(1,true);
    assert.match(f.r("verify-input",undefined,false),/impact-before/);
    const pin=f.r("remediation-start","plan");assert.equal(pin.reused,false);assert.equal(f.r("remediation-start","plan").reused,true);
    f.put("plan.md","FR-001 uses corrected proof.\n");
    const p=f.report("plan",x=>({...x,files:x.files.filter(y=>y.path!=="contracts/layout.md")}));
    assert.match(f.r("remediation-candidate","plan",false),/file checks inventory/);
    // Repair the malformed report in the same still-unreviewed pass.
    f.report("plan");
    const v=f.r("remediation-candidate","plan");assert.ok(v.keys.includes("id:FR-001"));assert.ok(v.keys.includes("file:contracts/layout.md"));
    f.closure(true);let s=f.r("plan-status");assert.equal(s.ready,false);assert.equal(s.mandatory_unresolved,1);
    const next=f.r("remediation-start","plan");assert.ok(next.findingIds.includes("impact/topic:verification-and-negative-controls"));
    f.put("contracts/layout.md","FR-001 consumer uses corrected selector and negative control.\n");
    f.report("plan");f.closure();s=f.r("plan-status");assert.equal(s.ready,true);assert.equal(s.fresh_eyes_required,true);
    assert.match(f.r("plan-status","--final",false),/fresh-eyes/);
    f.round(2,false);assert.equal(f.r("plan-status","--final").ready,true);
    // Exact-tree design folding intentionally retires individual pre-fix commits.
    const base=f.git("rev-parse","refs/remotes/origin/main");f.git("reset","--soft",base);f.git("commit","-qsm","fold exact design tree");
    assert.equal(f.r("plan-status","--final").ready,true);
    // A changed historical receipt cannot be silently ignored by a clean later round.
    const path="reviews/plan/round-1/impact-review-2.json", old=JSON.parse(readFileSync(join(f.root,feature,path),"utf8"));old.checks[0].evidence="changed";f.json(path,old);f.commit("tamper old receipt");assert.match(f.r("plan-status","--final",false),/not bound/);
  }finally{f.close();}
});
for(const enhanced of [false,true])test("execution preparation captures linked task/proof IDs and rejects edits to approved plan (enhanced="+enhanced+")",()=>{
  const f=fixture(enhanced);try{
    f.round(1,true);f.r("remediation-start","plan");f.put("plan.md","FR-001 corrected.\n");f.report("plan");f.closure();f.round(2,false);
    f.put("tasks.md","## Phase 1\n- [ ] T001 Setup\n- [ ] T002 Verify\n");f.commit("tasks");
    const b=f.r("remediation-start","execution");assert.ok(b.inheritedIds.includes("FR-001"));
    const contract={schema:"ocelle-execution-contract/v2",architectureReview:"required",implementationTestingReview:"required",initialFacts:["base"],tasks:[
      {id:"T001",phase:1,dependsOn:[],requires:["base"],establishes:["ready"],invalidates:[],covers:["FR-001"],writes:[],moves:[]},
      {id:"T002",phase:1,dependsOn:["T001"],requires:["ready"],establishes:[],invalidates:[],covers:["SC-001"],writes:[],moves:[]}],
      checkpoints:[{after:"T002",requires:["ready"],evidence:"check"}],
      assuranceTasks:[{id:"INV-001",owner:"T001",verify:["T002"]},{id:"IMP-001",owner:"T001",verify:["T002"]}],
      requirementProofs:[{id:"FR-001",owner:"T001",verify:"T002",behavior:"entry",positive:"valid",negative:"invalid",scope:"fixture"},{id:"SC-001",owner:"T002",verify:"T002",behavior:"works",positive:"valid",negative:"invalid",scope:"fixture"}]};
    f.json("execution-contract.json",contract);
    f.put("plan.md","unauthorized changed plan");assert.match(f.r("remediation-preview","execution",false),/approved\/out-of-stage/);
    f.git("checkout","--",feature+"/plan.md");
    const preview=f.r("remediation-preview","execution");assert.ok(["T001","T002","FR-001","SC-001","INV-001","IMP-001"].every(id=>preview.requiredIds.includes(id)));
    f.report("execution");const candidate=f.r("remediation-candidate","execution");assert.ok(candidate.keys.includes("id:IMP-001"));
    const blind=f.r("blind-input");assert.equal(blind.round,1);assert.equal(blind.impact,undefined);
    const topics=["sequencing","compatibility","integration","architecture","verification","repository-drift"].map(id=>({id,assessment:"checked",evidence}));
    const proofChecks=["FR-001","SC-001","INV-001","IMP-001"].map(id=>({id,assessment:"checked",evidence}));
    const br={schema:"ocelle-execution-review/v2",complete:true,round:1,input_digest:blind.input_digest,head:blind.head,topics,findings:[],proofChecks};
    f.json("reviews/execution/blind-1.json",br);f.commit("blind");
    f.put("analysis-report.md","---\nanalyzed_at: 2026-01-01T00:00:00Z\nhead: "+blind.head+"\ninput_digest: "+blind.input_digest+"\ncritical: 0\nhigh: 0\nmedium: 0\nlow: 0\ncoverage: 100\n---\n\n| ID | Category | Severity | Location(s) | Summary | Recommendation |\n|---|---|---|---|---|---|\n");f.commit("analysis");
    const e=f.r("snapshot","execution");
    f.json("reviews/execution/architecture-1.json",{schema:"ocelle-architecture-review/v1",reviewer:"architect-andy",complete:true,stage:"execution",round:1,input_digest:e.digest,head:e.head,topics:["boundaries","compatibility","sequencing","graph-and-inventory","enforcement","integration"].map(id=>({id,assessment:"checked",evidence})),findings:[]});
    f.json("reviews/execution/regression-1.json",{schema:"ocelle-design-regression/v1",reviewer:"reviewer-renata",complete:true,round:1,input_digest:e.digest,head:e.head,topics:REGRESSION_TOPICS.map(id=>({id,assessment:"checked",evidence})),findings:[]});
    const testing={schema:"ocelle-testing-review/v1",reviewer:"tester-timmy",complete:true,round:1,input_digest:e.digest,head:e.head,proofChecks:proofChecks.map(p=>({...p,positive:"valid",negative:"invalid",scope:"fixture"})),findings:[]};
    f.json("reviews/execution/testing-1.json",testing);f.commit("specialists");
    if(enhanced){
      assert.match(f.r("testing-input",undefined,false),/mechanism coverage/);
      testing.mechanismChecks=[{id:"MECH-001",assessment:"checked",evidence}];
      f.json("reviews/execution/testing-1.json",testing);f.commit("correct fixture missing mechanism coverage");
      assert.deepEqual(f.r("testing-input").mechanismIds,["MECH-001"]);
    }
    const c=f.r("remediation-candidate","execution"), rr={schema:"ocelle-remediation-review/v1",reviewer:"verifier-vera",complete:true,stage:"execution",round:1,pass:1,impact_digest:c.impact_digest,checks:c.keys.map(id=>({id,status:id==="id:T002"?"blocking":"checked",evidence,remedy:"Fix proof"}))};
    const check={schema:"ocelle-execution-review/v2",complete:true,round:1,input_digest:e.digest,head:e.head,blind_digest:digest(readFileSync(join(f.root,feature,"reviews/execution/blind-1.json"),"utf8")),topics,findings:[],impact_digest:c.impact_digest};
    f.json("reviews/execution/check-1.json",check);f.commit("missing impact review");assert.match(f.r("execution-status",undefined,false),/impact-review/);
    f.json("reviews/execution/impact-review-1.json",rr);check.impact_review_digest=digest(readFileSync(join(f.root,feature,"reviews/execution/impact-review-1.json"),"utf8"));f.json("reviews/execution/check-1.json",check);f.commit("current impact review");
    const s=f.r("execution-status");assert.equal(s.blocking,1);assert.equal(s.can_defer,false);assert.match(f.r("execution-status","--final",false),/not ready/);
  }finally{f.close();}
});
test("conservative dependency closure preserves removed owners and downstream proof mappings",()=>{
  const old={tasks:[{id:"T001",dependsOn:[],covers:["FR-001"]},{id:"T002",dependsOn:["T001"],covers:["SC-002"]},{id:"T003",dependsOn:["T002"],covers:[]}],requirementProofs:[{id:"FR-001",owner:"T001",verify:"T002"}],assuranceTasks:[{id:"IMP-003",owner:"T003",verify:["T003"]}]};
  const next={tasks:[{id:"T004",dependsOn:[],covers:["FR-001"]}],requirementProofs:[{id:"FR-001",owner:"T004",verify:"T004"}]};
  assert.deepEqual(relatedIds(["FR-001"],[old,next]),["FR-001","IMP-003","SC-002","T001","T002","T003","T004"]);
});
test("source, installed workflows, command and controller wiring match; old policy not retrofitted",()=>{
  const read=p=>readFileSync(new URL("../../../"+p,import.meta.url),"utf8");
  for(const [w,stage] of [["ocelle-plan-squad","plan"],["ocelle-sdd","execution"]]){
    const a=read("tooling/speckit/workflows/"+w+"/workflow.yml");assert.equal(a,read(".specify/workflows/"+w+"/workflow.yml"));
    assert.ok(a.indexOf("remediation-start "+stage)<a.indexOf("remediation-candidate "+stage));
    assert.ok(a.indexOf("remediation-candidate "+stage)<a.indexOf(stage==="plan"?"id: verify\n":"id: execution-blind-input"));
  }
  for(const n of ["fix","verify","lens"]){
    const c="extensions/squad/commands/speckit.squad."+n+".md";assert.equal(read("tooling/speckit/"+c),read(".specify/"+c));
    const s="speckit-squad-"+n+"/SKILL.md";assert.equal(read(".claude/skills/"+s),read(".specify/extensions/squad/.specify-dev/agent-commands/claude/"+s));
  }
  assert.equal(read("tooling/speckit/extensions/squad/scripts/round.sh"),read(".specify/extensions/squad/scripts/round.sh"));
  assert.match(read(".claude/skills/ocelle-run/SKILL.md"),/remediation-candidate execution/);
});

test("v3 round pins exact independent population/mechanism coverage and v2 class closure survives folding",()=>{
  const f=fixture(true);try{
    assert.equal(f.r("assurance","--require-v3").ready,true);
    assert.deepEqual(f.r("discovery-preview").populations,[{id:"POP-001",paths:["source.ts"]}]);
    f.round(1,true);
    const pin=f.r("remediation-start","plan");assert.deepEqual(pin.findingIds,[finding]);
    f.put("plan.md","FR-001 corrected fixture proof.\n");
    f.report("plan",x=>({...x,classSearches:[]}));
    assert.match(f.r("remediation-candidate","plan",false),/defect-class finding coverage/);
    f.report("plan",x=>{x.classSearches[0].siblings=[{location:"source.ts:1",status:"unresolved",evidence,resolution:"must resolve"}];return x;});
    assert.match(f.r("remediation-candidate","plan",false),/closed defect class/);
    f.report("plan",x=>{x.classSearches[0].status="unresolved";return x;});
    const v=f.r("remediation-candidate","plan");assert.ok(v.keys.includes("class:CLASS-001"));
    // A falsely clean independent review of an unresolved class cannot clear the gate.
    f.closure();assert.match(f.r("plan-status",undefined,false),/unresolved defect class must block/);
    // Replace the deliberately malformed fixture verification before advancing.
    f.git("reset","--hard","HEAD^");f.report("plan");f.closure();
    f.round(2,false);assert.equal(f.r("plan-status","--final").ready,true);
    const base=f.git("rev-parse","refs/remotes/origin/main");f.git("reset","--soft",base);f.git("commit","-qsm","fold exact v3 design tree");
    assert.equal(f.r("plan-status","--final").ready,true);
    f.json("reviews/plan/remediation-policy.json",{schema:"ocelle-remediation-policy/v1"});f.commit("attempt downgrade");
    assert.match(f.r("plan-status","--final",false),/downgraded/);
  }finally{f.close();}
});
test("v3 plan cannot refute without independent population and mechanism inventory",()=>{
  const f=fixture(true);try{
    assert.throws(()=>f.round(1,false,true),/discovery coverage/);
  }finally{f.close();}
});

test("v3 final assurance binds actual accepted/rejected controls to raw receipt, exact Git base and tool pin",()=>{
  const f=fixture(true);try{
    const a=JSON.parse(readFileSync(join(f.root,feature,"design-assurance.json"),"utf8"));
    const code="if(process.argv[1]==='valid'){console.log('accepted')}else{console.error('intended invalid case');process.exit(1)}";
    const good=spawnSync(process.execPath,["-e",code,"valid"],{encoding:"utf8"}),bad=spawnSync(process.execPath,["-e",code,"invalid"],{encoding:"utf8"});
    const m=a.mechanisms[0];m.kind="existing";m.probe="RISK-001";
    m.positive={command:"node -e "+JSON.stringify(code)+" valid",expected:"accept",observed:good.stdout.trim(),outcome:"accepted",exit:good.status,locator:"valid trace"};
    m.negative={command:"node -e "+JSON.stringify(code)+" invalid",expected:"reject",failureReason:"intended invalid case",observed:bad.stderr.trim(),observedReason:bad.stderr.trim(),outcome:"rejected",exit:bad.status,locator:"invalid trace"};
    const raw=[m.positive.locator,m.positive.command,m.positive.observed,m.negative.locator,m.negative.command,m.negative.observed].join("\n")+"\n";
    a.assumptions=[{id:"RISK-001",risk:"high",claim:"test accepts good and rejects bad",kind:"isolated-mechanism",claimKind:"positive",source:"fixture",rationale:"paired control",
      probe:{status:"passed",mode:"local",base:a.base,head:a.base,command:"synthetic paired node control",expected:"valid 0 and invalid 1",observed:"paired exit results",exit:0,toolchain:"node",evidence:"raw receipt",isolation:"temporary fixture",subject:"baseline",limits:"fixture only",assertion:"observed exits",versions:{node:process.versions.node},receipt:"contracts/probe-evidence/control.md",receiptDigest:digest(raw)}}];
    assert.equal(good.status,0);assert.equal(bad.status,1);
    f.put("contracts/probe-evidence/control.md",raw);f.json("design-assurance.json",a);f.commit("paired proof");
    assert.equal(f.r("assurance","--final").ready,true);
    // Even a rehashed receipt lacking the actual negative control cannot pass.
    const short=raw.split("invalid trace")[0];a.assumptions[0].probe.receiptDigest=digest(short);f.put("contracts/probe-evidence/control.md",short);f.json("design-assurance.json",a);f.commit("omit negative trace");
    assert.match(f.r("assurance","--final",false),/control not found in retained raw receipt/);
  }finally{f.close();}
});
