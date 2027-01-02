// Read-only implementation evidence gate for missions using the execution contract.
import { createHash } from "node:crypto";
import { validateCIReceipt, validateLineageReview, validateCandidateInputs } from "./story-ci-evidence.mjs";
import { execFileSync } from "node:child_process";
import { existsSync, lstatSync, readFileSync, readdirSync, realpathSync } from "node:fs";
import { relative, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";

import { architectureRequired, architectureReview } from "./architecture-evidence.mjs";
import { phaseTestingRequired, phaseTestingIds, phaseTestingReview, priorPhaseTesting } from "./phase-testing-evidence.mjs";

const sha = value => typeof value === "string" && /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/.test(value);
const requireThat = (ok, message) => { if (!ok) throw new Error(message); };

export function parsePhases(tasks) {
  const phases = [], taskIds = new Set();
  let active;
  for (const line of tasks.split(/\r?\n/)) {
    const section = /^## Phase ([1-9]\d*):\s*(.+)$/.exec(line);
    if (section) {
      const phase = Number(section[1]);
      requireThat(Number.isSafeInteger(phase) && phase === phases.length + 1, "invalid or nonsequential phase numbering");
      active = { phase, title: section[2], story: (section[2].match(/User Story (\d+)/) || [])[1] ?? "", open: 0, total: 0, ids: [] };
      if (active.story) active.story = "US" + active.story;
      phases.push(active);
    } else if (/^## /.test(line)) {
      active = undefined;
    } else if (active) {
      const task = /^\s*- \[([ xX])\] (T\d+[A-Za-z0-9-]*)\b/.exec(line);
      if (task) {
        requireThat(!taskIds.has(task[2]), "duplicate task " + task[2]);
        taskIds.add(task[2]);
        active.ids.push(task[2]);
        active.total++;
        if (task[1] === " ") active.open++;
      }
    }
  }
  requireThat(phases.length > 0 && phases.every(p => p.total > 0), "no phases or empty phase; reconcile tasks before review");
  return phases;
}

export function header(text) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(text);
  requireThat(match, "missing review frontmatter");
  const fields = Object.create(null);
  for (const line of match[1].split(/\r?\n/)) {
    const entry = /^([a-z_]+):\s*(.*?)\s*$/.exec(line);
    requireThat(entry && !(entry[1] in fields), "invalid or duplicate review field");
    fields[entry[1]] = entry[2].replace(/^"(.*)"$/, "$1");
  }
  return fields;
}

