import test from "node:test";
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {discoveryInventories,discoveryTasks,mechanismInventory,mechanismReceipts,independentCoverage,selectPaths} from "../bin/discovery-proof.mjs";
const paths=["src/tests/a.ts","src/tests/nested/b.ts","src/tests/readme.md","src/testsomething.ts","src/staying.ts"];
const e="fixture concrete evidence";
const row=(source,target=source,disposition="preserve")=>({source,target,disposition,classification:"fixture",owner:"owner",consumers:e,evidence:e,verification:e,checkpoint:"wave"});
const population={id:"POP-001",purpose:e,scopeRationale:e,method:e,limits:e,selectors:[{root:"src/tests",suffixes:[".ts"]}],members:[row(paths[0],"new/a.ts","move"),row(paths[1],"new/b.ts","move")]};
const inventory=()=>({discoveryInventories:[structuredClone(population)]});
test("complete full-path populations reject dropped files, collisions, unrelated prefix and uncovered baseline moves",()=>{
  assert.deepEqual(selectPaths(population.selectors,paths),paths.slice(0,2));
  assert.equal(discoveryInventories(inventory(),paths).members,2);
  for(const mutate of [x=>x.members.pop(),x=>x.members.push(row(paths[3])),x=>x.members[1].target="new/a.ts",x=>x.members[1].target=paths[4],x=>x.selectors[0].root="../src"]){
    const a=inventory();mutate(a.discoveryInventories[0]);assert.throws(()=>discoveryInventories(a,paths));
  }
  const a=inventory(), moves=population.members.map(r=>({from:r.source,to:r.target}));
  const c={tasks:[{id:"T001",moves,writes:moves.flatMap(m=>[m.from,m.to])}]};
  discoveryTasks(a,c,paths);assert.throws(()=>discoveryTasks(a,{tasks:[{moves:moves.slice(1),writes:c.tasks[0].writes}]},paths),/missing\/duplicate planned move/);
  c.tasks[0].moves.push({from:paths[4],to:"new/staying.ts"});assert.throws(()=>discoveryTasks(a,c,paths),/not in approved inventory/);
});
const obligations=["FR-001","SC-001","INV-001","IMP-001"];
const mechanism={id:"MECH-001",kind:"existing",obligations,claim:e,source:e,scope:e,checkpoint:"wave",rationale:e,probe:"RISK-001",
  positive:{command:"valid-case",expected:"accepted"},negative:{command:"broken-case",expected:"rejected",failureReason:"intended rejection"}};
const pending=()=>({mechanisms:[structuredClone(mechanism)],assumptions:[{id:"RISK-001",risk:"high",probe:{status:"pending"}}]});
test("real paired control observations distinguish a legitimate rejection, reject pending/false/vacuous proof and bind raw receipt",()=>{
  const a=pending();assert.deepEqual(mechanismInventory(a,obligations).pending,["MECH-001"]);
  const m=a.mechanisms[0];
  const pos=spawnSync(process.execPath,["-e","console.log('valid accepted')"],{encoding:"utf8"});
  const neg=spawnSync(process.execPath,["-e","console.error('intended rejection');process.exit(1)"],{encoding:"utf8"});
  Object.assign(m.positive,{outcome:"accepted",exit:pos.status,observed:pos.stdout.trim(),locator:"positive trace"});
  Object.assign(m.negative,{outcome:"rejected",exit:neg.status,observed:neg.stderr.trim(),observedReason:neg.stderr.trim(),locator:"negative trace"});
  assert.throws(()=>mechanismInventory(a,obligations),/pending probe/);
  a.assumptions[0].probe={status:"passed",receipt:"contracts/probe-evidence/control.md"};
  assert.deepEqual(mechanismInventory(a,obligations).pending,[]);
  const raw=[m.positive.locator,m.positive.command,m.positive.observed,m.negative.locator,m.negative.command,m.negative.observed].join("\n");
  mechanismReceipts(a,()=>raw);assert.throws(()=>mechanismReceipts(a,()=>m.positive.observed),/raw receipt/);
  for(const mutate of [x=>x.negative.outcome="accepted",x=>x.negative.observedReason="",x=>x.negative.locator=x.positive.locator,x=>x.obligations.pop(),x=>x.kind="proposed",x=>x.positive.exit=1]){
    const b=structuredClone(a);mutate(b.mechanisms[0]);assert.throws(()=>mechanismInventory(b,obligations));
  }
});
test("unknown independent coverage is mandatory, exact and never inferred from green verdict",()=>{
  const ids=["POP-001","POP-002"],rows=ids.map(id=>({id,assessment:"checked",evidence:e}));
  independentCoverage(rows,ids,[],"Andy");
  assert.throws(()=>independentCoverage(rows.slice(1),ids,[],"Andy"),/inventory mismatch/);
  rows[0].assessment="unknown";rows[0].finding="PLAN-ARCHITECTURE-1-001";
  assert.throws(()=>independentCoverage(rows,ids,[],"Andy"),/mandatory finding/);
  independentCoverage(rows,ids,[{id:rows[0].finding,mandatory:true}],"Andy");
});
