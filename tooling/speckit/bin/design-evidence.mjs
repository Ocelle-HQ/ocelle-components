#!/usr/bin/env node
// Read-only gate. The model supplies claims; this binds and validates the records.
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, lstatSync, readFileSync, readdirSync, realpathSync } from "node:fs";
import { resolve, relative, sep } from "node:path";
import { analysis, specCheck, planRound, executionContract, executionReview, header, planLenses } from "./design-evidence-core.mjs";

import { planAssurance, assuranceTasks, regressionReview } from "./design-assurance.mjs";
import { architectureRequired, architectureReview } from "./architecture-evidence.mjs";

const MAX = 64 * 1024 * 1024;
const hash = value => createHash("sha256").update(typeof value === "string" ? value : JSON.stringify(value)).digest("hex");
function must(ok, message) { if (!ok) throw new Error(message); }
function gitAt(cwd, args) {
  return execFileSync("git", args, { cwd, encoding: "utf8", maxBuffer: MAX, stdio: ["ignore", "pipe", "pipe"] });
}
const root = gitAt(process.cwd(), ["rev-parse","--show-toplevel"]).trim();
const git = (...args) => gitAt(root,args);
const mode = process.argv[2], rawFeature = process.argv[3], argument = process.argv[4];
function featurePath(raw) {
  must(typeof raw==="string"&&raw.length>0,"feature directory required");
  const path=resolve(root,raw), rel=relative(root,path).split(sep).join("/");
  must(/^(specs|ops)\/[0-9]+-[a-z0-9-]+$/.test(rel),"invalid feature directory");
  must(existsSync(path)&&lstatSync(path).isDirectory()&&realpathSync(path)===path,"feature directory must be a real repository directory");
  return rel;
}
const feature=featurePath(rawFeature);
const pathOf = name => feature+"/"+name;
function read(path) {
  const full=resolve(root,path);
  must(full.startsWith(root+sep)&&existsSync(full),"missing evidence: "+path);
  const info=lstatSync(full);
  must(info.isFile()&&realpathSync(full)===full&&info.size<=MAX,"invalid evidence file: "+path);
  return new TextDecoder("utf-8",{fatal:true}).decode(readFileSync(full));
}
function jsonText(text,label) {
  const data=JSON.parse(text);
  // Only ordinary JSON encoding is accepted. This also rejects duplicate keys, alternate
  // numeric encodings and ambiguous escaped-key spellings without silently normalizing them.
  const compact=text.replace(/"(?:\\.|[^"\\])*"|\s+/g,m=>m[0]==='"'?m:"");
  must(compact===JSON.stringify(data),label+": noncanonical JSON or duplicate keys; serialize with JSON.stringify");
  return data;
}
const json = path => jsonText(read(path),path);
function entries(path) {
  const full=resolve(root,path);
  if(!existsSync(full))return [];
  must(lstatSync(full).isDirectory()&&realpathSync(full)===full,"invalid review directory: "+path);
  return readdirSync(full).sort();
}
function latest(path,prefix,suffix) {
  const matches=entries(path).filter(x=>x.startsWith(prefix)&&x.endsWith(suffix)).map(x=>x.slice(prefix.length,x.length-suffix.length));
  const nums=matches.filter(n=>/^[1-9]\d*$/.test(n)).map(Number).sort((a,b)=>a-b);
  must(nums.every((n,i)=>Number.isSafeInteger(n)&&n===i+1),"incomplete or invalid numbered review series: "+path);
  return nums.at(-1)??0;
}
function clean() {
  must(git("status","--porcelain","--untracked-files=normal").trim()==="","design evidence requires a clean committed checkout");
}
function upstream() {
  try {return git("rev-parse","--verify","refs/remotes/origin/main").trim();} catch {return null;}
}
function treeEntries() {
  return git("ls-tree","-r","-z","--full-tree","HEAD").split("\0").filter(Boolean).map(line=>{
    const i=line.indexOf("\t");
    must(i>0,"invalid Git tree entry");
    return {entry:line,path:line.slice(i+1),regular:/^100(644|755) blob [0-9a-f]{40}\t/.test(line)};
  });
}
function snapshot(stage,requireClean=true) {
  must(["spec","plan","tasks","execution"].includes(stage),"unknown snapshot stage");
  if(requireClean)clean();
  const head=git("rev-parse","HEAD").trim(), all=treeEntries();
  const inside=all.filter(e=>e.path.startsWith(feature+"/"));
  const source=all.filter(e=>!e.path.startsWith(feature+"/")).map(e=>e.entry);
  const select=inside.filter(e=>{
    const name=e.path.slice(feature.length+1);
    if(name.startsWith("reviews/"))return false;
    if(stage==="spec")return name==="spec.md"||name==="triage.ref"||name.startsWith("checklists/");
    if(stage==="plan")return !["tasks.md","execution-contract.json","analysis-report.md"].includes(name);
    if(stage==="tasks")return name!=="analysis-report.md";
    return true;
  });
  const required=["spec.md"];
  if(stage!=="spec")required.push("plan.md");
  if(stage==="tasks"||stage==="execution")required.push("tasks.md","execution-contract.json");
  if(stage==="execution")required.push("analysis-report.md");
  for(const name of required)must(select.some(e=>e.path===pathOf(name)&&e.regular),"missing tracked design artifact: "+name);
  must(select.every(e=>e.regular),"reviewed artifact is not a regular Git blob");
  const remote=upstream(), sourceDigest=hash(source), artifacts=select.map(e=>e.entry);
  const digest=hash({schema:"ocelle-design-input/v1",stage,feature,sourceDigest,artifacts,upstream:remote});
  return {schema:"ocelle-design-input/v1",stage,feature,head,upstream:remote,source_digest:sourceDigest,digest,files:select.map(e=>e.path)};
}
function analysisStatus() {
  const file=pathOf("analysis-report.md"), result=analysis(read(file),snapshot("tasks"));
  return {...result,file};
}
function assuranceStatus(final=false) {
  const file=pathOf("design-assurance.json"), status=planAssurance(json(file));
  git("merge-base","--is-ancestor",status.base,"HEAD");
  if(final){
    must(treeEntries().some(e=>e.path===file&&e.regular),"design assurance must be committed as a regular file");
    must(status.ready,"design assurance has unproved high-risk assumptions: "+status.pending.join(", "));
  }
  return {...status,file};
}
function contractStatus() {
  const file=pathOf("execution-contract.json"), contract=json(file);
  const result=executionContract(contract,read(pathOf("spec.md")),read(pathOf("tasks.md")));
  return {...result,assurance:assuranceTasks(assuranceStatus(true),contract),file};
}
function specStatus() {
  const dir=pathOf("reviews/spec"), k=latest(dir,"check-",".md");
  must(k>0,"no spec check has been recorded");
  const file=dir+"/check-"+k+".md";
  return {...specCheck(read(file),k,snapshot("spec")),file};
}
function roundInputs() {
  const base=pathOf("reviews/plan"), round=latest(base,"round-","");
  must(round>0,"no plan squad round has been opened");
  const dir=base+"/round-"+round;
  const input=json(dir+"/input.json");
  must(input.schema==="ocelle-design-input/v1"&&input.stage==="plan"&&input.feature===feature&&input.head===read(dir+"/base.sha").trim(),"invalid round input pin");
  const expected=planLenses(round);
  const files=entries(dir).filter(n=>n.startsWith("lens-")&&n.endsWith(".yaml"));
  must(files.length===expected.length&&expected.every(n=>files.includes("lens-"+n+".yaml")),"incomplete or unexpected lens inventory");
  const bytes=files.map(name=>[name,read(dir+"/"+name)]);
  const lenses=Object.fromEntries(bytes.map(([name,value])=>[name.slice(5,-5),jsonText(value,name)]));
  return {round,dir,input,expected,lenses,lens_digest:hash({input:input.digest,bytes})};
}
function refuteInput() {
  const r=roundInputs(), refute=read(r.dir+"/refute.md"), h=header(refute).fields;
  must(h.input_digest===r.input.digest&&h.lens_digest===r.lens_digest,"refutation does not bind to the round/lens evidence");
  return {...r,refute,refute_digest:hash(refute)};
}
function planStatus(final=false) {
  const r=refuteInput(), current=snapshot("plan"), verifyNumber=latest(r.dir,"verify-",".md");
  const verify=verifyNumber?read(r.dir+"/verify-"+verifyNumber+".md"):null;
  if(verify!==null)must(header(verify).fields.refute_digest===r.refute_digest,"verification binds to different refutation or fork decisions");
  let accept=null;
  const file=r.dir+"/operator-accepted.md";
  if(existsSync(resolve(root,file))){
    const a=header(read(file)).fields;
    must(a.refute_digest===r.refute_digest,"operator acceptance binds to different fork decisions");
    accept={round:Number(a.round),accepted_verify:Number(a.accepted_verify),accepted_by:a.accepted_by,input_digest:a.input_digest};
  }
  const status=planRound({...r,current,verifyNumber,verify,accept});
  if(final){
    must(status.ready,"plan review is not ready: incomplete, stale, unresolved or undecided evidence");
    assuranceStatus(true);
  }
  return {...status,dir:r.dir,input_digest:current.digest,refute_digest:r.refute_digest};
}
function executionStatus(final=false) {
  const contract=contractStatus(), a=analysisStatus(), dir=pathOf("reviews/execution"), k=latest(dir,"check-",".json");
  must(k>0,"independent execution review missing");
  const file=dir+"/check-"+k+".json", current=snapshot("execution"), result=executionReview(json(file),current);
  must(architectureRequired(json(pathOf("execution-contract.json"))),"new mission requires architectureReview policy");
  const architectureFile=dir+"/architecture-"+k+".json";
  const architecture=architectureReview(read(architectureFile),{stage:"execution",round:k,input_digest:current.digest});
  must(latest(dir,"architecture-",".json")===k,"architecture and execution review rounds disagree");
  const regressionFile=dir+"/regression-"+k+".json";
  const regression=regressionReview(json(regressionFile),current,k);
  must(latest(dir,"regression-",".json")===k,"regression and execution review rounds disagree");
  const status={...result,check:k,file,contract,analysis:a,architecture:{...architecture,file:architectureFile},
    regression:{...regression,file:regressionFile},
    blocking:result.blocking+a.critical+a.high+architecture.blocking+regression.blocking,
    operator_required:result.operator_required+architecture.operator_required+regression.operator_required,
    ready:result.ready&&a.critical===0&&a.high===0&&architecture.ready&&regression.ready};
  if(final){
    planStatus(true);
    must(status.ready,"execution design is not ready: resolve critical/high findings and operator decisions; regenerate and re-review");
  }
  return status;
}
function main() {
  switch(mode){
    case "snapshot": return snapshot(argument);
    case "contract": return contractStatus();
    case "assurance": return assuranceStatus(argument==="--final");
    case "spec-status": return specStatus();
    case "analysis-status": return analysisStatus();
    case "round-input": {
      const r=roundInputs();
      must(snapshotBeforeReview(r.input),"plan changed since round opened");
      return {round:r.round,dir:r.dir,input_digest:r.input.digest,lens_digest:r.lens_digest};
    }
    case "verify-input": {
      const r=refuteInput(), current=snapshot("plan");
      return {round:r.round,dir:r.dir,input_digest:current.digest,refute_digest:r.refute_digest,head:current.head};
    }
    case "plan-status": return planStatus(argument==="--final");
    case "architecture-input": {
      const current=snapshot("execution"), dir=pathOf("reviews/execution"), round=latest(dir,"check-",".json")+1;
      must(architectureRequired(json(pathOf("execution-contract.json"))),"new mission requires architectureReview policy");
      const file=dir+"/architecture-"+round+".json";
      const reused=existsSync(resolve(root,file));
      if(reused)architectureReview(read(file),{stage:"execution",round,input_digest:current.digest});
      return {stage:"execution",round,head:current.head,input_digest:current.digest,file,reused};
    }
    case "regression-input": {
      const current=snapshot("execution"), dir=pathOf("reviews/execution"), round=latest(dir,"check-",".json")+1;
      const file=dir+"/regression-"+round+".json", reused=existsSync(resolve(root,file));
      if(reused)regressionReview(json(file),current,round);
      return {round,head:current.head,input_digest:current.digest,file,reused};
    }
    case "execution-status": return executionStatus(argument==="--final");
    case "entry": {
      if(feature.startsWith("ops/"))return {applicable:false,reason:"bounded op; existing op approval applies"};
      const started=entries(pathOf("reviews")).some(name=>/^phase-\d+$/.test(name)&&existsSync(resolve(root,pathOf("reviews/"+name+"/base.sha"))));
      if(started)return {applicable:false,reason:"implementation already started; existing phase review applies"};
      return {...executionStatus(true),applicable:true};
    }
    default: throw new Error("unknown mode: "+String(mode));
  }
}
// During fan-out the only allowed uncommitted paths are that round's lens files. Compare the
// committed snapshot, and reject any unrelated working/index/untracked change before refutation.
function snapshotBeforeReview(input) {
  const dir=pathOf("reviews/plan/round-"+latest(pathOf("reviews/plan"),"round-",""));
  const paths=[
    ...git("diff","--name-only","--no-renames","-z").split("\0"),
    ...git("diff","--cached","--name-only","--no-renames","-z").split("\0"),
    ...git("ls-files","--others","--exclude-standard","-z").split("\0")
  ].filter(Boolean);
  if(paths.some(p=>!p.startsWith(dir+"/lens-")||!p.endsWith(".yaml")||p.slice(dir.length+1).includes("/")))return false;
  return snapshot("plan",false).digest===input.digest;
}
try { console.log(JSON.stringify(main())); }
catch(error) { console.error("design-evidence: "+(error instanceof Error?error.message:String(error)));process.exitCode=2; }
