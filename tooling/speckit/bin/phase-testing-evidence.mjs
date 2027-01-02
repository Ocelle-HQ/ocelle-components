// Independent implementation test assurance. The machine verifies evidence structure and binding;
// Timmy and Renata independently verify the semantic contract and actual observations.
import { execFileSync } from "node:child_process";
import { existsSync, lstatSync, readFileSync, readdirSync, realpathSync } from "node:fs";
import { relative, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { architectureDigest, architectureJson, sameArchitectureContent } from "./architecture-evidence.mjs";

const need=(ok,msg)=>{if(!ok)throw new Error("phase testing: "+msg);};
const text=v=>typeof v==="string"&&v.trim().length>0;
const sha=v=>typeof v==="string"&&/^[a-f0-9]{40,64}$/.test(v)&&[40,64].includes(v.length);
const list=(v,label)=>{need(Array.isArray(v),label+" must be an array");return v;};
const unique=(v,label)=>{need(new Set(v).size===v.length,label+" contains duplicates");return v;};
const exact=(actual,expected,label)=>{unique(actual,label);need(actual.length===expected.length&&actual.every(x=>expected.includes(x)),label+" inventory mismatch");};

export function phaseTestingRequired(contract){
  if(contract?.implementationTestingReview===undefined)return false;
  need(contract.implementationTestingReview==="required"&&contract.schema==="ocelle-execution-contract/v2","invalid implementation testing policy");
  return true;
}

// The approved task schedule determines the inventory, not the tests the implementer happened to add.
// Include owner and verification phases, all task coverage and the checkpoint itself.
export function phaseTestingIds(contract,phase){
  const tasks=list(contract.tasks,"tasks"), active=tasks.filter(t=>t.phase===phase);
  need(active.length>0,"unknown phase");
  const ids=new Set(active.map(t=>t.id)), taskIds=new Set(ids);
  for(const t of active)for(const id of list(t.covers,"task coverage"))ids.add(id);
  for(const p of list(contract.requirementProofs,"requirement proofs")){
    if(taskIds.has(p.owner)||taskIds.has(p.verify))ids.add(p.id);
  }
  for(const p of list(contract.assuranceTasks,"assurance mappings")){
    if(taskIds.has(p.owner)||list(p.verify,"verification tasks").some(id=>taskIds.has(id)))ids.add(p.id);
  }
  const checkpoint=list(contract.checkpoints,"checkpoints").filter(c=>c.after===active.at(-1).id);
  need(checkpoint.length===1,"required phase checkpoint missing");
  ids.add("checkpoint:"+checkpoint[0].after);
  return [...ids].sort();
}

export function previousTesting(bytes,phase,round){
  if(round===1){need(bytes===null,"unexpected previous phase testing receipt");return {digest:null,ids:[]};}
  need(typeof bytes==="string","previous phase testing receipt missing");
  const r=architectureJson(bytes);
  need(r.schema==="ocelle-phase-testing-review/v1"&&r.reviewer==="tester-timmy"&&r.complete===true&&r.phase===phase&&r.round===round-1,"invalid previous phase testing receipt");
  const ids=list(r.findings,"previous findings").filter(f=>f.severity==="blocking").map(f=>f.id);
  return {digest:architectureDigest(bytes),ids:unique(ids,"previous blocker IDs")};
}

// Landing can insert an explicit human change-request round. It is not a Timmy review;
// reconcile the latest actual independent round, and never skip a missing Renata-bound receipt.
export function priorPhaseTesting(read,phase,round){
  for(let n=round-1;n>=1;n--){
    const review=read("round-"+n+".md");
    need(typeof review==="string","previous review round missing");
    const header=/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(review)?.[1]??"";
    const field=key=>{
      const matches=[...header.matchAll(new RegExp("^"+key+":\\s*(.*?)\\s*$","gm"))];
      need(matches.length<=1,"duplicate review field "+key);
      return matches[0]?.[1]?.replace(/^"(.*)"$/,"$1");
    };
    if(/^human:[A-Za-z0-9._-]+(?: |$)/.test(field("reviewer")??"")&&field("verdict")==="changes_requested"){
      need(read("phase-testing-"+n+".json")===null,"unexpected testing receipt on operator round");
      continue;
    }
    need(field("reviewer")==="reviewer-renata","previous reviewer identity missing");
    const previous=previousTesting(read("phase-testing-"+n+".json"),phase,n+1);
    need(field("phase_testing_digest")===previous.digest,"previous verdict not bound to testing receipt");
    return previous;
  }
  return previousTesting(null,phase,1);
}

export function phaseTestingReview(bytes,expected,sameContent=(a,b)=>a===b){
  const r=architectureJson(bytes);
  need(r.schema==="ocelle-phase-testing-review/v1"&&r.reviewer==="tester-timmy"&&r.complete===true,"missing, incomplete or wrong reviewer");
  need(r.phase===expected.phase&&r.round===expected.round,"phase or round mismatch");
  need(sha(r.base)&&sha(r.head)&&sameContent(r.base,expected.base)&&sameContent(r.head,expected.head),"stale phase candidate or base");
  need(r.previous_digest===expected.previous.digest,"previous receipt digest mismatch");
  const ids=expected.proofIds, findings=list(r.findings,"findings"), controls=list(r.controls,"controls");
  unique(findings.map(f=>f.id),"finding IDs");
  unique(controls.map(c=>c.id),"control IDs");
  for(const f of findings){
    need(/^PHASE-TEST-\d+$/.test(f.id)&&["blocking","note"].includes(f.severity)&&["remediate","operator"].includes(f.route)
      &&[f.claim,f.evidence,f.remedy].every(text),"invalid finding");
    need(f.route!=="operator"||f.severity==="blocking","design decision must block");
  }
  const blocking=findings.filter(f=>f.severity==="blocking");
  const covered=new Set();
  for(const c of controls){
    need(/^CONTROL-\d+$/.test(c.id)&&text(c.citation)&&text(c.scope),"control must cite approved contract and scope");
    const refs=unique(list(c.covers,"control coverage"),"control coverage");
    need(refs.length>0&&refs.every(i=>ids.includes(i)),"unknown or empty control coverage");
    for(const i of refs)covered.add(i);
    for(const k of ["positive","negative"]){
      const o=c[k];
      need(o&&[o.input,o.expected,o.actual,o.command,o.output,o.environment].every(text),"missing "+k+" control evidence: "+c.id);
      need(["matched","mismatch","unknown"].includes(o.status),"invalid control result");
      if(o.status!=="unknown"){
        need(["local","ci"].includes(o.mode)&&Number.isSafeInteger(o.exitCode)&&o.exitCode>=0&&o.exitCode<=255,"observed control requires execution and exit code");
        if(o.mode==="ci")need(/^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/actions\/runs\/\d+$/.test(o.run)&&sha(o.testedRevision)&&text(o.candidateProof),"CI control lacks bound run, tested revision or candidate proof");
      }
      if(o.status!=="matched")need(blocking.some(f=>f.id===o.finding),"failed or unknown control requires a blocking finding: "+c.id);
    }
    need(c.positive.input!==c.negative.input,"negative control must distinguish a different input or deliberate violation");
  }
  exact([...covered],ids,"phase contract proof");
  const prior=list(r.previous,"previous findings");
  exact(prior.map(p=>p.id),expected.previous.ids,"previous blocking finding");
  for(const p of prior){
    need(["resolved","unresolved"].includes(p.status)&&text(p.evidence),"missing prior finding disposition");
    if(p.status==="unresolved")need(blocking.some(f=>f.id===p.finding),"unresolved prior blocker cannot be dropped");
  }
  return {ready:blocking.length===0,blocking:blocking.length,operator_required:blocking.filter(f=>f.route==="operator").length,
    findings,controls:controls.length,digest:architectureDigest(bytes)};
}

function cli(mode,rawFeature,rawPhase,priorHead){
  const root=execFileSync("git",["rev-parse","--show-toplevel"],{encoding:"utf8"}).trim();
  const git=(...args)=>execFileSync("git",args,{cwd:root,encoding:"utf8",stdio:["ignore","pipe","pipe"],maxBuffer:64*1024*1024});
  const feature=relative(root,resolve(root,rawFeature??"")).split(sep).join("/");
  need(/^(specs|ops)\/[0-9]+-[a-z0-9-]+$/.test(feature),"invalid feature path");
  const read=p=>{
    const f=resolve(root,p);if(!existsSync(f))return null;
    need(realpathSync(f)===f&&lstatSync(f).isFile()&&lstatSync(f).size<=64*1024*1024,"invalid file "+p);
    return readFileSync(f,"utf8");
  };
  const clean=()=>need(!git("status","--porcelain","--untracked-files=normal").trim(),"clean committed candidate required");
  const contract=read(feature+"/execution-contract.json");
  const c=contract===null?null:architectureJson(contract);
  const applicable=feature.startsWith("specs/")&&phaseTestingRequired(c);
  if(mode==="required"||!applicable)return {applicable};
  need(["input","status","check"].includes(mode),"unknown command");
  need(/^[1-9]\d*$/.test(rawPhase??"")&&Number.isSafeInteger(Number(rawPhase)),"invalid phase");
  const phase=Number(rawPhase), proofIds=phaseTestingIds(c,phase), head=git("rev-parse","HEAD").trim();
  const dir=feature+"/reviews/phase-"+phase, folder=resolve(root,dir);
  need(existsSync(folder)&&realpathSync(folder)===folder&&lstatSync(folder).isDirectory(),"phase directory missing");
  const rounds=readdirSync(folder).map(p=>/^round-([1-9]\d*)\.md$/.exec(p)).filter(Boolean).map(m=>Number(m[1])).sort((a,b)=>a-b);
  need(rounds.every((n,i)=>n===i+1),"incomplete review round series");
  const round=(rounds.at(-1)??0)+1;
  const base=read(dir+"/base.sha")?.trim();
  need(sha(base),"phase base missing");
  // Use the approved first phase baseline; contract/status must not be changed by review or implementation.
  const first=read(feature+"/reviews/phase-1/base.sha")?.trim();
  need(sha(first),"first phase base missing");
  need(git("diff","--name-only",first,head,"--",feature+"/contracts/").trim()==="","approved contract drift; reopen design");
  for(const name of ["execution-contract.json","spec.md","plan.md","design-assurance.json","tasks.md"]){
    const pinned=git("show",first+":"+feature+"/"+name), current=read(feature+"/"+name);
    const normalize=v=>v.replace(/^(\s*- \[)[ xX](\] T\d+)/gm,"$1 $2");
    need(current!==null&&(name==="tasks.md"?normalize(current)===normalize(pinned):current===pinned),"approved design drift: "+name);
  }
  const file=dir+"/phase-testing-"+round+".json";
  const previous=priorPhaseTesting(name=>read(dir+"/"+name),phase,round);
  const expected={phase,round,head,base,proofIds,previous};
  const bytes=read(file);
  if(mode==="input"){
    clean();
    if(bytes===null)return {applicable,...expected,file,reused:false};
  }
  need(bytes!==null&&git("show","HEAD:"+file)===bytes,"receipt missing or uncommitted");
  const status=phaseTestingReview(bytes,expected,(a,b)=>sameArchitectureContent(git,feature,a,b));
  if(mode==="check"){
    clean();need(sha(priorHead),"prior HEAD required");
    if(head===priorHead)need(git("show",priorHead+":"+file)===bytes,"reused receipt missing");
    else {
      need(git("rev-parse","HEAD^").trim()===priorHead,"review must add exactly one commit");
      need(git("log","-1","--format=%B").includes("Signed-off-by:"),"review commit needs signoff");
      need(git("diff","--name-status","--no-renames",priorHead,"HEAD").trim()==="A\t"+file,"review may only add its exact receipt");
    }
  }
  need(status.operator_required===0,"operator design decision required: "+file);
  return {applicable,...expected,file,...status,...(mode==="input"?{reused:true}:{})};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  try{console.log(JSON.stringify(cli(process.argv[2],process.argv[3],process.argv[4],process.argv[5])));}
  catch(e){console.error(e.message);process.exitCode=2;}
}