export function inspectPhase(p, evidence, sameContent, plantsRequired) {
  const problems = [];
  const check = (ok, message) => { if (!ok) problems.push(message); };
  const identical = (a, b) => sha(a) && sha(b) && sameContent(a, b);
  const { base, boundary, tdd, review, round, plants, exempt, accepted } = evidence;
  check(p.open === 0, "unfinished tasks");
  check(sha(base) && sha(boundary), "phase base or boundary missing");
  check(round > 0 && review !== null && evidence.reviewSections, "independent review missing or incomplete");
  check(review?.phase === String(p.phase) && review?.round === String(round), "review phase or round mismatch");
  check(review?.reviewer === "reviewer-renata", "independent reviewer identity absent");
  check(identical(review?.base, base), "review base does not match recorded phase base");
  check(identical(review?.head, boundary), "review does not cover the phase boundary");
  // The focused Node runner emits a number; the legacy Bash runner emits a canonical string.
  check(tdd?.phase === p.phase || tdd?.phase === String(p.phase), "TDD check missing or phase mismatch");
  check(identical(tdd?.head, boundary), "TDD evidence is stale or missing");
  check(tdd?.status === "pass" || (tdd?.status === "exempt" && exempt), "TDD did not pass or has no exemption record");
  if (tdd?.status === "pass") {
    check(identical(tdd.base, base), "TDD base does not match phase base");
    check(tdd.head_exit === 0 && (tdd.final_tests_on_base_exit === 1 ||
      (tdd.final_tests_on_base_exit === 3 && tdd.final_tests_on_scaffold_exit === 1)) &&
      (tdd.final_tests_on_scaffold_exit == null || tdd.final_tests_on_scaffold_exit === 1) &&
      Array.isArray(tdd.red_commits) && tdd.red_commits.length > 0 &&
      tdd.red_commits.every(r => sha(r.sha) && r.exit_code === 1) &&
      Array.isArray(tdd.problems) && tdd.problems.length === 0,
    "TDD pass lacks independent red/green results");
  }
  if (tdd?.post_red_lineage || evidence.lineageRequired) {
    check(evidence.lineage?.ready && review?.tdd_lineage_digest === evidence.lineage?.digest,
      "post-red lineage independent review missing, stale or not bound to phase verdict");
  }
  if (tdd?.ci || evidence.ciRequired) {
    check(evidence.ci?.ready && review?.tdd_ci_digest === evidence.ci?.digest,
      "CI TDD evidence missing, stale or not bound to phase verdict");
  }
  check(review?.tdd_check === tdd?.status, "review and TDD verdict disagree");
  check(review?.contract_check === "pass", "contract fidelity review missing or failed");
  if (evidence.architectureRequired) {
    check(evidence.architecture?.ready && review?.architecture_digest === evidence.architecture?.digest,
      "architecture review missing, stale, blocking or not bound to phase verdict");
  }
  if (evidence.testingRequired) {
    check(evidence.testing?.ready && review?.phase_testing_digest === evidence.testing?.digest,
      "phase testing review missing, stale, blocking or not bound to phase verdict");
  }
  check(review?.mutation_check === "pass" || review?.mutation_check === "not_applicable", "mutation review missing or failed");
  check(review?.checks_check === "pass", "required check review missing or failed");
  if (plantsRequired) {
    check(review?.plants_check === "pass", "plants review missing or failed");
    check(plants?.exit === "0" && identical(plants?.base, base), "plants result missing, failed or on another base");
    if (plants?.source === "ci") {
      check(identical(plants.candidate, boundary) &&
        /^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/actions\/runs\/\d+$/.test(plants.run ?? ""),
      "CI plants receipt lacks a bound successful run");
    } else {
      check(plants?.source === "local" && identical(plants?.candidate, boundary), "local plants receipt lacks a bound candidate");
    }
  }
  const approved = review?.verdict === "approved" && !evidence.blocking;
  const acceptedCurrent = review?.verdict === "changes_requested" && accepted?.phase === String(p.phase) &&
    accepted?.accepted_round === String(round) && /^human:[A-Za-z0-9._-]{1,64}$/.test(accepted?.accepted_by ?? "") &&
    identical(accepted?.head, boundary);
  check(approved || acceptedCurrent, "no current approval or operator acceptance");
  return { ...p, latest_round: round, verdict: problems.length ? "changes_requested" : approved ? "approved" : "accepted", problems };
}

