// Structural coverage of remediation, separate from the independent judgement of correctness.
import { createHash } from "node:crypto";
export const digest = value => createHash("sha256").update(typeof value==="string"?value:JSON.stringify(value)).digest("hex");
export const TOPICS = ["requirements","contracts-and-consumers","ownership-and-sequencing","verification-and-negative-controls","research-and-probes","downstream-and-baseline"];
const must=(ok,msg)=>{if(!ok)throw new Error("remediation impact: "+msg);};
const text=(v,label)=>{must(typeof v==="string"&&v.trim().length>0,label+" needs concrete evidence");return v;};
const array=(v,label)=>{must(Array.isArray(v),label+" must be an array");return v;};
const obj=(v,label)=>{must(v&&typeof v==="object"&&!Array.isArray(v),label+" must be an object");return v;};
const exact=(actual,expected,label)=>{
  must(new Set(actual).size===actual.length&&actual.length===expected.length&&actual.every(x=>expected.includes(x)),label+" inventory mismatch");
};
const pathOk=p=>typeof p==="string"&&p.length>0&&!p.startsWith("/")&&!p.startsWith("reviews/")&&!/[\x00-\x1f\\]/.test(p)&&p.split("/").every(x=>x&&x!=="."&&x!=="..");
const hex=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
export const idsIn=s=>[...new Set(s.match(/\b(?:(?:FR|SC|INV|IMP|RISK)-\d+|T\d+[A-Za-z0-9-]*)\b/g)??[])].sort();
export const scopePath=(stage,p)=>stage==="execution"?["tasks.md","execution-contract.json"].includes(p):!["tasks.md","execution-contract.json","analysis-report.md","triage.ref"].includes(p);

