import { findingPolicy } from "./execution-policy.mjs";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, lstatSync, readFileSync, readdirSync, realpathSync } from "node:fs";
import { relative, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";

const check = (condition, message) => { if (!condition) throw new Error(message); };
const sha = value => typeof value === "string" && /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(value);
const nonempty = value => typeof value === "string" && value.trim().length > 0;
const topics = ["boundaries","compatibility","sequencing","graph-and-inventory","enforcement","integration"];
export const architectureDigest = bytes => createHash("sha256").update(bytes).digest("hex");
export function architectureRequired(contract) {
  if (contract?.architectureReview === undefined) return false;
  check(contract.architectureReview === "required", "invalid architecture review policy");
  return true;
}
export function architectureJson(bytes) {
  const value = JSON.parse(bytes);
  const compact = bytes.replace(/"(?:\\.|[^"\\])*"|\s+/g, m => m[0] === '"' ? m : "");
  check(compact === JSON.stringify(value), "noncanonical architecture JSON or duplicate keys");
  return value;
}
export function architectureReview(bytes, expected, sameContent = (a,b) => a===b) {
  const r = architectureJson(bytes);
  check(r?.schema === "ocelle-architecture-review/v1" && r.reviewer === "architect-andy" && r.complete === true,
    "architecture review missing, incomplete or wrong reviewer");
  check(r.stage === expected.stage && Number.isSafeInteger(r.round) && r.round === expected.round,
    "architecture review stage or round mismatch");
  check(sha(r.head), "architecture review head missing");
  if (r.stage === "execution") {
    check(/^[a-f0-9]{64}$/.test(expected.input_digest) && r.input_digest === expected.input_digest,
      "stale architecture execution review");
  } else {
    check(sha(expected.head) && sameContent(r.head,expected.head), "stale architecture candidate");
    check(sha(r.base) && sha(expected.base) &&
      (r.stage === "landing" ? r.base === expected.base : sameContent(r.base,expected.base)),
      "architecture base mismatch");
    if (r.stage === "phase") check(r.phase === expected.phase, "architecture phase mismatch");
    else check(r.stage === "landing", "unknown architecture review stage");
  }
  check(Array.isArray(r.topics) && r.topics.length === topics.length &&
    topics.every(id => r.topics.filter(t => t?.id === id).length === 1), "architecture topic inventory incomplete");
  check(Array.isArray(r.findings), "architecture finding inventory missing");
  const strict = expected.stage === "execution" && expected.strict === true;
  const findings = new Map();
  for (const f of r.findings) {
    check(f && /^ARCH-\d+$/.test(f.id) && !findings.has(f.id), "invalid or duplicate architecture finding ID");
    check(["blocking","note"].includes(f.severity) && ["remediate","operator"].includes(f.route) &&
      nonempty(f.claim) && nonempty(f.evidence) && nonempty(f.remedy), "invalid architecture finding " + f.id);
    check(f.route !== "operator" || f.severity === "blocking", "operator decision must block");
    if(strict) {
      check(f.severity === "blocking" || ["MEDIUM","LOW"].includes(f.impact), "architecture note requires MEDIUM/LOW impact");
      findingPolicy(f, f.severity === "blocking" ? "HIGH" : f.impact);
    }
    findings.set(f.id,f);
  }
  const policy = f => strict ? findingPolicy(f, f.severity === "blocking" ? "HIGH" : f.impact) : {blocking:f.severity === "blocking",deferrable:false};
  const blockers = r.findings.filter(f=>policy(f).blocking).map(f=>({id:f.id,deferrable:policy(f).deferrable,claim:f.claim}));
  for (const t of r.topics) {
    check(["checked","not-applicable","unknown"].includes(t.assessment) && nonempty(t.evidence), "invalid topic " + t.id);
    if (t.assessment === "unknown") check(blockers.some(f=>f.id===t.finding&&!f.deferrable), "unknown architecture topic must block");
  }
  const blocking = blockers.length;
  const operator_required = r.findings.filter(f => f.route === "operator").length;
  return {ready:blocking === 0, blocking, operator_required, findings:r.findings, blockers, digest:architectureDigest(bytes)};
}

