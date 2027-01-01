// Hosted evidence executes the same focused story runner, with no deferred head tests.
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync, readdirSync, copyFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";

const sha = x => typeof x === "string" && /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(x);
const hash = x => typeof x === "string" && /^[a-f0-9]{64}$/.test(x);
const digest = x => createHash("sha256").update(x).digest("hex");
const present = x => typeof x === "string" && x.trim().length > 0;
const requireThat = (ok,msg) => { if (!ok) throw new Error(msg); };
const workflow = ".github/workflows/story-tdd-evidence.yml";
const safeFeature = x => typeof x === "string" && /^(specs|ops)\/[0-9]+-[a-z0-9-]+$/.test(x);
const phaseNumber = x => Number.isSafeInteger(x) && x > 0;
const artifactName = (phase,attempt) => "story-tdd-" + phase + "-attempt-" + attempt;
const rawReport = tdd => { const {ci,...raw}=tdd; return raw; };
const reportDigest = tdd => digest(JSON.stringify(rawReport(tdd)));
const executable = (cmd,args,opts={}) => execFileSync(cmd,args,{encoding:"utf8",maxBuffer:128*1024*1024,stdio:["ignore","pipe","pipe"],...opts});
const git = (...args) => executable("git",["-C",executable("git",["rev-parse","--show-toplevel"]).trim(),...args]);
const json = file => JSON.parse(readFileSync(file,"utf8"));
const write = (file,data) => writeFileSync(file,JSON.stringify(data,null,2)+"\n");
const dir = (feature,phase) => join(feature,"reviews","phase-"+phase);

export function parseRequest(body) {
  const starts = [...String(body).matchAll(/<!--\s*ocelle-story-tdd:/g)];
  const matches = [...String(body).matchAll(/<!-- ocelle-story-tdd: ((?:specs|ops)\/[0-9]+-[a-z0-9-]+) ([1-9]\d*) -->/g)];
  requireThat(starts.length === 1 && matches.length === 1 && safeFeature(matches[0][1]) && phaseNumber(Number(matches[0][2])), "exactly one valid ocelle-story-tdd request required");
  return {feature:matches[0][1],phase:Number(matches[0][2])};
}

function validateMeta(m) {
  requireThat(/^[\w.-]+\/[\w.-]+$/.test(m?.repository ?? "") && sha(m?.candidate) && safeFeature(m?.feature) && phaseNumber(m?.phase) && phaseNumber(m?.run) && phaseNumber(m?.attempt) && m.artifact === artifactName(m.phase,m.attempt), "invalid CI manifest");
  requireThat(["image","imageVersion","node","font","browser"].every(k => present(m.environment?.[k])), "incomplete CI environment");
}
function checkReport(t,m) {
  requireThat(t?.phase === m.phase || t?.phase === String(m.phase), "TDD phase mismatch");
  requireThat(t.head === m.candidate && sha(t.base) && t.status === "pass" && t.head_exit === 0 &&
    (t.final_tests_on_base_exit === 1 || (t.final_tests_on_base_exit === 3 && t.final_tests_on_scaffold_exit === 1)) &&
    (t.final_tests_on_scaffold_exit == null || t.final_tests_on_scaffold_exit === 1) &&
    Array.isArray(t.red_commits) && t.red_commits.length > 0 && t.red_commits.every(r => sha(r.sha) && r.exit_code === 1) &&
    Array.isArray(t.problems) && t.problems.length === 0 && (t.deferred_ci === undefined || (Array.isArray(t.deferred_ci) && t.deferred_ci.length === 0)),
    "CI TDD report did not prove every required lane without deferral");
}
export function validateHostedRun(m,run,jobs,artifact,archiveDigest) {
  validateMeta(m);
  requireThat(run?.id === m.run && run.run_attempt === m.attempt && run.event === "pull_request" &&
    run.status === "completed" && run.conclusion === "success" && run.head_sha === m.candidate &&
    (run.path === workflow || run.path?.startsWith(workflow+"@refs/")) &&
    run.head_repository?.full_name?.toLowerCase() === m.repository.toLowerCase(), "CI run is not the successful exact candidate and workflow");
  const matches=jobs.filter(j => j.name === "Story TDD evidence");
  requireThat(matches.length === 1 && matches[0].head_sha === m.candidate && matches[0].status === "completed" && matches[0].conclusion === "success", "CI TDD job is not successful at candidate");
  requireThat(phaseNumber(artifact?.id) && artifact.name === m.artifact && artifact.expired === false &&
    hash(archiveDigest) && artifact.digest === "sha256:"+archiveDigest, "CI artifact name, digest or availability mismatch");
}
export function makeCIReceipt(m,tdd,artifact,archiveDigest) {
  validateMeta(m); checkReport(tdd,m);
  requireThat(phaseNumber(artifact?.id) && artifact.name === m.artifact && hash(archiveDigest) && artifact.digest === "sha256:"+archiveDigest,"invalid CI artifact");
  return {schema:"ocelle-story-tdd-ci/v1",...m,base:tdd.base,report_digest:reportDigest(tdd),
    artifact_id:artifact.id,artifact_digest:archiveDigest};
}
export function validateCIReceipt(r,tdd) {
  requireThat(r?.schema === "ocelle-story-tdd-ci/v1" && phaseNumber(r.artifact_id) && hash(r.artifact_digest), "missing CI TDD provenance");
  validateMeta(r);checkReport(tdd,r);
  requireThat(r.base === tdd.base && r.report_digest === reportDigest(tdd), "CI TDD report digest mismatch");
  if (tdd.ci !== undefined) requireThat(JSON.stringify(tdd.ci) === JSON.stringify(r), "CI TDD pointer mismatch");
}
export function validateLineageReview(r,tdd) {
  const l = tdd?.post_red_lineage;
  requireThat(l && hash(l.digest) && Array.isArray(l.reviewIds) && l.reviewIds.length > 0 &&
    new Set(l.reviewIds).size === l.reviewIds.length, "invalid lineage report");
  requireThat(r?.schema === "ocelle-tdd-lineage-review/v1" && r.reviewer === "tester-timmy" &&
    r.phase === Number(tdd.phase) && r.head === tdd.head && r.lineage_digest === l.digest && r.verdict === "approved" &&
    Array.isArray(r.coverage) && r.coverage.length === l.reviewIds.length &&
    r.coverage.every(c => present(c?.checked) && present(c?.proof)) &&
    JSON.stringify(r.coverage.map(c=>c.id).sort()) === JSON.stringify([...l.reviewIds].sort()),
    "lineage review missing, stale or incomplete");
}

