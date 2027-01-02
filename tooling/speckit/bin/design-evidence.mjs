#!/usr/bin/env node
// Read-only gate. The model supplies claims; this binds and validates the records.
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, lstatSync, readFileSync, readdirSync, realpathSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve, relative, sep, dirname } from "node:path";
import { analysis, specCheck, planRound, executionContract, executionReview, header, tableRows, planLenses, specIds } from "./design-evidence-core.mjs";

import { planAssurance, assuranceTasks, regressionReview } from "./design-assurance.mjs";
import { proofInventory, verifyPassedProbe } from "./probe-integrity.mjs";
import { dependencies, reconciliation } from "./baseline-reconciliation.mjs";
import { testingReview } from "./testing-evidence.mjs";
import { executionDeferrals } from "./execution-policy.mjs";
import { TOPICS, idsIn, delta, relatedIds, scopePath, validateBefore, validateImpact, validateImpactReview } from "./remediation-impact.mjs";
import { enhanced, selectPaths, discoveryInventories, mechanismInventory, coverageIds, independentCoverage, mechanismReceipts, discoveryTasks } from "./discovery-proof.mjs";
import { architectureRequired, architectureReview } from "./architecture-evidence.mjs";
import { phaseTestingRequired } from "./phase-testing-evidence.mjs";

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
function treeEntries(revision="HEAD") {
  return git("ls-tree","-r","-z","--full-tree",revision).split("\0").filter(Boolean).map(line=>{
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
  const reviewCoverage=stage==="plan"&&select.some(e=>e.path===pathOf("design-assurance.json"))?coverageIds(JSON.parse(git("show",head+":"+pathOf("design-assurance.json")))):null;
  const digest=hash({schema:"ocelle-design-input/v1",stage,feature,sourceDigest,artifacts,upstream:remote,...(reviewCoverage?{reviewCoverage}:{})});
  return {schema:"ocelle-design-input/v1",stage,feature,head,upstream:remote,source_digest:sourceDigest,digest,files:select.map(e=>e.path),...(reviewCoverage?{reviewCoverage}:{})};
}
function analysisStatus() {
  const file=pathOf("analysis-report.md"), result=analysis(read(file),snapshot("tasks"),true);
  return {...result,file};
}
function assuranceStatus(final=false,requireEnhanced=false) {
  const file=pathOf("design-assurance.json"), assurance=json(file), status=planAssurance(assurance);
  proofInventory(assurance,specIds(read(pathOf("spec.md"))));
  const baseline=dependencies(assurance,git);
  git("merge-base","--is-ancestor",status.base,"HEAD");
  if(requireEnhanced||impactPolicy()===2)must(enhanced(assurance),"new workflow requires assurance v3 discovery and mechanism evidence");
  if(enhanced(assurance)){
    status.discovery=discoveryInventories(assurance,treeEntries(status.base).map(e=>e.path));
    status.mechanisms=mechanismInventory(assurance,[...assurance.requirementChecks.map(r=>r.id),...status.obligations]);
    status.pending.push(...status.mechanisms.pending);
    status.ready=status.pending.length===0;
  }
  if(final){
    must(treeEntries().some(e=>e.path===file&&e.regular),"design assurance must be committed as a regular file");
    must(status.ready,"design assurance has unproved high-risk assumptions: "+status.pending.join(", "));
    const tracked=new Set(treeEntries().filter(e=>e.regular).map(e=>e.path));
    const pins={};
    for(const name of ["package.json","storybook/package.json"]){
      try{const p=JSON.parse(git("show",status.base+":"+name));Object.assign(pins,p.dependencies,p.devDependencies,p.engines);}catch{}
    }
    for(const a of assurance.assumptions){
      if(a.risk!=="high"||a.probe.status!=="passed")continue;
      try{
        git("cat-file","-e",a.probe.head+"^{commit}");
        git("merge-base","--is-ancestor",a.probe.base,a.probe.head);
      }catch{throw new Error(a.id+": probe head is missing or does not descend from exact base: "+a.probe.head+"; fetch the authorized probe ref and verify the receipt");}
      verifyPassedProbe(a,{git,pins,readReceipt:name=>{const p=pathOf(name);must(tracked.has(p),"probe receipt must be a tracked regular file: "+p);return read(p);}});
    }
    if(enhanced(assurance))mechanismReceipts(assurance,name=>{const p=pathOf(name);must(tracked.has(p),"mechanism receipt must be tracked");return read(p);});
  }
  return {...status,baseline:{mode:baseline.mode,upstream:baseline.upstream.map(u=>u.id)},file};
}
function contractStatus() {
  const file=pathOf("execution-contract.json"), contract=json(file);
  must(contract.schema==="ocelle-execution-contract/v2","new execution design requires v2 contract (literal move inventory and requirement proofs)");
  must(phaseTestingRequired(contract),"new mission requires implementationTestingReview policy");
  const result=executionContract(contract,read(pathOf("spec.md")),read(pathOf("tasks.md")));
  const a=json(pathOf("design-assurance.json")), assurance=assuranceStatus(true);
  if(enhanced(a))discoveryTasks(a,contract,treeEntries(a.base).map(e=>e.path));
  return {...result,assurance:assuranceTasks(assurance,contract),file};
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
  if(impactPolicy()===2){
    must(input.reviewCoverage,"missing pinned independent discovery/mechanism coverage");
    independentCoverage(lenses.architecture.discoveryChecks,input.reviewCoverage.discovery,lenses.architecture.findings,"Andy discovery coverage");
    independentCoverage(lenses.testability.mechanismChecks,input.reviewCoverage.mechanisms,lenses.testability.findings,"Timmy mechanism coverage");
    const now=snapshot("plan",false);
    if(now.digest===input.digest)must(JSON.stringify(now.reviewCoverage)===JSON.stringify(input.reviewCoverage),"review coverage does not match candidate");
  }
  return {round,dir,input,expected,lenses,lens_digest:hash({input:input.digest,bytes})};
}
function refuteInput() {
  const r=roundInputs(), refute=read(r.dir+"/refute.md"), h=header(refute).fields;
  must(h.input_digest===r.input.digest&&h.lens_digest===r.lens_digest,"refutation does not bind to the round/lens evidence");
  return {...r,refute,refute_digest:hash(refute)};
}
// The policy is pinned by opening round 1 on this workflow. Older, already-pinned missions
// retain their historical evidence format. Removing a previously committed policy cannot opt out.
function impactPolicy(){
  const p=pathOf("reviews/plan/remediation-policy.json");
  if(!existsSync(resolve(root,p))){
    must(!git("log","-1","--format=%H","--",p).trim(),"remediation policy was removed");
    return false;
  }
  const schema=json(p).schema;
  must(["ocelle-remediation-policy/v1","ocelle-remediation-policy/v2"].includes(schema),"invalid remediation policy");
  if(schema.endsWith("/v1"))for(const commit of git("log","--format=%H","--",p).trim().split("\n").filter(Boolean)){
    let old;try{old=JSON.parse(git("show",commit+":"+p));}catch{continue;}
    must(old.schema!=="ocelle-remediation-policy/v2","enhanced remediation policy was downgraded");
  }
  return schema.endsWith("/v2")?2:1;
}
function impactPaths(stage,round,pass){
  const dir=pathOf(stage==="plan"?"reviews/plan/round-"+round:"reviews/execution");
  return {dir,before:dir+"/impact-before-"+pass+".json",report:dir+"/impact-"+pass+".json",review:dir+"/impact-review-"+pass+".json"};
}
function impactPosition(stage){
  must(["plan","execution"].includes(stage),"unknown remediation stage");
  if(stage==="plan"){
    const r=refuteInput(), pass=latest(r.dir,"verify-",".md")+1;
    return {stage,round:r.round,pass,refute:r.refute};
  }
  const round=latest(pathOf("reviews/execution"),"check-",".json")+1;
  return {stage,round,pass:round};
}
function designInventory(){
  // Preview may run while Pim is editing. Only regular current-feature files count; the
  // committed-candidate check separately enforces a clean worktree and exact scope.
  const paths=[...new Set(git("ls-files","-c","-o","--exclude-standard","-z","--",feature).split("\0").filter(Boolean))].sort();
  return paths.filter(p=>p.startsWith(feature+"/")&&!p.startsWith(pathOf("reviews/"))&&p!==pathOf("analysis-report.md")&&existsSync(resolve(root,p))).map(p=>{
    const f=resolve(root,p), info=lstatSync(f);
    must(info.isFile()&&realpathSync(f)===f&&info.size<=MAX,"invalid remediation artifact: "+p);
    return {path:p.slice(feature.length+1),sha256:createHash("sha256").update(readFileSync(f)).digest("hex")};
  });
}
function priorImpactIds(stage){
  if(stage!=="execution")return [];
  const base=pathOf("reviews/plan");
  // Carry forward all repaired plan obligations into the execution preparation; new tasks
  // must be checked against the corrected plan, including a reopened plan with stale tasks.
  return [...new Set(entries(base).filter(x=>/^round-[1-9]\d*$/.test(x)).flatMap(r=>
    entries(base+"/"+r).filter(x=>/^impact-[1-9]\d*\.json$/.test(x)).flatMap(x=>json(base+"/"+r+"/"+x).requiredIds)))].sort();
}
function impactFindings(p){
  if(p.stage==="plan"){
    const ids=tableRows(p.refute,["ID","Verdict","Kind","Decision","Reason"]).filter(x=>x[1]==="confirmed").map(x=>x[0]);
    if(p.pass>1)for(const x of json(impactPaths("plan",p.round,p.pass-1).review).checks.filter(x=>x.status==="blocking"))ids.push("impact/"+x.id);
    return [...new Set(ids)].sort();
  }
  if(p.round===1)return [];
  const dir=pathOf("reviews/execution"), n=p.round-1, ids=[];
  for(const name of ["blind","check","architecture","regression","testing"]){
    const file=dir+"/"+name+"-"+n+".json";
    for(const f of json(file).findings)ids.push(name+"/"+f.id);
  }
  const a=pathOf("analysis-report.md");
  for(const row of tableRows(read(a),["ID","Category","Severity","Location(s)","Summary","Recommendation"]))ids.push("analysis/"+row[0]);
  const prior=dir+"/impact-review-"+n+".json";
  for(const x of json(prior).checks.filter(x=>x.status==="blocking"))ids.push("impact/"+x.id);
  return [...new Set(ids)].sort();
}
function remediationStart(stage){
  must(impactPolicy(),"new remediation workflow requires pinned policy; use the original workflow for legacy missions");
  clean();
  const p=impactPosition(stage), paths=impactPaths(stage,p.round,p.pass), current=snapshot("plan");
  if(stage==="plan")must(impactFindings(p).length>0,"no confirmed findings to remediate");
  if(existsSync(resolve(root,paths.before))){
    const b=json(paths.before);validateBefore(b,stage,p.round,p.pass);
    // Never overwrite an input, including after an interrupted pass.
    return {...p,...paths,before_digest:hash(read(paths.before)),inventory:b.inventory,findingIds:b.findingIds,inheritedIds:b.inheritedIds,reused:true};
  }
  const findingIds=impactFindings(p), inherited=new Set(priorImpactIds(stage));
  if(stage==="plan"){
    const r=refuteInput();
    for(const lens of Object.values(r.lenses))for(const f of lens.findings)if(findingIds.includes(f.id))for(const id of idsIn(JSON.stringify(f)))inherited.add(id);
    if(p.pass>1)for(const id of json(impactPaths("plan",p.round,p.pass-1).report).requiredIds)inherited.add(id);
  }else if(p.round>1){
    const dir=pathOf("reviews/execution");
    for(const name of ["blind","check","architecture","regression","testing"])for(const f of json(dir+"/"+name+"-"+(p.round-1)+".json").findings)for(const id of idsIn(JSON.stringify(f)))inherited.add(id);
    for(const id of idsIn(read(pathOf("analysis-report.md"))))inherited.add(id);
  }
  const policy=impactPolicy();
  const b={schema:"ocelle-remediation-before/v"+policy,stage,round:p.round,pass:p.pass,head:current.head,source_digest:current.source_digest,inventory:designInventory(),findingIds,inheritedIds:[...inherited].sort(),...(policy===2?{populationIds:coverageIds(json(pathOf("design-assurance.json"))).discovery}:{})};
  mkdirSync(dirname(resolve(root,paths.before)),{recursive:true});
  writeFileSync(resolve(root,paths.before),JSON.stringify(b,null,2)+"\n",{flag:"wx"});
  git("add","--",paths.before);git("commit","-s","-m","docs(design): pin "+stage+" remediation "+p.round+"/"+p.pass,"--",paths.before);
  clean();
  return {...p,...paths,before_digest:hash(read(paths.before)),inventory:b.inventory,findingIds:b.findingIds,inheritedIds:b.inheritedIds,reused:false};
}
function remediationPreview(stage,round,pass){
  const paths=impactPaths(stage,round,pass), b=json(paths.before);
  validateBefore(b,stage,round,pass);
  must(impactPolicy()!==2||b.schema.endsWith("/v2"),"enhanced remediation before pin required");
  must(snapshot("plan",false).source_digest===b.source_digest,"remediation source revision changed");
  git("merge-base","--is-ancestor",b.head,"HEAD");
  const after=designInventory(), changes=delta(b.inventory,after), changed=changes.filter(x=>x.change!=="unchanged");
  must(changed.every(x=>scopePath(stage,x.path)),"remediation changes an approved/out-of-stage artifact");
  // The actual changed lines are the seed, not a model-selected list. Also inspect both old
  // and new execution contracts; a deleted dependency must not drop out of the closure.
  const patch=changed.length?git("diff","--no-ext-diff","--no-renames","--unified=0",b.head,"--",...changed.map(x=>pathOf(x.path))):"";
  const seed=new Set(b.inheritedIds);
  for(const line of patch.split("\n"))if(/^[+-](?![+-])/.test(line))for(const id of idsIn(line))seed.add(id);
  for(const x of changed.filter(x=>x.change==="added")){
    // Binary evidence is still content-bound and reviewed by path, but has no textual IDs.
    const bytes=readFileSync(resolve(root,pathOf(x.path)));
    if(!bytes.includes(0))for(const id of idsIn(bytes.toString("utf8")))seed.add(id);
  }
  let old=null,now=null;
  if(b.inventory.some(x=>x.path==="execution-contract.json"))old=JSON.parse(git("show",b.head+":"+pathOf("execution-contract.json")));
  if(after.some(x=>x.path==="execution-contract.json"))now=json(pathOf("execution-contract.json"));
  const requiredIds=relatedIds([...seed],[old,now]);
  return {...paths,stage,round,pass,before_digest:hash(read(paths.before)),after,changes,requiredIds,findingIds:b.findingIds,topics:TOPICS,...(b.schema.endsWith("/v2")?{populationIds:coverageIds(json(pathOf("design-assurance.json"))).discovery}:{ }),
    downstream:stage==="plan"&&changed.length>0&&after.some(x=>["tasks.md","execution-contract.json"].includes(x.path))?"revalidate-tasks":"none"};
}
function impactReviewInput(stage,round,pass,live=false,scope=false){
  const paths=impactPaths(stage,round,pass), b=json(paths.before), report=json(paths.report);
  validateBefore(b,stage,round,pass);
  must(impactPolicy()!==2||b.schema.endsWith("/v2"),"enhanced remediation before pin required");
  const current=live?remediationPreview(stage,round,pass):null;
  const coverage=validateImpact(b,report,hash(read(paths.before)),current);
  if(scope){
    clean();
    const allowed=new Set([paths.before,paths.report,...coverage.changed.map(pathOf)]);
    if(stage==="plan")allowed.add(paths.dir+"/fixes-"+pass+".md");
    const changed=git("log","--format=","--name-only","--no-renames","-z",b.head+"..HEAD").split("\0").map(x=>x.replace(/^\n+/,"")).filter(Boolean);
    must(changed.every(p=>allowed.has(p)),"remediation wrote outside the current pass");
    must(!git("rev-list","--merges",b.head+"..HEAD").trim(),"remediation may not merge history");
  }
  const impact_digest=hash({before:hash(read(paths.before)),report:hash(read(paths.report))});
  return {...paths,stage,round,pass,head:git("rev-parse","HEAD").trim(),impact_digest,...coverage};
}
function reviewedImpact(stage,round,pass,current=false){
  const v=impactReviewInput(stage,round,pass,false,false), b=json(v.before), report=json(v.report);
  if(current){
    // Compare the actual stage inputs without relying on pre-fold commit availability.
    // After task preparation the task artifacts are expected to evolve independently of
    // previously approved plan inputs.
    const select=x=>stage==="plan"?!["tasks.md","execution-contract.json"].includes(x.path):true;
    must(JSON.stringify(report.after.filter(select))===JSON.stringify(designInventory().filter(select)),"remediation candidate changed after independent review");
  }
  return {...validateImpactReview(json(v.review),b,report,v.impact_digest,v),...v,impact_review_digest:hash(read(v.review))};
}
function historicalPlanImpacts(){
  const base=pathOf("reviews/plan"), rounds=latest(base,"round-","");
  for(let n=1;n<=rounds;n++){
    const dir=base+"/round-"+n, confirmed=tableRows(read(dir+"/refute.md"),["ID","Verdict","Kind","Decision","Reason"]).filter(x=>x[1]==="confirmed");
    if(!confirmed.length)continue;
    const k=latest(dir,"verify-",".md");
    must(k>0,"confirmed plan round missing remediation verification");
    must(latest(dir,"impact-before-",".json")===k&&latest(dir,"impact-",".json")===k&&latest(dir,"impact-review-",".json")===k,"remediation pass evidence incomplete");
    for(let i=1;i<=k;i++){
      const v=reviewedImpact("plan",n,i);
      const saved=json(v.before).findingIds, expected=impactFindings({stage:"plan",round:n,pass:i,refute:read(dir+"/refute.md")});must(saved.length===expected.length&&expected.every(x=>saved.includes(x)),"remediation finding inventory disagrees with refutation or previous impact blockers");
      const h=header(read(dir+"/verify-"+i+".md")).fields;
      must(h.impact_digest===v.impact_digest&&h.impact_review_digest===v.impact_review_digest,"plan verification not bound to remediation");
      if(i===k)must(v.ready,"historical plan remediation impact still blocking");
    }
  }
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
  if(impactPolicy()&&status.confirmed>0){
    if(verifyNumber){
      const v=reviewedImpact("plan",r.round,verifyNumber,status.fresh&&!existsSync(resolve(root,impactPaths("plan",r.round,verifyNumber+1).before)));
      must(header(verify).fields.impact_digest===v.impact_digest&&header(verify).fields.impact_review_digest===v.impact_review_digest,"plan verification not bound to remediation");
      status.impact=v;
      if(v.blocking){status.unresolved+=v.blocking;status.mandatory_unresolved+=v.blocking;status.ready=false;status.accepted=false;}
    }
    if(existsSync(resolve(root,impactPaths("plan",r.round,verifyNumber+1).before))){
      status.ready=false;status.accepted=false;status.unresolved=Math.max(1,status.unresolved);status.mandatory_unresolved=Math.max(1,status.mandatory_unresolved);
    }
  }
  const fresh_eyes_required=status.ready&&status.confirmed>0&&!status.accepted;
  if(final){
    must(status.ready,"plan review is not ready: incomplete, stale, unresolved or undecided evidence");
    must(!fresh_eyes_required,"plan review requires a fresh-eyes round after confirmed findings; cap is not approval");
    assuranceStatus(true);
    if(impactPolicy())historicalPlanImpacts();
  }
  return {...status,fresh_eyes_required,dir:r.dir,input_digest:current.digest,refute_digest:r.refute_digest};
}
function blindReceipt(dir, round, current) {
  const file=dir+"/blind-"+round+".json", bytes=read(file), receipt=jsonText(bytes,file);
  must(receipt.schema==="ocelle-execution-review/v2"&&receipt.round===round,"invalid blind execution receipt");
  const result=executionReview(receipt,current);
  const contract=json(pathOf("execution-contract.json"));
  const expected=[...contract.requirementProofs.map(p=>p.id),...contract.assuranceTasks.map(p=>p.id)];
  must(Array.isArray(receipt.proofChecks)&&receipt.proofChecks.length===expected.length&&
    expected.every(id=>receipt.proofChecks.filter(p=>p?.id===id).length===1),"blind semantic proof inventory incomplete");
  for(const p of receipt.proofChecks){
    must(typeof p.evidence==="string"&&p.evidence.trim(),"blind semantic proof needs concrete evidence: "+p.id);
    must(["checked","unknown"].includes(p.assessment),"invalid blind proof assessment: "+p.id);
    if(p.assessment==="unknown")must(result.blockers.some(f=>f.id===p.finding&&!f.deferrable),"unknown proof must block: "+p.id);
  }
  return {file,receipt,digest:hash(bytes)};
}
function testingIds(){const c=json(pathOf("execution-contract.json"));return [...c.requirementProofs.map(p=>p.id),...c.assuranceTasks.map(p=>p.id)];}
function testingReceipt(dir,k,current){
  const file=dir+"/testing-"+k+".json";
  const receipt=json(file), result=testingReview(receipt,current,k,testingIds());
  if(impactPolicy()===2)independentCoverage(receipt.mechanismChecks,coverageIds(json(pathOf("design-assurance.json"))).mechanisms,receipt.findings,"Timmy execution mechanism coverage");
  return {...result,file};
}
function baselineStatus(final=false){
  const d=dependencies(json(pathOf("design-assurance.json")),git);
  if(d.mode==="independent")return {applicable:false,ready:true};
  const dir=pathOf("reviews/execution"), n=latest(dir,"baseline-reconciliation-",".json") || 1;
  const file=dir+"/baseline-reconciliation-"+n+".json", approvalFile=dir+"/baseline-approval-"+n+".json";
  try{const current=snapshot("execution");return {...reconciliation(d,json(file),json(approvalFile),{git,snapshot:current,receiptDigest:hash(read(file))}),file,approvalFile};}
  catch(e){if(final)throw e;return {applicable:true,ready:false,reason:e.message,file,approvalFile};}
}
function executionStatus(final=false) {
  const contract=contractStatus(), a=analysisStatus(), dir=pathOf("reviews/execution"), k=latest(dir,"check-",".json");
  must(k>0,"independent execution review missing");
  const file=dir+"/check-"+k+".json", current=snapshot("execution"), receipt=json(file);
  must(receipt.schema==="ocelle-execution-review/v2"&&receipt.round===k,"new execution design requires v2 numbered review");
  const result=executionReview(receipt,current);
  const blind=blindReceipt(dir,k,snapshot("tasks"));
  must(latest(dir,"blind-",".json")===k,"blind and execution review rounds disagree");
  must(receipt.blind_digest===blind.digest,"reconciliation must bind exact independent blind receipt");
  for(const f of blind.receipt.findings)
    must(receipt.findings.some(r=>JSON.stringify(r)===JSON.stringify(f)),"reconciliation omitted or altered blind finding: "+f.id);
  must(architectureRequired(json(pathOf("execution-contract.json"))),"new mission requires architectureReview policy");
  const architectureFile=dir+"/architecture-"+k+".json";
  const architecture=architectureReview(read(architectureFile),{stage:"execution",round:k,input_digest:current.digest,strict:true});
  must(latest(dir,"architecture-",".json")===k,"architecture and execution review rounds disagree");
  const regressionFile=dir+"/regression-"+k+".json";
  const regression=regressionReview(json(regressionFile),current,k,true);
  must(latest(dir,"regression-",".json")===k,"regression and execution review rounds disagree");
  const testing=testingReceipt(dir,k,current);
  must(latest(dir,"testing-",".json")===k,"testing and execution review rounds disagree");
  const blockers=[...result.blockers,...architecture.blockers,...regression.blockers,...testing.blockers];
  const analysisBlocking=a.critical+a.high+a.medium+a.mandatory_low+(a.coverage<100?1:0);
  const deferralFile=dir+"/deferral-"+k+".json";
  const expected={round:k,input_digest:current.digest,receipts:{blind:blind.digest,execution:hash(read(file)),
    architecture:hash(read(architectureFile)),regression:hash(read(regressionFile)),testing:hash(read(testing.file))}};
  const deferred=executionDeferrals(existsSync(resolve(root,deferralFile))?json(deferralFile):null,expected,blockers);
  const active=blockers.filter(f=>!deferred.includes(f.id));
  const impact=impactPolicy()?reviewedImpact("execution",k,k,true):null;
  if(impact)must(receipt.impact_digest===impact.impact_digest&&receipt.impact_review_digest===impact.impact_review_digest,"execution reconciliation not bound to remediation");
  const blocking=active.length+analysisBlocking+(impact?.blocking??0);
  const operator_required=result.operator_required+architecture.operator_required+regression.operator_required+testing.operator_required;
  const status={...result,check:k,file,contract,analysis:a,blind:{file:blind.file,digest:blind.digest},
    architecture:{...architecture,file:architectureFile},regression:{...regression,file:regressionFile},testing,baseline:baselineStatus(),
    blocking,operator_required,impact,blockers:active,deferrable:active.filter(f=>f.deferrable),
    can_defer:blocking>0&&!(impact?.blocking)&&analysisBlocking===0&&operator_required===0&&active.every(f=>f.deferrable),
    deferred,deferral_file:deferralFile,deferral_input:expected,ready:blocking===0&&operator_required===0};
  if(final){
    planStatus(true);
    if(impactPolicy()){
      must(latest(dir,"impact-before-",".json")===k&&latest(dir,"impact-",".json")===k&&latest(dir,"impact-review-",".json")===k,"execution remediation pass evidence incomplete");
      for(let n=1;n<k;n++){
        const prior=reviewedImpact("execution",n,n), old=json(dir+"/check-"+n+".json");
        must(old.impact_digest===prior.impact_digest&&old.impact_review_digest===prior.impact_review_digest,"historical execution impact binding missing");
      }
    }
    must(status.ready,"execution design is not ready: resolve mandatory, critical/high/medium findings and operator decisions; regenerate and re-review");
  }
  return status;
}
function main() {
  switch(mode){
    case "snapshot": return snapshot(argument);
    case "remediation-start": return remediationStart(argument);
    case "remediation-preview": {const p=impactPosition(argument);return remediationPreview(p.stage,p.round,p.pass);}
    case "remediation-candidate": {
      const p=impactPosition(argument);return impactReviewInput(p.stage,p.round,p.pass,true,p.stage==="plan"||!existsSync(resolve(root,pathOf("reviews/execution/blind-"+p.round+".json"))));
    }
    case "contract": return contractStatus();
    case "assurance": return assuranceStatus(argument==="--final",argument==="--require-v3");
    case "discovery-preview": {
      const a=json(pathOf("design-assurance.json"));
      must(enhanced(a),"discovery preview requires assurance v3 draft");
      must(/^[0-9a-f]{40}$/.test(a.base),"invalid discovery base");
      git("merge-base","--is-ancestor",a.base,"HEAD");
      const paths=treeEntries(a.base).map(e=>e.path);
      return {base:a.base,populations:a.discoveryInventories.map(p=>({id:p.id,paths:selectPaths(p.selectors,paths)}))};
    }
    case "spec-status": return specStatus();
    case "analysis-status": return analysisStatus();
    case "round-input": {
      const r=roundInputs();
      must(snapshotBeforeReview(r.input),"plan changed since round opened");
      return {round:r.round,dir:r.dir,input_digest:r.input.digest,lens_digest:r.lens_digest};
    }
    case "verify-input": {
      const r=refuteInput(), current=snapshot("plan");
      const impact=impactPolicy()?impactReviewInput("plan",r.round,latest(r.dir,"verify-",".md")+1,true,true):null;
      return {round:r.round,dir:r.dir,input_digest:current.digest,refute_digest:r.refute_digest,head:current.head,impact};
    }
    case "plan-status": return planStatus(argument==="--final");
    case "blind-input": {
      contractStatus();
      const current=snapshot("tasks"), dir=pathOf("reviews/execution"), round=latest(dir,"check-",".json")+1;
      const file=dir+"/blind-"+round+".json", reused=existsSync(resolve(root,file));
      if(impactPolicy())impactReviewInput("execution",round,round,true,!reused);
      if(reused)blindReceipt(dir,round,current);
      else {
        must(!["architecture-","regression-","testing-"].some(prefix=>existsSync(resolve(root,dir+"/"+prefix+round+".json"))),
          "blind review must precede specialist receipts");
      }
      return {round,head:current.head,input_digest:current.digest,file,reused,...(reused?{receipt_digest:hash(read(file))}:{})};
    }
    case "architecture-input": {
      const current=snapshot("execution"), dir=pathOf("reviews/execution"), round=latest(dir,"check-",".json")+1;
      must(architectureRequired(json(pathOf("execution-contract.json"))),"new mission requires architectureReview policy");
      blindReceipt(dir,round,snapshot("tasks"));
      const file=dir+"/architecture-"+round+".json";
      const reused=existsSync(resolve(root,file));
      if(reused)architectureReview(read(file),{stage:"execution",round,input_digest:current.digest,strict:true});
      return {stage:"execution",round,head:current.head,input_digest:current.digest,file,reused};
    }
    case "regression-input": {
      const current=snapshot("execution"), dir=pathOf("reviews/execution"), round=latest(dir,"check-",".json")+1;
      blindReceipt(dir,round,snapshot("tasks"));
      const file=dir+"/regression-"+round+".json", reused=existsSync(resolve(root,file));
      if(reused)regressionReview(json(file),current,round,true);
      return {round,head:current.head,input_digest:current.digest,file,reused};
    }
    case "testing-input": {
      const current=snapshot("execution"), dir=pathOf("reviews/execution"), round=latest(dir,"check-",".json")+1;
      blindReceipt(dir,round,snapshot("tasks"));
      const file=dir+"/testing-"+round+".json", reused=existsSync(resolve(root,file));
      if(reused)testingReceipt(dir,round,current);
      return {round,head:current.head,input_digest:current.digest,file,reused,proofIds:testingIds(),...(impactPolicy()===2?{mechanismIds:coverageIds(json(pathOf("design-assurance.json"))).mechanisms}:{})};
    }
    case "baseline-status": return baselineStatus(argument==="--final");
    case "baseline-input": {
      executionStatus(true);
      const current=snapshot("execution");
      const dir=pathOf("reviews/execution"), round=latest(dir,"baseline-reconciliation-",".json")+1;
      return {head:current.head,input_digest:current.digest,round,dependencies:dependencies(json(pathOf("design-assurance.json")),git),file:dir+"/baseline-reconciliation-"+round+".json",approvalFile:dir+"/baseline-approval-"+round+".json"};
    }
    case "execution-status": return executionStatus(argument==="--final");
    case "entry": {
      if(feature.startsWith("ops/"))return {applicable:false,reason:"bounded op; existing op approval applies"};
      const started=entries(pathOf("reviews")).some(name=>/^phase-\d+$/.test(name)&&existsSync(resolve(root,pathOf("reviews/"+name+"/base.sha"))));
      if(started)return {applicable:false,reason:"implementation already started; existing phase review applies"};
      const design=executionStatus(true);
      return {...design,baseline:baselineStatus(true),applicable:true};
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
  const now=snapshot("plan",false);
  return now.digest===input.digest&&JSON.stringify(now.reviewCoverage)===JSON.stringify(input.reviewCoverage);
}
try { console.log(JSON.stringify(main())); }
catch(error) { console.error("design-evidence: "+(error instanceof Error?error.message:String(error)));process.exitCode=2; }
