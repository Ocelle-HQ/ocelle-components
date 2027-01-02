import { findingPolicy } from "./execution-policy.mjs";
const need=(ok,msg)=>{if(!ok)throw new Error("testing review: "+msg);};
const text=x=>typeof x==="string"&&x.trim().length>0;
export function testingReview(r,snapshot,round,proofIds){
  need(r?.schema==="ocelle-testing-review/v1"&&r.reviewer==="tester-timmy"&&r.complete===true&&r.round===round&&r.input_digest===snapshot.digest&&/^[0-9a-f]{40}$/.test(r.head),"missing, stale or incomplete Timmy receipt");
  need(Array.isArray(r.findings)&&new Set(r.findings.map(f=>f.id)).size===r.findings.length,"unique findings required");
  const blockers=[];
  let operator_required=0;
  for(const f of r.findings){
    need(/^TEST-\d+$/.test(f.id)&&["tasks","operator"].includes(f.route)&&["claim","evidence","remedy"].every(k=>text(f[k])),"invalid finding");
    const p=findingPolicy(f);
    if(p.operator)operator_required++;
    if(p.blocking)blockers.push({id:f.id,claim:f.claim,deferrable:p.deferrable});
  }
  need(Array.isArray(r.proofChecks)&&r.proofChecks.length===proofIds.length&&proofIds.every(id=>r.proofChecks.filter(x=>x?.id===id).length===1),"exact FR/SC and assurance proof inventory required");
  for(const c of r.proofChecks){
    need(["checked","unknown"].includes(c.assessment)&&["positive","negative","scope","evidence"].every(k=>text(c[k])),c.id+": positive, negative, scope and evidence required");
    if(c.assessment==="unknown")need(blockers.some(f=>f.id===c.finding&&!f.deferrable),c.id+": unknown needs a mandatory blocker");
  }
  return {blocking:blockers.length,operator_required,blockers,findings:r.findings.length,ready:blockers.length===0&&operator_required===0};
}
