// Offline validation: recorded observations and real Git objects, not a claim of hosted authenticity.
import { createHash } from "node:crypto";
const need=(ok,msg)=>{if(!ok)throw new Error("probe integrity: "+msg);};
const text=x=>typeof x==="string"&&x.trim().length>0;
const sha=x=>typeof x==="string"&&/^[0-9a-f]{40}$/.test(x);
const digest=x=>createHash("sha256").update(x).digest("hex");
export function proofInventory(data, requirements) {
  need(["ocelle-design-assurance/v2","ocelle-design-assurance/v3"].includes(data.schema),"new design requires assurance v2 or v3");
  const rows=data.requirementChecks;
  need(Array.isArray(rows)&&rows.length===requirements.length&&requirements.every(id=>rows.filter(r=>r?.id===id).length===1),"exact FR/SC verification inventory required");
  for(const row of rows)for(const k of ["behavior","positive","negative","scope","source"])
    need(text(row[k]),row.id+": missing "+k);
}
export function riskIntegrity(a) {
  const p=a.probe;
  need(["isolated-mechanism","repository-integration"].includes(a.kind),a.id+": risk kind required");
  need(["positive","negative"].includes(a.claimKind),a.id+": claim kind required");
  if(a.claimKind==="negative"){
    need(Array.isArray(a.alternatives)&&a.alternatives.length>0&&new Set(a.alternatives.map(x=>x?.approach)).size===a.alternatives.length,a.id+": bounded alternative inventory required");
    for(const x of a.alternatives){
      need(text(x.approach)&&text(x.evidence)&&["tested-rejected","source-excluded","untried"].includes(x.result),a.id+": invalid alternative disposition");
      if(a.risk==="high"&&p?.status==="passed")need(x.result!=="untried",a.id+": untried alternative cannot support passed negative claim");
    }
    need(text(a.claimScope),a.id+": bounded negative claim scope required");
  }
  if(a.risk!=="high"||p?.status!=="passed")return;
  need(a.kind!=="repository-integration"||p.mode==="ci",a.id+": repository integration requires isolated CI");
  need(["baseline","changed-tree"].includes(p.subject),a.id+": identify actual probe subject");
  need((p.subject==="changed-tree")===(p.head!==p.base),a.id+": modified probe must pin a committed changed tree; baseline subject must equal base");
  need(text(p.limits)&&text(p.assertion),a.id+": explicit limitations and observed assertion required");
  need(typeof p.receipt==="string"&&/^contracts\/probe-evidence\/[a-zA-Z0-9][a-zA-Z0-9._/-]*\.md$/.test(p.receipt)&&!p.receipt.split("/").some(x=>x===".."||x==="."||x===""),a.id+": tracked raw receipt path required");
  need(typeof p.receiptDigest==="string"&&/^[0-9a-f]{64}$/.test(p.receiptDigest),a.id+": receipt SHA-256 required");
  need(p.versions&&typeof p.versions==="object"&&!Array.isArray(p.versions)&&text(p.versions.node),a.id+": actual runtime versions required");
  if(p.mode==="ci"){
    need(text(p.versions.pnpm),a.id+": CI package-manager version required");
    const c=p.ci, r=c?.run, jobs=c?.jobs, expected=c?.requiredJobs;
    need(r&&Number.isSafeInteger(r.id)&&r.id>0&&p.run.match(/\/runs\/(\d+)/)?.[1]===String(r.id)&&r.status==="completed"&&r.conclusion==="success"&&sha(r.head_sha),a.id+": successful exact CI run metadata required");
    need(Array.isArray(expected)&&expected.length>0&&expected.every(text)&&new Set(expected).size===expected.length&&Array.isArray(jobs),a.id+": required CI job inventory missing");
    for(const name of expected){
      const matches=jobs.filter(j=>j?.name===name);
      need(matches.length===1&&matches[0].status==="completed"&&matches[0].conclusion==="success"&&matches[0].head_sha===r.head_sha,a.id+": missing, mismatched or unsuccessful CI job "+name);
    }
    if(r.head_sha!==p.head)need(c.merge&&sha(c.merge.base)&&c.merge.head===r.head_sha,a.id+": tested merge association required");
  } else need(p.ci===undefined,a.id+": local receipt cannot claim CI results");
}
export function verifyPassedProbe(a,{readReceipt,git,pins}){
  const p=a.probe;
  if(a.risk!=="high"||p.status!=="passed")return;
  if(p.subject==="changed-tree")need(git("diff","--name-only",p.base,p.head).trim().length>0,a.id+": changed probe tree contains no changes");
  need(digest(readReceipt(p.receipt))===p.receiptDigest,a.id+": receipt content digest mismatch");
  for(const [name,actual] of Object.entries(p.versions)){
    need(text(actual)&&typeof pins[name]==="string"&&actual===pins[name],a.id+": runtime version differs from pin or pin not recognized: "+name);
  }
  if(p.mode==="ci"&&p.ci.run.head_sha!==p.head){
    const parents=git("rev-list","--parents","-n","1",p.head).trim().split(/\s+/);
    need(parents.length===3&&parents[1]===p.ci.merge.base&&parents[2]===p.ci.merge.head,a.id+": tested merge parents do not match recorded head/base");
    git("merge-base","--is-ancestor",p.base,p.ci.merge.base);
  }
}
