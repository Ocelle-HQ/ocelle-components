// Pipelined design may be reviewed provisionally; implementation entry is a separate fail-closed gate.
const need=(ok,msg)=>{if(!ok)throw new Error("baseline reconciliation: "+msg);};
const text=x=>typeof x==="string"&&x.trim().length>0;
const sha=x=>typeof x==="string"&&/^[0-9a-f]{40}$/.test(x);
const path=x=>typeof x==="string"&&x.length>0&&!x.startsWith("/")&&!/[\\:\x00-\x1f]/.test(x)&&x.split("/").every(p=>p&&p!=="."&&p!=="..");
function exact(rows,ids,label){
  need(Array.isArray(rows)&&rows.length===ids.length&&ids.every(id=>rows.filter(r=>r?.id===id).length===1),label+": incomplete/duplicate inventory");
}
export function dependencies(data,git){
  const d=data.baselineDependencies;
  need(d&&["independent","dependent"].includes(d.mode)&&text(d.rationale)&&Array.isArray(d.upstream),"declare independent or dependent baseline with rationale");
  need((d.mode==="dependent")===(d.upstream.length>0),"dependency mode and inventory disagree");
  const ids=d.upstream.map(x=>x?.id);
  need(new Set(ids).size===ids.length&&ids.every(x=>/^UP-\d+$/.test(x)),"invalid upstream IDs");
  for(const u of d.upstream){
    need(Number.isSafeInteger(u.issue)&&u.issue>0&&sha(u.designSha)&&text(u.approval)&&/^refs\/remotes\/origin\/[a-zA-Z0-9._/-]+$/.test(u.landingRef)&&!u.landingRef.includes(".."),u.id+": upstream issue, approved design pin and landing ref required");
    git("cat-file","-e",u.designSha+"^{commit}");
    need(Array.isArray(u.contracts)&&u.contracts.length>0,u.id+": upstream contract inventory required");
    const cids=u.contracts.map(c=>c?.id);
    need(new Set(cids).size===cids.length&&cids.every(x=>/^C-\d+$/.test(x)),u.id+": invalid contract IDs");
    for(const c of u.contracts){
      need(path(c.designPath)&&c.designPath.startsWith("specs/")&&sha(c.blob)&&text(c.expectation)&&text(c.verification),c.id+": incomplete pinned upstream interface");
      need(git("rev-parse",u.designSha+":"+c.designPath).trim()===c.blob,c.id+": upstream design blob mismatch");
      git("cat-file","-e",c.blob+"^{blob}");
    }
  }
  return d;
}
export function reconciliation(d,review,approval,{git,snapshot,receiptDigest}){
  if(d.mode==="independent")return {applicable:false,ready:true};
  need(review&&review.schema==="ocelle-baseline-reconciliation/v1"&&review.reviewer==="verifier-vera"&&review.complete===true&&review.input_digest===snapshot.digest,"missing or stale independent receipt; refresh design after landing");
  exact(review.upstream,d.upstream.map(u=>u.id),"upstream reconciliation");
  for(const u of d.upstream){
    const r=review.upstream.find(x=>x.id===u.id);
    need(r.designSha===u.designSha&&text(r.landingEvidence)&&sha(r.landedSha)&&sha(r.targetTip)&&r.targetTip===git("rev-parse","--verify",u.landingRef).trim(),u.id+": landing pin or current target ref mismatch");
    git("merge-base","--is-ancestor",r.landedSha,r.targetTip);
    git("merge-base","--is-ancestor",r.targetTip,"HEAD");
    exact(r.contracts,u.contracts.map(c=>c.id),u.id+" contract checks");
    for(const c of r.contracts){
      need(c.result==="match"&&text(c.evidence)&&Array.isArray(c.landed)&&c.landed.length>0,c.id+": mismatch or unproved interface; reopen design");
      for(const b of c.landed){
        need(path(b.path)&&sha(b.blob)&&git("rev-parse",r.landedSha+":"+b.path).trim()===b.blob&&git("rev-parse","HEAD:"+b.path).trim()===b.blob,c.id+": landed/current artifact mismatch");
        git("cat-file","-e",b.blob+"^{blob}");
      }
    }
  }
  need(approval?.schema==="ocelle-baseline-approval/v1"&&approval.accepted_by==="human:operator"&&approval.input_digest===snapshot.digest&&approval.receipt_digest===receiptDigest&&text(approval.rationale),"missing or stale operator reconciliation approval");
  return {applicable:true,ready:true};
}