export function inventory(value,label){
  array(value,label);const paths=[];
  for(const x of value){obj(x,label);must(pathOk(x.path)&&hex(x.sha256),label+" invalid file or digest");paths.push(x.path);}
  exact(paths,[...new Set(paths)],label);must(paths.join("\0")===[...paths].sort().join("\0"),label+" must be sorted");
  return value;
}
export function delta(before,after){
  const a=new Map(inventory(before,"before").map(x=>[x.path,x.sha256]));
  const b=new Map(inventory(after,"after").map(x=>[x.path,x.sha256]));
  return [...new Set([...a.keys(),...b.keys()])].sort().map(path=>({path,change:!a.has(path)?"added":!b.has(path)?"removed":a.get(path)===b.get(path)?"unchanged":"modified"}));
}
// Conservatively add dependency descendants, direct prerequisites and proof/assurance owners
// from BOTH contracts. Deleted prerequisites/owners cannot disappear from the inventory.
export function relatedIds(seed,contracts){
  const ids=new Set(seed), taskIds=new Set(), maps=[];
  for(const c of contracts.filter(Boolean)){
    const tasks=Array.isArray(c.tasks)?c.tasks:[];
    const proofs=[...(Array.isArray(c.requirementProofs)?c.requirementProofs:[]),...(Array.isArray(c.assuranceTasks)?c.assuranceTasks:[])];
    maps.push({tasks,proofs});
  }
  for(const id of ids)if(/^T\d/.test(id))taskIds.add(id);
  // Fixed point for transitive downstream tasks and linked requirement mappings.
  let size=-1;
  while(size!==ids.size+taskIds.size){
    size=ids.size+taskIds.size;
    for(const {tasks,proofs} of maps){
      for(const p of proofs){
        const owners=[p.owner,...(Array.isArray(p.verify)?p.verify:[p.verify])].filter(x=>typeof x==="string");
        if(ids.has(p.id)||owners.some(x=>taskIds.has(x))){
          if(typeof p.id==="string")ids.add(p.id);
          for(const x of owners)taskIds.add(x);
        }
      }
      for(const t of tasks){
        const deps=Array.isArray(t.dependsOn)?t.dependsOn:[];
        if(deps.some(x=>taskIds.has(x)))taskIds.add(t.id);
        if(taskIds.has(t.id))for(const x of t.covers??[])ids.add(x);
        if((t.covers??[]).some(x=>ids.has(x)))taskIds.add(t.id);
      }
    }
  }
  // Also inspect immediate prerequisites of the connected tasks; don't turn their other
  // unrelated dependants into new roots solely because a shared prerequisite exists.
  for(const {tasks} of maps)for(const t of tasks)if(taskIds.has(t.id))for(const x of t.dependsOn??[])ids.add(x);
  return [...new Set([...ids,...taskIds])].sort();
}
export function validateBefore(b,stage,round,pass){
  obj(b,"before");must(["ocelle-remediation-before/v1","ocelle-remediation-before/v2"].includes(b.schema)&&b.stage===stage&&b.round===round&&b.pass===pass,"invalid before identity");
  must(/^[0-9a-f]{40}$/.test(b.head)&&hex(b.source_digest),"invalid before head/source pin");
  inventory(b.inventory,"before");array(b.findingIds,"finding IDs");exact(b.findingIds,[...new Set(b.findingIds)],"finding IDs");
  for(const id of b.findingIds)text(id,"finding id");
  array(b.inheritedIds,"inherited IDs");exact(b.inheritedIds,[...new Set(b.inheritedIds)],"inherited IDs");
  if(b.schema.endsWith("/v2")){array(b.populationIds,"before population IDs");exact(b.populationIds,[...new Set(b.populationIds)],"before population IDs");must(b.populationIds.length>0&&b.populationIds.every(id=>/^POP-\d+$/.test(id)),"invalid before population inventory");}
}
export function validateImpact(b,report,beforeDigest,candidate=null){
  obj(report,"impact");must(report.schema===b.schema.replace("before","impact")&&report.stage===b.stage&&report.round===b.round&&report.pass===b.pass&&report.before_digest===beforeDigest,"stale or wrong impact input");
  const after=inventory(report.after,"after");
  const d=delta(b.inventory,after), changed=d.filter(x=>x.change!=="unchanged");
  must(changed.every(x=>scopePath(b.stage,x.path)),"out-of-stage artifact changed");
  array(report.requiredIds,"required IDs");exact(report.requiredIds,[...new Set(report.requiredIds)],"required IDs");
  must(b.inheritedIds.every(x=>report.requiredIds.includes(x)),"inherited plan obligation omitted");
  if(candidate){
    must(JSON.stringify(after)===JSON.stringify(candidate.after),"candidate file inventory stale or incomplete");
    exact(report.requiredIds,candidate.requiredIds,"derived affected IDs");
  }
  exact(array(report.files,"file checks").map(x=>x.path),d.map(x=>x.path),"file checks");
  for(const f of report.files){const row=d.find(x=>x.path===f.path);must(f.change===row.change,"wrong file disposition: "+f.path);text(f.evidence,"file "+f.path);}
  exact(array(report.findings,"findings").map(x=>x.id),b.findingIds,"finding");
  for(const f of report.findings){
    text(f.rootCause,"root cause "+f.id);text(f.resolution,"resolution "+f.id);text(f.evidence,"finding "+f.id);
    must(["repaired","no-change","unresolved","reopen"].includes(f.status),"invalid finding disposition");
    array(f.files,"finding files");must(f.files.length>0&&f.files.every(x=>d.some(y=>y.path===x)),"finding missing affected files: "+f.id);
    array(f.obligations,"finding obligations");must(f.obligations.every(x=>report.requiredIds.includes(x)),"unknown finding obligation");
  }
  exact(array(report.obligations,"obligations").map(x=>x.id),report.requiredIds,"obligation checks");
  for(const x of report.obligations)text(x.evidence,"obligation "+x.id);
  exact(array(report.topics,"topics").map(x=>x.id),TOPICS,"topic");
  for(const t of report.topics)text(t.evidence,"topic "+t.id);
  // If a plan repair occurs after tasks already exist, they are historical downstream artifacts.
  // Never edit them in a plan fix; require fresh execution preparation against the repaired plan.
  const downstream=b.stage==="plan"&&changed.length>0&&after.some(x=>["tasks.md","execution-contract.json"].includes(x.path));
  must(report.downstream===(downstream?"revalidate-tasks":"none"),"downstream reconciliation disposition incorrect");
  const classes=b.schema.endsWith("/v2")?classSearches(b,report,d,candidate):{keys:[],unresolved:[]};
  const keys=[...classes.keys,...d.map(x=>"file:"+x.path),...report.requiredIds.map(x=>"id:"+x),...b.findingIds.map(x=>"finding:"+x),...TOPICS.map(x=>"topic:"+x)];
  return {keys,changed:changed.map(x=>x.path),downstream,unresolvedClasses:classes.unresolved,unresolved:report.findings.filter(x=>["unresolved","reopen"].includes(x.status)).map(x=>x.id)};
}
// Group equivalent findings, but require every finding to belong to exactly one actual
// defect-class investigation. The independent reviewer checks scope and sibling closures.
function classSearches(b,r,files,candidate){
  const pop=array(r.populationIds,"after population IDs");
  exact(pop,[...new Set(pop)],"after population IDs");must(pop.length>0&&pop.every(id=>/^POP-\d+$/.test(id)),"invalid after population inventory");
  if(candidate)exact(pop,candidate.populationIds,"current discovery populations");
  const valid=new Set([...b.populationIds,...pop]);
  const rows=array(r.classSearches,"defect-class searches");
  exact(rows.flatMap(x=>array(x.findingIds,"class finding IDs")),b.findingIds,"defect-class finding coverage");
  exact(rows.map(x=>x.id),[...new Set(rows.map(x=>x.id))],"class IDs");
  for(const x of rows){
    must(/^CLASS-\d+$/.test(x.id)&&x.findingIds.length>0,"invalid defect class identity");
    for(const k of ["defect","method","scopeRationale","counterexample","result","limits"])text(x[k],x.id+" "+k);
    must(["repository","design-only"].includes(x.scope),"invalid defect class scope");
    const a=array(x.artifacts,"class artifacts");must(a.length>0&&a.every(p=>files.some(f=>f.path===p)),"class missing actual design artifacts");
    const scans=array(x.populations,"class populations");
    exact(scans.map(s=>s.id),[...new Set(scans.map(s=>s.id))],"class populations");
    must(scans.every(s=>valid.has(s.id)),"class uses unknown discovery population");
    must(x.scope!=="repository"||scans.length>0,"repository class requires population search");
    for(const s of scans)for(const k of ["method","result","evidence"])text(s[k],x.id+" "+s.id+" "+k);
    must(["closed","unresolved","reopen"].includes(x.status),"invalid defect class disposition");
    const siblings=array(x.siblings,"sibling instances");exact(siblings.map(s=>s.location),[...new Set(siblings.map(s=>s.location))],"sibling locations");
    for(const s of siblings){
      for(const k of ["location","evidence","resolution"])text(s[k],x.id+" sibling "+k);
      must(["repaired","no-change","unresolved","reopen"].includes(s.status),"invalid sibling disposition");
    }
    must(x.status!=="closed"||siblings.every(s=>["repaired","no-change"].includes(s.status)),"closed defect class contains unresolved sibling");
  }
  return {keys:rows.map(x=>"class:"+x.id),unresolved:rows.filter(x=>x.status!=="closed").map(x=>x.id)};
}
export function validateImpactReview(r,b,report,expectedDigest,coverage){
  obj(r,"independent review");
  must(r.schema==="ocelle-remediation-review/v1"&&r.reviewer==="verifier-vera"&&r.complete===true&&r.stage===b.stage&&r.round===b.round&&r.pass===b.pass&&r.impact_digest===expectedDigest,"missing/stale independent closure review");
  exact(array(r.checks,"independent checks").map(x=>x.id),coverage.keys,"independent checks");
  for(const x of r.checks){
    must(["checked","blocking"].includes(x.status),"invalid independent check status");text(x.evidence,"independent "+x.id);
    if(x.status==="blocking")text(x.remedy,"blocking remedy "+x.id);
  }
  const blockers=r.checks.filter(x=>x.status==="blocking");
  // A planner cannot declare unresolved/reopen and have it silently vanish in verification.
  for(const id of coverage.unresolved)must(blockers.some(x=>x.id==="finding:"+id),"unresolved finding must block: "+id);
  for(const id of coverage.unresolvedClasses??[])must(blockers.some(x=>x.id==="class:"+id),"unresolved defect class must block: "+id);
  return {blocking:blockers.length,blockers,ready:blockers.length===0};
}
