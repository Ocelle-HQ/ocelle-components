import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(new URL("../../.." + path, import.meta.url), "utf8");
const profile = read("/.claude/agents/reviewer-renata.md");
const command = read("/tooling/speckit/extensions/story/commands/speckit.story.review.md");
const installed = read("/.specify/extensions/story/commands/speckit.story.review.md");
const skill = read("/.claude/skills/speckit-story-review/SKILL.md");
const generated = read("/.specify/extensions/story/.specify-dev/agent-commands/claude/speckit-story-review/SKILL.md");
const landing = read("/.claude/skills/ocelle-land/SKILL.md");

test("Renata has a shared checklist and distinct phase and landing procedures", () => {
  for (const section of ["**Phase:**", "**Landing:**", "## Review checklist — both modes",
    "**Architecture and data completeness.**", "**Mutation review.**", "**Gate and evidence integrity.**",
    "## Approval and scope"]) assert.ok(profile.includes(section), section);
  assert.match(profile, /no valid in-contract input distinguishes/);
  assert.match(profile, /never implement fixes/);
});

test("source, installed and generated phase commands all consume the shared reviewer profile", () => {
  assert.equal(installed, command);
  assert.equal(generated, skill);
  for (const content of [command, skill]) {
    const andy = content.indexOf("Do not write Renata's verdict.");
    const renata = content.indexOf("Read `.claude/agents/reviewer-renata.md`");
    const steps = content.indexOf("## Steps");
    assert.ok(andy >= 0 && andy < renata && renata < steps);
  }
  assert.equal(command.split("# Review One Phase")[1], skill.split("# Review One Phase")[1]);
});

test("landing requires a full review, a post-integration delta confirmation and current required checks", () => {
  const full = landing.indexOf("review=full");
  const delta = landing.indexOf("Final Renata confirmation");
  const summary = landing.indexOf("Post a remediation summary");
  assert.ok(full >= 0 && full < delta && delta < summary);
  assert.match(landing, /Missing, skipped, cancelled or stale required evidence blocks/);
  assert.match(landing.slice(delta, summary), /previous_round/);
  assert.match(landing.slice(delta, summary), /If material content or the base\s+changes, refresh the delta review/);
  assert.match(landing.slice(delta, summary), /Verify final candidate CI/);
});
