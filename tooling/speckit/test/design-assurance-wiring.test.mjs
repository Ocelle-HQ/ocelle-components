import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = path => readFileSync(new URL("../../.." + path, import.meta.url), "utf8");
test("both SDD paths prepare assurance before the plan squad and run Vera blind before analysis and Renata before Vera reconciliation",()=>{
  const workflow=read("/tooling/speckit/workflows/ocelle-sdd/workflow.yml");
  assert.equal(workflow,read("/.specify/workflows/ocelle-sdd/workflow.yml"));
  const registry=JSON.parse(read("/.specify/workflows/workflow-registry.json"));
  assert.match(workflow,new RegExp('version: "'+registry.workflows["ocelle-sdd"].version+'"'));
  const order=["id: early-draft","id: plan\n","id: assurance-prepare","id: pending-probes","id: squad\n",
    "id: execution-blind\n","id: execution-blind-scope","id: analyze\n","id: architecture-execution-review","id: regression-review","id: regression-scope","id: testing-review","id: testing-scope","id: execution-review","id: design-ready","id: review-tasks","id: baseline-status","id: baseline-review","id: baseline-approve","id: baseline-recheck","id: implement"];
  assert.ok(order.every((x,i)=>workflow.indexOf(x)>=0&&(!i||workflow.indexOf(x)>workflow.indexOf(order[i-1]))));
  const run=read("/.claude/skills/ocelle-run/SKILL.md");
  for(const term of ["mode=assurance-prepare","mode=execution-blind","mode=design-regression","mode=testing-execution","baseline-status","early draft","execution-status.sh --final","can_defer: true","fresh_eyes_required"])
    assert.ok(run.includes(term),term);
  const wrapper=read("/tooling/speckit/bin/architecture-check.sh");
  assert.match(wrapper,/regression-input/);assert.match(wrapper,/assurance-status/);
});
test("canonical and installed command copies route to independent roles",()=>{
  for(const [command,mode] of [["fix","assurance-prepare"],["verify","design-regression"],["verify","execution-blind"],["verify","testing-execution"],["verify","baseline-reconciliation"]]){
    const path="/extensions/squad/commands/speckit.squad."+command+".md";
    const canonical=read("/tooling/speckit"+path);
    assert.equal(canonical,read("/.specify"+path));
    const skill="/speckit-squad-"+command+"/SKILL.md";
    const installed=read("/.claude/skills"+skill);
    assert.equal(installed,read("/.specify/extensions/squad/.specify-dev/agent-commands/claude"+skill));
    assert.ok(canonical.includes("mode="+mode));assert.ok(installed.includes("mode="+mode));
  }
});

test("plan squad uses the re-evaluated deterministic convergence condition, not an absent fix gate",()=>{
  const workflow=read("/tooling/speckit/workflows/ocelle-plan-squad/workflow.yml");
  assert.equal(workflow,read("/.specify/workflows/ocelle-plan-squad/workflow.yml"));
  assert.match(workflow,/steps\.round-complete\.output\.data\.fresh_eyes_required == true/);
  assert.match(workflow,/id: round-complete/);
  assert.match(workflow,/status.sh --final/);
  const registry=JSON.parse(read("/.specify/workflows/workflow-registry.json"));
  assert.match(workflow,new RegExp('version: "'+registry.workflows["ocelle-plan-squad"].version+'"'));
});
