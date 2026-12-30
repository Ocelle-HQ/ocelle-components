// Canonical populations and empirical control pairs. No arbitrary commands are executed here.
const need=(ok,msg)=>{if(!ok)throw new Error("discovery/proof: "+msg);};
const text=x=>typeof x==="string"&&x.trim().length>0;
const path=x=>typeof x==="string"&&x.length>0&&!x.startsWith("/")&&!/[\\\x00-\x1f]/.test(x)&&x.split("/").every(p=>p&&p!=="."&&p!=="..");
const list=(x,label)=>{need(Array.isArray(x),label+" must be an array");return x;};
const unique=(xs,label)=>need(new Set(xs).size===xs.length,label+" duplicates");
const exact=(xs,ys,label)=>{unique(xs,label);need(xs.length===ys.length&&ys.every(x=>xs.includes(x)),label+" inventory mismatch");};
const fields=(x,ks,label)=>{need(x&&ks.every(k=>text(x[k])),label+" needs "+ks.join(", "));};
export const enhanced=a=>a?.schema==="ocelle-design-assurance/v3";
export function selectPaths(selectors,paths){
  need(list(selectors,"selectors").length>0,"at least one selector");
  for(const s of selectors){
    need(s&&(s.root==="."||path(s.root)),"invalid selector root");
    list(s.suffixes,"selector suffixes");unique(s.suffixes,"selector suffixes");
    need(s.suffixes.every(x=>text(x)&&!/[\\/\x00-\x1f]/.test(x)),"invalid literal suffix");
  }
  return [...new Set(paths.filter(p=>selectors.some(s=>(s.root==="."||p===s.root||p.startsWith(s.root+"/"))&&(!s.suffixes.length||s.suffixes.some(x=>p.endsWith(x))))) )].sort();
}
export function discoveryInventories(a,paths){
  const pops=list(a.discoveryInventories,"discovery inventories");
  need(pops.length>0,"at least one population; include examined unchanged sources");
  unique(pops.map(p=>p?.id),"population IDs");
  const sourceRows=new Map(), destinations=new Map(), baseline=new Set(paths);
  for(const p of pops){
    need(/^POP-[0-9]+$/.test(p?.id),"invalid population ID");
    fields(p,["purpose","scopeRationale","method","limits"],p.id);
    const expected=selectPaths(p.selectors,paths);
    const rows=list(p.members,p.id+" members");
    exact(rows.map(x=>x?.source),expected,p.id+" pinned path");
    if(!expected.length)fields(p,["emptyEvidence"],p.id+" empty population");
    for(const row of rows){
      fields(row,["classification","owner","consumers","evidence","verification","checkpoint"],row.source);
      need(["move","modify","preserve","remove","out-of-scope"].includes(row.disposition),row.source+" disposition");
      const target=row.target;
      need(row.disposition==="remove"?target===null:row.disposition==="move"?path(target)&&target!==row.source:target===row.source,row.source+" invalid target");
      const previous=sourceRows.get(row.source);
      need(!previous||previous.disposition===row.disposition&&previous.target===target,row.source+" inconsistent overlapping populations");
      sourceRows.set(row.source,row);
      if(row.disposition==="move"){
        need(!destinations.has(target)||destinations.get(target)===row.source,"multiple sources target "+target);
        destinations.set(target,row.source);
      }
    }
  }
  for(const target of destinations.keys()){
    const prior=sourceRows.get(target);
    need(!baseline.has(target)||prior&&["move","remove"].includes(prior.disposition),"move collides with retained baseline: "+target);
  }
  need(sourceRows.size>0,"no existing source inspected; include controlling requirements/configuration at baseline");
  return {populationIds:pops.map(p=>p.id),members:sourceRows.size};
}
export function mechanismInventory(a,obligations){
  const rows=list(a.mechanisms,"verification mechanisms");
  need(rows.length>0,"at least one verification mechanism");
  unique(rows.map(x=>x?.id),"mechanism IDs");
  const risks=new Map(a.assumptions.map(x=>[x.id,x])), covered=new Set(), pending=[];
  for(const m of rows){
    need(/^MECH-[0-9]+$/.test(m?.id),"invalid mechanism ID");
    fields(m,["claim","source","scope","checkpoint","rationale"],m.id);
    list(m.obligations,m.id+" obligations");unique(m.obligations,m.id+" obligations");
    need(m.obligations.length>0&&m.obligations.every(id=>obligations.includes(id)),m.id+" unknown obligation");
    m.obligations.forEach(id=>covered.add(id));
    need(["existing","proposed","manual"].includes(m.kind),m.id+" mechanism kind");
    for(const k of ["positive","negative"]){
      fields(m[k],["command","expected"],m.id+" "+k);
    }
    fields(m.negative,["failureReason"],m.id+" negative");
    need(m.positive.expected!==m.negative.expected,m.id+" identical positive and negative expectation");
    if(m.kind!=="existing"){
      need(m.probe===undefined&&[m.positive,m.negative].every(c=>c.observed===undefined&&c.outcome===undefined&&c.locator===undefined&&c.exit===undefined),m.id+" future/manual check cannot claim observed control");
      continue;
    }
    const a=risks.get(m.probe);
    need(a?.risk==="high",m.id+" existing mechanism needs linked empirical probe");
    const p=a.probe;
    if(p.status!=="passed"){
      need([m.positive,m.negative].every(c=>c.observed===undefined&&c.outcome===undefined&&c.locator===undefined&&c.exit===undefined),m.id+" pending probe cannot claim observed controls");
      pending.push(m.id);continue;
    }
    for(const k of ["positive","negative"]){
      const c=m[k];
      fields(c,["observed","locator"],m.id+" "+k);
      need(Number.isSafeInteger(c.exit)&&c.exit>=0,m.id+" "+k+" actual exit required");
      need(c.outcome===(k==="positive"?"accepted":"rejected"),m.id+" "+k+" control did not distinguish behavior");
    }
    fields(m.negative,["observedReason"],m.id+" observed rejection reason");
    need(m.positive.exit===0,m.id+" valid control failed");
    need(m.positive.locator!==m.negative.locator&&m.positive.observed!==m.negative.observed,m.id+" controls need distinct observations");
    // A wrapper asserting a deliberate rejection can itself exit zero. The actual
    // observed reason must be checked by the independent tester, not inferred from exit.
  }
  exact([...covered],obligations,"mechanism obligation coverage");
  return {mechanismIds:rows.map(m=>m.id),pending};
}
export function coverageIds(a){
  if(!enhanced(a))return null;
  return {discovery:a.discoveryInventories.map(p=>p.id).sort(),mechanisms:a.mechanisms.map(m=>m.id).sort()};
}
export function independentCoverage(rows,ids,findings,label){
  exact(list(rows,label).map(x=>x?.id),ids,label);
  for(const r of rows){
    fields(r,["evidence"],label+" "+r.id);
    need(["checked","unknown"].includes(r.assessment),label+" invalid assessment");
    if(r.assessment==="unknown")need(findings.some(f=>f.id===r.finding&&f.mandatory===true),label+" unknown requires mandatory finding");
  }
}
export function mechanismReceipts(a,readReceipt){
  for(const m of a.mechanisms.filter(x=>x.kind==="existing")){
    const p=a.assumptions.find(x=>x.id===m.probe).probe;
    if(p.status!=="passed")continue;
    const raw=readReceipt(p.receipt);
    for(const c of [m.positive,m.negative])
      need([c.locator,c.command,c.observed].every(s=>raw.includes(s)),m.id+" control not found in retained raw receipt");
    need(raw.includes(m.negative.observedReason),m.id+" negative reason not in retained receipt");
  }
}
export function discoveryTasks(a,contract,baselinePaths){
  const rows=new Map(a.discoveryInventories.flatMap(p=>p.members).map(r=>[r.source,r]));
  const moves=contract.tasks.flatMap(t=>t.moves??[]), writes=new Set(contract.tasks.flatMap(t=>t.writes));
  for(const r of rows.values()){
    if(r.disposition==="move")need(moves.filter(m=>m.from===r.source&&m.to===r.target).length===1,r.source+" missing/duplicate planned move in execution contract");
    if(["modify","remove"].includes(r.disposition))need(writes.has(r.source),r.source+" missing declared task write");
  }
  const baseline=new Set(baselinePaths);
  for(const m of moves.filter(m=>baseline.has(m.from)))
    need(rows.get(m.from)?.disposition==="move"&&rows.get(m.from)?.target===m.to,m.from+" baseline move not in approved inventory");
}