export function sameArchitectureContent(git, feature, a, b) {
  if (!sha(a) || !sha(b)) return false;
  try {
    git("cat-file","-e",a+"^{commit}");git("cat-file","-e",b+"^{commit}");
    return git("diff","--name-only","--no-renames",a,b,"--",".",
      ":(exclude)"+feature+"/reviews/**",
      ":(exclude)knowledge/speckit-flows/runs/"+feature.split("/").at(-1)+".md").trim() === "";
  } catch {return false;}
}
function cli(mode, rawFeature, rawPhase) {
  const root=execFileSync("git",["rev-parse","--show-toplevel"],{encoding:"utf8"}).trim();
  const git=(...args)=>execFileSync("git",args,{cwd:root,encoding:"utf8",stdio:["ignore","pipe","pipe"],maxBuffer:64*1024*1024});
  const feature=relative(root,resolve(root,rawFeature??"")).split(sep).join("/");
  check(/^(specs|ops)\/[0-9]+-[a-z0-9-]+$/.test(feature), "invalid architecture feature path");
  const full=resolve(root,feature);
  check(existsSync(full)&&realpathSync(full)===full&&lstatSync(full).isDirectory(),"invalid feature directory");
  const read=(path)=>{
    const f=resolve(root,path);
    if(!existsSync(f))return null;
    check(realpathSync(f)===f&&lstatSync(f).isFile()&&lstatSync(f).size<=64*1024*1024,"invalid architecture file "+path);
    return readFileSync(f,"utf8");
  };
  const clean=()=>{
    check(git("status","--porcelain","--untracked-files=normal").trim()==="","architecture review needs a clean committed candidate");
  };
  const contract=read(feature+"/execution-contract.json");
  const applicable=feature.startsWith("specs/")&&architectureRequired(contract===null?null:architectureJson(contract));
  if(mode==="required"||!applicable)return {applicable};
  const head=git("rev-parse","HEAD").trim();
  const same=(a,b)=>sameArchitectureContent(git,feature,a,b);
  const phase=Number(rawPhase);
  const isPhase=mode==="phase-input"||mode==="phase-status";
  check(isPhase||mode==="landing-input"||mode==="landing-status","unknown architecture command");
  if(isPhase)check(/^[1-9]\d*$/.test(rawPhase??"")&&Number.isSafeInteger(phase),"invalid architecture phase");
  const dir=feature+"/reviews/"+(isPhase?"phase-"+phase:"landing");
  const folder=resolve(root,dir);
  if(existsSync(folder))check(realpathSync(folder)===folder&&lstatSync(folder).isDirectory(),"invalid architecture review directory");
  const files=existsSync(folder)?readdirSync(folder):[];
  const numbers=(pattern)=>files.map(n=>pattern.exec(n)).filter(Boolean).map(m=>Number(m[1])).sort((a,b)=>a-b);
  const rounds=numbers(isPhase?/^round-([1-9]\d*)\.md$/:/^architecture-([1-9]\d*)\.json$/);
  check(rounds.every((n,i)=>n===i+1),"incomplete architecture/review round series");
  const isInput=mode.endsWith("-input");
  if(isInput)clean();
  const round=(rounds.at(-1)??0)+(isPhase||isInput?1:0);
  check(round>0,"architecture landing review missing");
  const base=isPhase?read(dir+"/base.sha")?.trim():git("rev-parse","--verify","refs/remotes/origin/main").trim();
  check(sha(base),"architecture review base missing");
  if(!isPhase)check(git("merge-base",base,head).trim()===base,"landing candidate does not include reviewed main");
  const expected={stage:isPhase?"phase":"landing",round,head,base,...(isPhase?{phase}:{})};
  const file=dir+"/architecture-"+round+".json";
  if(isInput&&!existsSync(resolve(root,file)))return {applicable,...expected,file,reused:false};
  // Only a committed receipt is accepted; a subsequent uncommitted TDD review log does not change the candidate.
  const bytes=read(file);
  check(bytes!==null&&git("show","HEAD:"+file)===bytes,"architecture receipt missing or uncommitted");
  const status=architectureReview(bytes,expected,same);
  if(isPhase && status.operator_required>0)throw new Error("operator architecture decision required: "+file);
  if(mode==="landing-status"&&!status.ready)throw new Error("architecture landing review has blocking findings: "+file);
  return {applicable,file,...expected,...status,...(isInput?{reused:true}:{})};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  try{console.log(JSON.stringify(cli(process.argv[2],process.argv[3],process.argv[4])));}
  catch(error){console.error("architecture-evidence: "+error.message);process.exitCode=2;}
}