const MAX = 64 * 1024 * 1024;
function run(mode, rawFeature, argument) {
  const root = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
  const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: MAX, stdio: ["ignore", "pipe", "pipe"] });
  const feature = relative(root, resolve(root, rawFeature ?? "")).split(sep).join("/");
  requireThat(/^(specs|ops)\/[0-9]+-[a-z0-9-]+$/.test(feature), "invalid feature path");
  requireThat(git("status", "--porcelain", "--untracked-files=normal").trim() === "", "phase evidence requires a clean committed tree");
  const head = git("rev-parse", "HEAD").trim();
  const read = path => {
    const full = resolve(root, path);
    if (!existsSync(full)) return null;
    requireThat(realpathSync(full) === full && lstatSync(full).isFile() && lstatSync(full).size <= MAX, "invalid evidence file " + path);
    return readFileSync(full, "utf8");
  };
  const phaseDir = phase => feature + "/reviews/phase-" + phase;
  const record = (phase, name) => read(phaseDir(phase) + "/" + name);
  const phases = parsePhases(read(feature + "/tasks.md") ?? "");
  const bases = phases.map(p => record(p.phase, "base.sha")?.trim() ?? null);
  const contract = JSON.parse(read(feature + "/execution-contract.json") ?? "null");
  const expectedTasks = phases.flatMap(p => p.ids.map(id => ({ id, phase: p.phase })));
  // The design stage emits v2, while older approved missions retain v1. Both share the ordered phase inventory.
  requireThat(["ocelle-execution-contract/v1", "ocelle-execution-contract/v2"].includes(contract?.schema),
    "unsupported execution contract schema; expected ocelle-execution-contract/v1 or /v2");
  requireThat(Array.isArray(contract.tasks) &&
    JSON.stringify(contract.tasks.map(t => ({id:t?.id,phase:t?.phase}))) === JSON.stringify(expectedTasks),
    "task inventory disagrees with the approved execution contract");
  const needsArchitecture=architectureRequired(contract);
  const needsTesting=phaseTestingRequired(contract);
  if (bases[0]) {
    requireThat(sha(bases[0]), "invalid first phase base");
    const normalize = text => text.replace(/^(\s*- \[)[ xX](\] T\d+)/gm, "$1 $2");
    const pinned = ["spec.md", "plan.md", "execution-contract.json", "tasks.md"];
    if (Array.isArray(contract.assuranceTasks)) {
      pinned.push("design-assurance.json");
      requireThat(git("diff", "--name-only", bases[0], "HEAD", "--", feature + "/contracts/probe-evidence/").trim() === "",
        "approved design drift: probe evidence; reopen the design gate");
    }
    if (needsTesting) requireThat(git("diff", "--name-only", bases[0], "HEAD", "--", feature + "/contracts/").trim() === "",
      "approved design drift: contracts; reopen the design gate");
    for (const name of pinned) {
      const current = read(feature + "/" + name);
      const original = git("show", bases[0] + ":" + feature + "/" + name);
      requireThat(current !== null && (name === "tasks.md" ? normalize(current) === normalize(original) : current === original),
        "approved design drift: " + name + "; reopen the design gate, do not edit the historical base");
    }
  }
  const sameContent = (a, b) => {
    if (!sha(a) || !sha(b)) return false;
    try {
      git("cat-file", "-e", a + "^{commit}");
      git("cat-file", "-e", b + "^{commit}");
      return git("diff", "--name-only", "--no-renames", a, b, "--", ".", ":(exclude)" + feature + "/reviews/**",
        ":(exclude)knowledge/speckit-flows/runs/" + feature.split("/").at(-1) + ".md").trim() === "";
    } catch { return false; }
  };
  const config = read(".specify/extensions/story/story-config.yml") ?? read("tooling/speckit/extensions/story/story-config.yml") ?? "";
  const plantsRequired = Boolean((config.match(/^plants_command:\s*(.*?)\s*$/m)?.[1] ?? "").replace(/^"(.*)"$/, "$1"));
  const results = phases.map((p, index) => {
    const dir = resolve(root, phaseDir(p.phase));
    if (existsSync(dir)) requireThat(realpathSync(dir) === dir && lstatSync(dir).isDirectory(), "invalid phase review directory");
    const numbers = existsSync(dir) ? readdirSync(dir).map(n => /^round-([1-9]\d*)\.md$/.exec(n)).filter(Boolean).map(m => Number(m[1])).sort((a,b) => a-b) : [];
    requireThat(numbers.every((n,i) => n === i + 1), "review rounds are not sequential for phase " + p.phase);
    const round = numbers.at(-1) ?? 0;
    const reviewText = round ? record(p.phase, "round-" + round + ".md") : null;
    let review = null, accepted = null, tdd = null;
    try { if (reviewText) review = header(reviewText); } catch { /* malformed is not approval */ }
    try { const text = record(p.phase, "operator-accepted.md"); if (text) accepted = header(text); } catch { /* invalid acceptance */ }
    try { tdd = JSON.parse(record(p.phase, "tdd-check.json") ?? "null"); } catch { /* invalid TDD */ }
    const plantsText = record(p.phase, "plants.md") ?? "";
    const plants = Object.create(null);
    const metadata = plantsText.split(/^```/m)[0];
    for (const match of metadata.matchAll(/^- (base|exit|source|candidate|run):\s*(\S+)\s*$/gm)) {
      requireThat(!(match[1] in plants), "duplicate plants metadata for phase " + p.phase);
      plants[match[1]] = match[2];
    }
    const reviewSections = ["Findings","Test quality","Checks run","Earlier findings","Contract fidelity"].every(name => reviewText?.includes("\n## " + name + "\n"));
    const findings = reviewText?.split(/^## Findings\s*$/m)[1]?.split(/^## /m)[0] ?? "";
    const blocking = /^\|\s*R\d+-\d+\s*\|\s*blocking\s*\|/im.test(findings);
    const boundary = bases.slice(index + 1).find(Boolean) ?? head;
    let architecture=null;
    if(needsArchitecture && round) {
      try { architecture=architectureReview(record(p.phase,"architecture-"+round+".json"),
        {stage:"phase",round,phase:p.phase,base:bases[index],head:boundary},sameContent); }
      catch { /* missing/invalid/stale specialist evidence cannot pass */ }
    }
    let testing=null;
    if(needsTesting && round) {
      try {
        const previous=priorPhaseTesting(name=>record(p.phase,name),p.phase,round);
        testing=phaseTestingReview(record(p.phase,"phase-testing-"+round+".json"),
          {phase:p.phase,round,base:bases[index],head:boundary,proofIds:phaseTestingIds(contract,p.phase),previous},sameContent);
      } catch { /* missing/invalid/stale specialist evidence cannot pass */ }
    }
    const lineageText = record(p.phase,"post-red-lineage.json");
    const lineageReviewText = record(p.phase,"tdd-lineage-review.json");
    const ciText = record(p.phase,"tdd-ci-receipt.json");
    const digest = bytes => createHash("sha256").update(bytes).digest("hex");
    let lineage = null, ci = null;
    if (lineageText !== null || tdd?.post_red_lineage) {
      try {
        requireThat(lineageText !== null && digest(lineageText) === tdd.post_red_lineage.digest &&
          git("show",tdd.head+":"+phaseDir(p.phase)+"/post-red-lineage.json") === lineageText,
          "lineage descriptor differs from candidate");
        validateCandidateInputs(feature,p.phase,tdd.head,boundary);
        validateLineageReview(JSON.parse(lineageReviewText ?? "null"),tdd);
        lineage={ready:true,digest:digest(lineageReviewText)};
      } catch { /* cannot approve missing or stale review */ }
    }
    if (ciText !== null || tdd?.ci) {
      try {
        const receipt=JSON.parse(ciText ?? "null");
        validateCIReceipt(receipt,tdd);
        requireThat(tdd.ci && receipt.feature===feature && receipt.phase===p.phase && receipt.base===bases[index],
          "CI TDD receipt differs from phase");
        validateCandidateInputs(feature,p.phase,receipt.candidate,boundary);
        ci={ready:true,digest:digest(ciText)};
      } catch { /* cannot approve missing or stale hosted evidence */ }
    }
    return inspectPhase(p, { lineageRequired:lineageText !== null,lineage,ciRequired:ciText !== null,ci,testingRequired:needsTesting,testing,base: bases[index], boundary, tdd, review, round, plants, architectureRequired:needsArchitecture, architecture,
      exempt: Boolean(record(p.phase, "tdd-exempt.md")?.trim()), accepted, blocking, reviewSections }, sameContent, plantsRequired);
  });
  const pending = results.filter(r => r.problems.length);
  if (mode === "units") return pending;
  if (mode === "require-all") {
    requireThat(!pending.length, "incomplete phases: " + JSON.stringify(pending));
    return { ready: true, phases: results.length };
  }
  if (mode === "admit-phase") {
    requireThat(/^[1-9]\d*$/.test(argument ?? "") && results.some(r => r.phase === Number(argument)), "unknown phase");
    const earlier = pending.filter(r => r.phase < Number(argument));
    requireThat(!earlier.length, "earlier phases are not complete: " + JSON.stringify(earlier));
    return { ready: true, phase: Number(argument) };
  }
  if (mode === "require-phase") {
    requireThat(/^[1-9]\d*$/.test(argument ?? ""), "phase number required");
    const phase = results.find(r => r.phase === Number(argument));
    requireThat(phase && !phase.problems.length, "phase not ready: " + JSON.stringify(phase ?? null));
    return phase;
  }
  throw new Error("unknown mode " + mode);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try { console.log(JSON.stringify(run(process.argv[2], process.argv[3], process.argv[4]))); }
  catch (error) { console.error("phase-evidence: " + error.message); process.exitCode = 2; }
}