function execute() {
  const event=json(process.env.GITHUB_EVENT_PATH);
  const pr=event.pull_request;
  const repo=process.env.GITHUB_REPOSITORY;
  requireThat(process.env.GITHUB_ACTIONS === "true" && pr?.head?.repo?.full_name?.toLowerCase() === repo?.toLowerCase(), "same-repository pull request required");
  const {feature,phase}=parseRequest(pr.body), candidate=git("rev-parse","HEAD").trim();
  requireThat(candidate === pr.head.sha, "checkout is not the PR candidate");
  const attempt=Number(process.env.GITHUB_RUN_ATTEMPT);
  const out=join(process.env.RUNNER_TEMP,"story-tdd");mkdirSync(out,{recursive:true});
  writeFileSync(process.env.GITHUB_OUTPUT,"phase="+phase+"\n",{flag:"a"});
  const meta={repository:repo,candidate,feature,phase,run:Number(process.env.GITHUB_RUN_ID),attempt,artifact:artifactName(phase,attempt),
    environment:{image:"ubuntu-24.04",imageVersion:process.env.ImageVersion,node:process.version,
      font:executable("fc-match",["sans-serif"]).trim(),browser:executable(process.execPath,["--input-type=module","-e","import { chromium } from 'playwright'; import { execFileSync } from 'node:child_process'; console.log(execFileSync(chromium.executablePath(),['--version'],{encoding:'utf8'}).trim())"]).trim()}};
  validateMeta(meta);write(join(out,"meta.json"),meta);
  writeFileSync(join(out,"fonts.txt"),executable("fc-list",[]));
  const cwd=dir(feature,phase);
  requireThat(existsSync(join(cwd,"base.sha")),"phase not started");
  // Never copy a pre-existing, committed receipt if the runner crashes before writing a fresh one.
  rmSync(join(cwd,"tdd-check.json"),{force:true});
  const result=spawnSync("bash",[".specify/extensions/story/scripts/tdd-check.sh",String(phase)],{stdio:"inherit",
    env:{...process.env,SPECIFY_FEATURE_DIRECTORY:feature,SPECIFY_FEATURE_NO_PERSIST:"1",OCELLE_STORY_FULL_CI:"1"}});
  for(const name of readdirSync(cwd)) if(name==="tdd-check.json" || /^check-.*\.log$/.test(name)) copyFileSync(join(cwd,name),join(out,name));
  requireThat(result.status === 0,"focused TDD runner failed");
  checkReport(json(join(out,"tdd-check.json")),meta);
}
function repoName() {
  const repo=executable("gh",["repo","view","--json","nameWithOwner","--jq",".nameWithOwner"]).trim();
  requireThat(/^[\w.-]+\/[\w.-]+$/.test(repo),"invalid repository");
  return repo;
}
function api(path) { return JSON.parse(executable("gh",["api",path])); }
function all(path,key) {
  return JSON.parse(executable("gh",["api","--paginate","--slurp",path])).flatMap(page=>page[key]);
}
function importRun(feature,phase,runId) {
  requireThat(safeFeature(feature) && phaseNumber(phase) && phaseNumber(runId),"usage: import <feature> <phase> <run-id>");
  requireThat(!git("status","--porcelain").trim(),"import requires a clean exact candidate");
  const repo=repoName(), prefix="repos/"+repo+"/actions";
  const run=api(prefix+"/runs/"+runId);
  const artifacts=all(prefix+"/runs/"+runId+"/artifacts?per_page=100","artifacts");
  const matches=artifacts.filter(a=>a.name===artifactName(phase,run.run_attempt));
  requireThat(matches.length===1,"exactly one current-attempt artifact required");
  const artifact=matches[0];
  const bytes=executable("gh",["api",prefix+"/artifacts/"+artifact.id+"/zip"],{encoding:"buffer"});
  const archiveDigest=digest(bytes);
  const temp=mkdtempSync(join(tmpdir(),"ocelle-story-ci-"));
  try {
    const zip=join(temp,"artifact.zip");writeFileSync(zip,bytes);
    const extract=name=>executable("unzip",["-p",zip,name]);
    const meta=JSON.parse(extract("meta.json")), tdd=JSON.parse(extract("tdd-check.json"));
    requireThat(meta.repository.toLowerCase()===repo.toLowerCase() && meta.feature===feature && meta.phase===phase && meta.run===runId &&
      meta.candidate===git("rev-parse","HEAD").trim(),"CI receipt is not for this exact checkout, repository and phase");
    const jobs=all(prefix+"/runs/"+runId+"/attempts/"+run.run_attempt+"/jobs?per_page=100","jobs");
    validateHostedRun(meta,run,jobs,artifact,archiveDigest);
    const receipt=makeCIReceipt(meta,tdd,artifact,archiveDigest);
    const target=dir(feature,phase);
    requireThat(readFileSync(join(target,"base.sha"),"utf8").trim()===tdd.base,"CI base differs from recorded phase base");
    write(join(target,"tdd-ci-receipt.json"),receipt);
    write(join(target,"tdd-check.json"),{...tdd,ci:receipt});
    console.log(JSON.stringify(receipt));
  } finally { rmSync(temp,{recursive:true,force:true}); }
}
const evidenceInput = /^(?:base\.sha|scaffold\.sha|red-commits|test-scope\.txt|tdd-exempt\.md|post-red-lineage\.json|replay.*|test-helper.*)$/;
export function validateCandidateInputs(feature,phase,candidate,revision="HEAD") {
  const target=dir(feature,phase);
  git("merge-base","--is-ancestor",candidate,revision);
  requireThat(!git("diff","--name-only","--no-renames",candidate,revision,"--",".",":(exclude)"+feature+"/reviews/**",
    ":(exclude)knowledge/speckit-flows/runs/"+feature.split("/").at(-1)+".md").trim(),"CI candidate code/design differs");
  const changes = git("diff","--name-only","--no-renames",candidate,revision,"--",target+"/").trim().split("\n");
  requireThat(!changes.some(p=>evidenceInput.test(p.split("/").at(-1))),"CI TDD inputs changed since candidate");
  requireThat(!git("status","--porcelain","--untracked-files=normal","--",target).split("\n").some(s=>evidenceInput.test(s.split("/").at(-1))),"uncommitted CI TDD inputs");
}
function reuse(feature,phase) {
  requireThat(safeFeature(feature) && phaseNumber(phase),"invalid phase");
  const target=dir(feature,phase), r=json(join(target,"tdd-ci-receipt.json")), tdd=json(join(target,"tdd-check.json"));
  validateCIReceipt(r,tdd);
  requireThat(r.feature===feature && r.phase===phase && r.candidate===tdd.head && r.base===readFileSync(join(target,"base.sha"),"utf8").trim(),"CI receipt phase/base mismatch");
  validateCandidateInputs(feature,phase,r.candidate);
  requireThat(!git("status","--porcelain","--untracked-files=normal").split("\n").filter(Boolean).some(line=>!line.slice(3).startsWith(target+"/")),"uncommitted candidate changes");
  console.log(JSON.stringify(tdd));
}
if(process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const [mode,feature,phase,run]=process.argv.slice(2);
    if(mode==="execute") execute();
    else if(mode==="import") importRun(feature,Number(phase),Number(run));
    else if(mode==="reuse") reuse(feature,Number(phase));
    else throw new Error("expected execute, import or reuse");
  } catch(e) { console.error("story-ci-evidence: "+e.message);process.exitCode=2; }
}
