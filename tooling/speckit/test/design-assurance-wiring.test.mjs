import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = path => readFileSync(new URL("../../.." + path, import.meta.url), "utf8");
test("both SDD paths prepare assurance before the plan squad and run Renata before Vera",()=>{
  const workflow=read("/tooling/speckit/workflows/ocelle-sdd/workflow.yml");
  assert.equal(workflow,read("/.specify/workflows/ocelle-sdd/workflow.yml"));
  const registry=JSON.parse(read("/.specify/workflows/workflow-registry.json"));
  assert.match(workflow,new RegExp('version: "'+registry.workflows["ocelle-sdd"].version+'"'));
  const order=["id: early-draft","id: plan\n","id: assurance-prepare","id: pending-probes","id: squad\n",
    "id: regression-review","id: regression-scope","id: execution-review","id: design-ready","id: review-tasks"];
  assert.ok(order.every((x,i)=>workflow.indexOf(x)>=0&&(!i||workflow.indexOf(x)>workflow.indexOf(order[i-1]))));
  const run=read("/.claude/skills/ocelle-run/SKILL.md");
  for(const term of ["mode=assurance-prepare","mode=design-regression","early draft","execution-status.sh --final"])
    assert.ok(run.includes(term),term);
  const wrapper=read("/tooling/speckit/bin/architecture-check.sh");
  assert.match(wrapper,/regression-input/);assert.match(wrapper,/assurance-status/);
});
test("canonical and installed command copies route to independent roles",()=>{
  for(const [command,mode] of [["fix","assurance-prepare"],["verify","design-regression"]]){
    const path="/extensions/squad/commands/speckit.squad."+command+".md";
    const canonical=read("/tooling/speckit"+path);
    assert.equal(canonical,read("/.specify"+path));
    const skill="/speckit-squad-"+command+"/SKILL.md";
    const installed=read("/.claude/skills"+skill);
    assert.equal(installed,read("/.specify/extensions/squad/.specify-dev/agent-commands/claude"+skill));
    assert.ok(canonical.includes("mode="+mode));assert.ok(installed.includes("mode="+mode));
  }
});
