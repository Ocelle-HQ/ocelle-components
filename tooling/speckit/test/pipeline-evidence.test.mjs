import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { riskIntegrity, proofInventory, verifyPassedProbe } from "../bin/probe-integrity.mjs";
import { dependencies, reconciliation } from "../bin/baseline-reconciliation.mjs";
import { testingReview } from "../bin/testing-evidence.mjs";
import { planLenses } from "../bin/design-evidence-core.mjs";
const base="a".repeat(40),head="b".repeat(40),digest="d".repeat(64),hash=x=>createHash("sha256").update(x).digest("hex");
const risk=()=>({id:"RISK-001",risk:"high",kind:"repository-integration",claimKind:"positive",probe:{status:"passed",mode:"ci",subject:"changed-tree",head,base,limits:"one representative case",assertion:"expected output observed",receipt:"contracts/probe-evidence/result.md",receiptDigest:hash("proof"),versions:{node:"26.13.0",pnpm:"12.16.1"},run:"https://github.com/x/y/actions/runs/123",ci:{run:{id:123,head_sha:head,status:"completed",conclusion:"success"},requiredJobs:["Unit tests"],jobs:[{name:"Unit tests",head_sha:head,status:"completed",conclusion:"success"}]}}});
test("probe requires exact toolchain, tracked receipt digest, observed scope and successful CI jobs",()=>{
  const a=risk();riskIntegrity(a);
  const ctx={pins:{node:"26.13.0",pnpm:"12.16.1"},readReceipt:()=> "proof",git:(...a)=>{assert.equal(a[0],"diff");return "probe-test.ts";}};
  verifyPassedProbe(a,ctx);
  for(const mutate of [x=>x.probe.mode="local",x=>x.probe.ci.jobs=[],x=>x.probe.ci.jobs[0].conclusion="skipped",x=>x.probe.ci.run.head_sha=base,x=>x.probe.head=base,x=>x.probe.receipt="../outside.md",x=>delete x.probe.limits]){
    const x=risk();mutate(x);assert.throws(()=>riskIntegrity(x));
  }
  assert.throws(()=>verifyPassedProbe(a,{...ctx,readReceipt:()=> "altered"}),/digest/);
  assert.throws(()=>verifyPassedProbe(a,{...ctx,pins:{...ctx.pins,node:"22.0.0"}}),/version/);
  const x=risk();x.claimKind="negative";x.claimScope="Navigation grouping";x.alternatives=[{approach:"tags",result:"tested-rejected",evidence:"tags probe"},{approach:"meta ID",result:"untried",evidence:"indexer source"}];
  assert.throws(()=>riskIntegrity(x),/untried/);x.alternatives[1].result="source-excluded";riskIntegrity(x);
});
test("all requirements mapped and Timmy's exact independently verified proof inventory mandatory",()=>{
  const row={id:"FR-001",behavior:"observed",positive:"valid",negative:"reject",scope:"gate",source:"spec"};
  proofInventory({schema:"ocelle-design-assurance/v2",requirementChecks:[row]},["FR-001"]);
  assert.throws(()=>proofInventory({schema:"ocelle-design-assurance/v2",requirementChecks:[row]},["FR-001","SC-001"]),/inventory/);
  assert.ok(planLenses(2).includes("testability"));
  const c={id:"FR-001",assessment:"checked",positive:"valid",negative:"reject",scope:"gate",evidence:"test code"};
  const r={schema:"ocelle-testing-review/v1",reviewer:"tester-timmy",complete:true,round:1,head,input_digest:digest,proofChecks:[c],findings:[]};
  assert.equal(testingReview(r,{digest},1,["FR-001"]).ready,true);
  assert.throws(()=>testingReview(r,{digest},1,["FR-001","SC-001"]),/inventory/);
  assert.throws(()=>testingReview({...r,input_digest:head},{digest},1,["FR-001"]),/stale/);
  assert.throws(()=>testingReview({...r,proofChecks:[{...c,assessment:"unknown"}]},{digest},1,["FR-001"]),/unknown/);
  const f={id:"TEST-001",severity:"LOW",mandatory:true,obligation:"FR-001",route:"tasks",claim:"negative control vacuous",evidence:"fixture",remedy:"assert intended failure"};
  assert.equal(testingReview({...r,findings:[f]},{digest},1,["FR-001"]).blocking,1);
});
test("provisional baseline cannot enter until actual landing is in candidate and independently reconciled",()=>{
  const cwd=realpathSync(mkdtempSync(join(tmpdir(),"ocelle-baseline-")));
  const git=(...args)=>execFileSync("git",args,{cwd,encoding:"utf8",stdio:["ignore","pipe","pipe"]}).trim();
  const commit=message=>{git("add","-A");git("commit","-qm",message);return git("rev-parse","HEAD");};
  try{
    git("init","-q");git("config","user.name","Fixture");git("config","user.email","fixture@example.invalid");
    mkdirSync(join(cwd,"specs/001-upstream"),{recursive:true});writeFileSync(join(cwd,"specs/001-upstream/plan.md"),"interface");
    const pin=commit("design");
    const d=dependencies({baselineDependencies:{mode:"dependent",rationale:"upstream contract",upstream:[{id:"UP-001",issue:151,designSha:pin,approval:"approved design",landingRef:"refs/remotes/origin/main",contracts:[{id:"C-001",designPath:"specs/001-upstream/plan.md",blob:git("rev-parse",pin+":specs/001-upstream/plan.md"),expectation:"compatible",verification:"inspect interface"}]}]}},git);
    const independent=dependencies({baselineDependencies:{mode:"independent",rationale:"no prerequisite",upstream:[]}},git);
    assert.equal(reconciliation(independent,null,null,{}).ready,true);
    const ctx={git,snapshot:{digest},receiptDigest:hash("receipt")};
    assert.throws(()=>reconciliation(d,null,null,ctx),/missing/);
    writeFileSync(join(cwd,"interface.ts"),"export const fixture=1;");const landed=commit("landed upstream");git("update-ref","refs/remotes/origin/main",landed);
    const r={schema:"ocelle-baseline-reconciliation/v1",reviewer:"verifier-vera",complete:true,input_digest:digest,upstream:[{id:"UP-001",designSha:pin,landedSha:landed,targetTip:landed,landingEvidence:"fixture merged PR",contracts:[{id:"C-001",result:"match",evidence:"compared interface",landed:[{path:"interface.ts",blob:git("rev-parse",landed+":interface.ts")}]}]}]};
    const approval={schema:"ocelle-baseline-approval/v1",accepted_by:"human:operator",input_digest:digest,receipt_digest:hash("receipt"),rationale:"verified landing"};
    assert.throws(()=>reconciliation(d,r,null,ctx),/approval/);
    assert.throws(()=>reconciliation(d,r,{...approval,receipt_digest:hash("stale")},ctx),/approval/);
    assert.equal(reconciliation(d,r,approval,ctx).ready,true);
    git("checkout","--detach",pin);assert.throws(()=>reconciliation(d,r,approval,ctx));
    git("checkout","--detach",landed);
    writeFileSync(join(cwd,"interface.ts"),"export const fixture=2;");const drift=commit("drift");
    assert.throws(()=>reconciliation(d,r,approval,ctx),/artifact mismatch/);
    git("update-ref","refs/remotes/origin/main",drift);assert.throws(()=>reconciliation(d,r,approval,ctx),/target ref mismatch/);
  }finally{rmSync(cwd,{recursive:true,force:true});}
});
