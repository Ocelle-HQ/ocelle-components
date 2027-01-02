// Standalone, branch-local research mission ledger; no dependencies beyond Node and Git.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const fail = message => { throw new Error(message); };
const need = (condition, message) => { if (!condition) fail(message); };
const str = (v, label) => { need(typeof v === 'string' && v.trim().length > 0, label + ': required text'); return v; };
const arr = (v, label) => { need(Array.isArray(v), label + ': expected array'); return v; };
const object = (v, label) => { need(v && typeof v === 'object' && !Array.isArray(v), label + ': expected object'); return v; };
const one = (v, values, label) => { need(values.includes(v), label + ': invalid value'); return v; };
const id = (v, pattern, label) => { need(typeof v === 'string' && pattern.test(v), label + ': invalid ID'); return v; };
const sha = v => id(v, /^[0-9a-f]{40}$/, 'revision');
const digest = value => createHash('sha256').update(value).digest('hex');
const unique = (values, label) => { need(new Set(values).size === values.length, label + ': duplicate'); return values; };
const exact = (actual, expected, label) => { unique(actual, label); need(actual.length === expected.length && actual.every(x => expected.includes(x)), label + ': incomplete or unexpected inventory'); };
const bound = (record, schema, role, input) => {
  object(record, role);
  need(record.schema === schema && record.role === role && record.input_digest === input, role + ': wrong schema, role or stale input');
};
const date = v => { need(typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v && v <= new Date().toISOString().slice(0,10), 'invalid access date'); };
const url = value => { try { const u = new URL(value); need(u.protocol === 'https:' && !u.username && !u.password, 'source must be HTTPS without credentials'); } catch { fail('invalid HTTPS source'); } };
const refs = (values, valid, label) => { unique(arr(values, label), label); need(values.every(x => valid.includes(x)), label + ': dangling reference'); };
const roles = ['fresh','architecture','testing','verify'];
const reviewer = {fresh:'refuter-rik',architecture:'architect-andy',testing:'tester-timmy',verify:'verifier-vera'};
const stages = ['gather-a','gather-b','probe','synthesize',...roles];
const roundFile = role => ({'gather-a':['stream-a.json'],'gather-b':['stream-b.json'],probe:['experiments.json'],synthesize:['evidence.json','report.md'],fresh:['review-fresh.json'],architecture:['review-architecture.json'],testing:['review-testing.json'],verify:['review-verify.json']})[role];

// V2 adds machine-checked contracts, not automated judgments of truth.
const methodTopics=['symmetry','falsifiability','feasibility','sources','probes','budget'];
const v3Topics=['scope-fidelity','outcome-neutrality','option-comparability'];
const discoveryTopics=['baseline','prior-art','counterevidence'];
const comparisonLevels=['contract','implementation','architecture','product','policy','other'];
const challengeTopics=version=>version>=5?[...methodTopics,...v3Topics,'decision-policy','validation-scenarios']:version>=4?[...methodTopics,...v3Topics,'decision-policy']:version>=3?[...methodTopics,...v3Topics]:methodTopics;
const lifecycleTopics=['state','change','invalidation','rollback','access-isolation','recovery'];
const altId=x=>id(x,/^ALT-[0-9]{3}$/,'alternative');
const normalized=x=>x.trim().toLowerCase().replace(/\s+/g,' ');
const timestamp=v=>{need(typeof v==='string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/.test(v)&&Number.isFinite(Date.parse(v))&&Date.parse(v)<=Date.now(),'invalid observation timestamp');return Date.parse(v);};
export function validateMethodV2(m) {
  need(Number.isInteger(m.freshnessMaxHours)&&m.freshnessMaxHours>=1&&m.freshnessMaxHours<=168,'freshnessMaxHours must be 1..168');
  for(const c of m.checks) need(typeof c.mandatory==='boolean','criterion mandatory must be boolean');
  need(m.checks.some(c=>c.mandatory),'at least one mandatory criterion');
  str(m.feasibilityPolicy,'feasibility policy');
}
export function validateMethodChallenge(r,input,qs,prior,version=2,scopeIds=[]) {
  bound(r,'ocelle-research-method-challenge/v2','methodology-challenge',input);
  need(r.reviewer==='tester-timmy'&&r.complete===true,'independent methodology challenge incomplete');
  exact(arr(r.coverage,'method challenge coverage').map(x=>x.id),[...qs,...challengeTopics(version),...scopeIds],'method challenge coverage');
  for(const x of r.coverage) str(x.checked,'challenge evidence');
  unique(arr(r.findings,'method findings').map(f=>{
    need([...qs,...challengeTopics(version),...scopeIds].includes(f.target),'method challenge target');
    one(f.severity,['blocking','note'],'severity');
    for(const k of ['finding','evidence','remedy']) str(f[k],k);
    return id(f.id,/^METHOD-[0-9]{3}$/,'method finding');
  }),'method findings');
  exact(arr(r.previous,'prior method findings').map(x=>x.id),prior,'prior method findings');
  for(const x of r.previous){one(x.status,['resolved','unresolved'],'disposition');str(x.evidence,'method resolution evidence');}
}
// V3 makes the research boundaries and comparison unit explicit. Semantic adequacy
// (including whether the operator's original words are faithfully represented) is
// independently reviewed; string/ID validation is not a truth or bias detector.
export function validateBriefV3(b,qs) {
  const items=arr(b.scopeItems,'scope inventory');
  need(items.length>0,'empty scope inventory');
  unique(items.map(x=>{
    const n=id(x.id,/^SCOPE-[0-9]{3}$/,'scope item');
    str(x.request,'scope request');str(x.reason,'scope disposition reason');
    one(x.disposition,['included','excluded'],'scope disposition');
    refs(x.questions,qs,'scope item questions');
    need(x.disposition==='included'?x.questions.length>0:x.questions.length===0,'scope disposition and questions disagree');
    return n;
  }),'scope IDs');
  const included=new Set(items.filter(x=>x.disposition==='included').flatMap(x=>x.questions));
  exact([...included],qs,'scope question coverage');
}
export function validateMethodV3(m,qs) {
  const plans=arr(m.discovery,'discovery plan');
  exact(plans.map(x=>x.question+'/'+x.topic),qs.flatMap(q=>discoveryTopics.map(t=>q+'/'+t)),'discovery inventory');
  for(const x of plans){
    one(x.disposition,['required','excluded'],'discovery disposition');
    str(x.plan,'discovery plan');str(x.reason,'discovery reason');
    need(x.topic==='prior-art'||x.disposition==='required','baseline and counterevidence discovery cannot be excluded');
  }
  for(const c of m.checks){
    const d=object(c.disconfirmation,'two-sided decision controls');
    for(const k of ['statusQuoPass','statusQuoFail','proposalPass','proposalFail']) str(d[k],'decision control '+k);
    for(const prefix of ['statusQuo','proposal']) need(normalized(d[prefix+'Pass'])!==normalized(d[prefix+'Fail']),'pass and fail controls must discriminate');
  }
  const cmp=object(m.comparison,'comparison');
  one(cmp.level,comparisonLevels,'comparison level');
  str(cmp.unit,'comparison unit');str(cmp.compositionPolicy,'comparison composition policy');
}
export function validateStreamV3(s,method) {
  const required=method.discovery.filter(x=>x.disposition==='required');
  for(const search of s.searches){
    refs(search.discovery,discoveryTopics,'search discovery topics');
    need(search.discovery.length>0,'search discovery topics required');
    for(const q of search.questions)for(const topic of search.discovery)
      need(required.some(x=>x.question===q&&x.topic===topic),'search outside approved discovery plan');
  }
  for(const plan of required) need(s.searches.some(x=>x.questions.includes(plan.question)&&x.discovery.includes(plan.topic)),
    'missing discovery search for '+plan.question+'/'+plan.topic);
}
export function validateEvidenceV3(e,method,assessment) {
  for(const a of e.alternatives){
    const cmp=object(a.comparison,'alternative comparison');
    need(cmp.level===method.comparison.level,'alternative comparison level differs from approved decision axis');
    str(cmp.configuration,'comparison configuration');
    unique(arr(cmp.components,'comparison components').map(x=>{
      str(x.role,'comparison component role');return normalized(str(x.name,'comparison component name'));
    }),'comparison components');
    str(cmp.composition,'comparison composition rationale');
  }
  return {...assessment,covered:[...assessment.covered,...v3Topics,...e.alternatives.map(a=>a.id+'/comparison')]};
}
// V4: one executable admission policy, scope-item proof, and append-only lineage.
const canonical=v=>JSON.stringify(v,(_k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
const same=(a,b)=>canonical(a)===canonical(b);
const includedScope=b=>b.scopeItems.filter(x=>x.disposition==='included');
export function researchDecisionPolicy(){
  return {
    adopt:{selection:'required',feasibility:'supported',mandatory:'pass',lifecycle:'resolved',answers:'known'},
    pilot:{selection:'required',feasibility:'not-refuted',mandatory:'any',lifecycle:'any',answers:'any'},
    defer:{selection:'optional',feasibility:'any',mandatory:'any',lifecycle:'any',answers:'any'},
    decline:{selection:'optional',feasibility:'any',mandatory:'any',lifecycle:'any',answers:'any'}
  };
}
function decisionEligible(choice,selected,answers,method){
  const p=researchDecisionPolicy()[choice];
  return (p.selection!=='required'||Boolean(selected))&&
    (p.feasibility==='any'||(p.feasibility==='supported'?selected.feasibility.status==='supported':selected.feasibility.status!=='refuted'))&&
    (p.mandatory==='any'||selected.criteria.every(c=>!method.checks.find(k=>k.question===c.question).mandatory||c.status===p.mandatory))&&
    (p.lifecycle==='any'||selected.lifecycle.every(l=>['supported','not-applicable'].includes(l.status)))&&
    (p.answers==='any'||answers.every(a=>a.status!=='unknown'));
}
export function validateMethodV4(m,b){
  need(same(m.decisionPolicy,researchDecisionPolicy()),'methodology decision policy differs from controller admission policy');
  exact(arr(m.scopeChecks,'scope checks').map(x=>x.id),includedScope(b).map(x=>x.id),'scope check inventory');
  for(const x of m.scopeChecks){str(x.method,'scope method');str(x.criterion,'scope criterion');}
}
function scopeRefs(values,items,questions,label){
  refs(values,items.filter(x=>x.questions.some(q=>questions.includes(q))).map(x=>x.id),label);
  need(values.length>0,label+': requires included scope');
  for(const q of questions)need(items.some(x=>values.includes(x.id)&&x.questions.includes(q)),label+': question missing scope mapping');
}
const records=s=>[...s.sources,...s.searches];
const withoutAlias=({id:_,...record})=>record;
const sourceRecord=x=>/^[AB]-S[0-9]{3}$/.test(x.id);
const evidenceKey=x=>digest(canonical(sourceRecord(x)?{url:x.url,version:x.version,revision:x.revision,locator:x.locator,sha256:x.capture.sha256}:{command:x.command,scope:x.scope,status:x.status,exitCode:x.exitCode,sha256:x.sha256}));
export function validateStreamV4(s,b,previous=null,history=new Set(records(previous??{sources:[],searches:[]}).map(x=>x.id))){
  const items=includedScope(b);
  for(const x of s.sources){
    const questions=s.coverage.filter(c=>c.sources.includes(x.id)).map(c=>c.question);
    scopeRefs(x.scopeItems,items,questions,'source scope '+x.id);
  }
  for(const x of s.searches)scopeRefs(x.scopeItems,items,x.questions,'search scope '+x.id);
  for(const item of items)for(const q of item.questions)need(s.searches.some(x=>x.scopeItems.includes(item.id)&&x.questions.includes(q)),'missing search attempt for scope '+item.id+'/'+q);
  const old=previous?records(previous):[],current=records(s);
  const rows=arr(s.lineage,'evidence lineage');
  exact(rows.map(x=>x.id),old.map(x=>x.id),'evidence lineage inventory');
  const currentIds=current.map(x=>x.id);
  for(const row of rows){
    const before=old.find(x=>x.id===row.id),after=current.find(x=>x.id===row.current);
    one(row.disposition,['retained','replaced','retired'],'evidence lineage disposition');str(row.reason,'evidence lineage reason');
    if(row.disposition==='retired'){need(row.current===null&&!currentIds.includes(row.id),'retired evidence alias cannot be reused');continue;}
    need(after&&sourceRecord(before)===sourceRecord(after),'evidence lineage target missing or wrong kind');
    if(row.disposition==='retained')need(after.id===before.id&&same(after,before),'retained evidence must preserve alias and exact capture record');
    else need(after.id!==before.id&&!history.has(after.id)&&!currentIds.includes(before.id)&&!same(withoutAlias(after),withoutAlias(before)),'replaced evidence cannot reuse an alias and must change the record');
  }
  unique(rows.filter(x=>x.current!==null).map(x=>x.current),'evidence lineage targets');
  for(const x of current)if(history.has(x.id))need(rows.some(r=>r.id===x.id&&r.disposition==='retained'),'evidence alias reuse: '+x.id);
}
export function validateEvidenceV4(e,b,streams,assessment,previous=null,history=new Map((previous?.alternatives??[]).map(a=>[a.id,a]))){
  const items=includedScope(b),claims=e.claims.map(c=>c.id),searches=streams.flatMap(s=>s.searches),sources=streams.flatMap(s=>s.sources);
  for(const c of e.claims){
    scopeRefs(c.scopeItems,items,[c.question],'claim scope '+c.id);
    for(const i of c.sources)need(sources.find(x=>x.id===i).scopeItems.some(s=>c.scopeItems.includes(s)),'citation outside claim scope');
    for(const i of c.searches)need(searches.find(x=>x.id===i).scopeItems.some(s=>c.scopeItems.includes(s)),'search outside claim scope');
    if(c.status!=='unknown')for(const i of c.scopeItems)need(c.sources.some(j=>sources.find(x=>x.id===j).scopeItems.includes(i)),'definitive claim lacks source for scope '+i);
  }
  exact(arr(e.scopeCoverage,'scope coverage').map(x=>x.id),items.map(x=>x.id),'scope coverage inventory');
  for(const x of e.scopeCoverage){
    const linked=e.claims.filter(c=>c.scopeItems.includes(x.id)),scoped=searches.filter(s=>s.scopeItems.includes(x.id));
    exact(arr(x.claims,'scope claims'),linked.map(c=>c.id),'scope claim inventory '+x.id);
    exact(arr(x.searches,'scope searches'),scoped.map(s=>s.id),'scope search inventory '+x.id);
    one(x.status,['assessed','uncovered'],'scope coverage status');str(x.reason,'scope coverage reason');
    if(x.status==='assessed'){
      for(const q of items.find(i=>i.id===x.id).questions)need(linked.some(c=>c.question===q)&&scoped.some(s=>s.status==='observed'&&s.questions.includes(q)),'assessed scope requires claims and observed search '+x.id+'/'+q);
    }
    else {
      need(linked.every(c=>c.status==='unknown'),'uncovered scope cannot have definitive claims');
      need(e.answers.filter(a=>items.find(i=>i.id===x.id).questions.includes(a.question)).every(a=>a.status==='unknown'),'uncovered scope requires unknown answers');
    }
  }
  const old=previous?.alternatives??[],current=e.alternatives;
  for(const a of current)str(a.identity,'alternative stable identity');
  unique(current.map(a=>normalized(a.identity)),'alternative identities');
  const rows=arr(e.alternativeLineage,'alternative lineage'),ids=[...new Set([...old,...current].map(a=>a.id))];
  exact(rows.map(x=>x.id),ids,'alternative lineage inventory');
  for(const row of rows){
    const before=old.find(a=>a.id===row.id),after=current.find(a=>a.id===row.id);
    one(row.disposition,['added','retained','revised','retired'],'alternative lineage disposition');str(row.reason,'alternative lineage reason');refs(row.claims,claims,'alternative lineage claims');
    if(row.disposition==='added'){
      need(after&&!before&&!history.has(row.id),'alternative ID reuse or incorrect added disposition');
      need(![...history.values()].some(a=>normalized(a.identity)===normalized(after.identity)),'alternative identity reuse');
      if(previous)need(row.claims.length>0,'added alternative requires current supporting claims');
    }else if(row.disposition==='retired'){
      need(before&&!after&&before.kind!=='status-quo'&&row.claims.length>0,'retired alternative requires prior proposal, absence and evidence');
    }else {
      need(before&&after&&before.identity===after.identity&&before.kind===after.kind,'alternative identity or kind changed');
      const unchanged=before.name===after.name&&same(before.comparison,after.comparison);
      if(row.disposition==='retained')need(unchanged,'retained alternative configuration changed; record revision');
      else need(!unchanged&&row.claims.length>0,'revised alternative requires actual change and evidence');
    }
  }
  return {...assessment,covered:[...assessment.covered,...items.map(x=>x.id),...rows.map(x=>'lineage/'+x.id),'evidence-lineage/gather-a','evidence-lineage/gather-b']};
}
// V5: explicit scenarios for future validation, exact capture provenance, and lossless remediation grouping.
export function validateMethodV5(m,b){
  const items=includedScope(b);
  const scope=arr(m.validationScope,'validation scope');
  exact(scope.map(x=>x.id),items.map(x=>x.id),'validation scope inventory');
  for(const x of scope){one(x.disposition,['required','not-applicable'],'validation scope disposition');str(x.reason,'validation scope reason');}
  const required=items.filter(x=>scope.some(y=>y.id===x.id&&y.disposition==='required'));
  const scenarios=arr(m.validationScenarios,'validation scenarios');
  unique(scenarios.map(x=>{
    const n=id(x.id,/^SCEN-[0-9]{3}$/,'validation scenario');
    str(x.scenario,'distinct validation scenario');
    scopeRefs(x.scopeItems,required,[x.question],'validation scenario '+n);
    return n;
  }),'validation scenario IDs');
  unique(scenarios.map(x=>normalized(x.scenario)),'validation scenario descriptions');
  for(const item of required)need(scenarios.some(x=>x.scopeItems.includes(item.id)),'required validation scope lacks scenario '+item.id);
}
const validationFields=['hypothesis','expected','positiveControl','negativeControl','environment','evidence','passCriteria','failCriteria','dependencies','uncertainty'];
export function validateEvidenceV5(e,m,assessment){
  const scenarios=m.validationScenarios;
  const rows=arr(e.validationCases,'validation case inventory');
  exact(rows.map(x=>x.id),scenarios.map(x=>x.id),'validation case inventory');
  for(const row of rows){
    const scenario=scenarios.find(x=>x.id===row.id);
    one(row.status,['planned','uncovered'],'validation case status');str(row.reason,'validation case reason');
    const scoped=e.claims.filter(c=>c.question===scenario.question&&c.scopeItems.some(i=>scenario.scopeItems.includes(i)));
    refs(row.claims,scoped.map(c=>c.id),'validation case claims');
    if(row.status==='planned'){
      need(row.claims.length>0,'planned validation case requires scoped claims');
      for(const field of validationFields)str(row[field],'validation case '+field);
      need(normalized(row.positiveControl)!==normalized(row.negativeControl),'validation controls must discriminate');
      need(normalized(row.passCriteria)!==normalized(row.failCriteria),'validation pass/fail criteria must discriminate');
    }
  }
  return {...assessment,covered:[...assessment.covered,'validation-scenarios',...scenarios.map(x=>x.id)]};
}
export function validateRetrievalCommand(command,label){
  str(command,label+' retrieval command or request');
  // A standalone ellipsis is not an executable projection; allow concrete git A...B ranges.
  // This is a placeholder lint, not a shell parser or a proof that a command was actually run.
  need(!/(?:^|[\s"'`=;|&()])(?:\.{3}|…)(?=$|[\s"'`;|&()])/u.test(command),label+': abbreviated retrieval command; record exact command/request');
}
export function validateStreamV5(s){
  for(const x of s.sources)validateRetrievalCommand(x.capture.command,x.id);
  for(const x of s.searches)validateRetrievalCommand(x.command,x.id);
}
export function validateBlockerGroups(groups,blockers){
  const rows=arr(groups,'remediation groups');
  exact(rows.flatMap(x=>arr(x.members,'remediation group members')),blockers,'remediation blocker inventory');
  unique(rows.map(x=>x.primary),'remediation group primaries');
  for(const row of rows){
    need(row.members.includes(row.primary),'remediation primary must be a group member');
    str(row.reason,'shared root cause or distinct defect');str(row.remedy,'remediation action');
  }
  return rows;
}
const handoffTopics=['decision-and-selection','claim-and-number-fidelity','uncertainty-and-dissent','scope-and-dependencies','proposal-traceability','validation-scenarios','draft-only-boundaries'];
const handoffDraft=n=>n===1?'handoff.md':'handoff-review/'+n+'-draft.md';
const handoffReceipt=n=>'handoff-review/'+n+'-review.json';
export function validateHandoffReview(r,input,inventory,prior){
  bound(r,'ocelle-research-handoff-review/v1','handoff-verify',input);
  need(r.reviewer==='verifier-vera'&&r.complete===true,'independent handoff review incomplete');
  exact(arr(r.coverage,'handoff review coverage').map(x=>x.id),inventory,'handoff review inventory');
  for(const x of r.coverage)str(x.checked,'handoff checked evidence');
  unique(arr(r.findings,'handoff findings').map(f=>{
    need(inventory.includes(f.target),'handoff finding target');one(f.severity,['blocking','note'],'severity');
    for(const k of ['finding','evidence','remedy'])str(f[k],k);
    return id(f.id,/^HANDOFF-[0-9]{3}$/,'handoff finding');
  }),'handoff finding IDs');
  exact(arr(r.previous,'prior handoff findings').map(x=>x.id),prior,'prior handoff blockers');
  for(const x of r.previous){one(x.status,['resolved','unresolved'],'handoff disposition');str(x.evidence,'handoff resolution evidence');}
}
const inventoryStart='<!-- ocelle-research-inventory:begin -->',inventoryEnd='<!-- ocelle-research-inventory:end -->';
const cell=x=>String(x??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\|/g,'&#124;').replace(/\r?\n/g,' ').replace(/\x60/g,'&#96;');
const table=(header,rows)=>[header.map(cell).join(' | '),header.map(()=> '---').join(' | '),...rows.map(row=>row.map(cell).join(' | '))].map(x=>'| '+x+' |').join('\n');
const order=rows=>[...rows].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
export function renderResearchInventory(e,streams,experiments,method=null){
  const sources=order(streams.flatMap(s=>s.sources)),searches=order(streams.flatMap(s=>s.searches)),claims=order(e.claims);
  const citing=(field,id)=>claims.filter(c=>c[field].includes(id)).map(c=>c.id).join(', ')||'—';
  return [inventoryStart,'## Generated evidence inventory',
    'Sources: '+sources.length+'; Searches: '+searches.length+'; Claims: '+claims.length+'; Alternatives: '+e.alternatives.length+'; Scope items: '+e.scopeCoverage.length+'; Experiments: '+experiments.results.length+'.',
    'Distinct source capture keys: '+new Set(sources.map(evidenceKey)).size+'; Distinct search capture keys: '+new Set(searches.map(evidenceKey)).size+' (not independent-source counts).',
    'Supported claims: '+claims.filter(c=>c.status==='supported').length+'; Refuted claims: '+claims.filter(c=>c.status==='refuted').length+'; Unknown claims: '+claims.filter(c=>c.status==='unknown').length+'; Criteria: '+e.alternatives.reduce((n,a)=>n+a.criteria.length,0)+'; Lifecycle assessments: '+e.alternatives.reduce((n,a)=>n+a.lifecycle.length,0)+'.',
    'Observed searches: '+searches.filter(s=>s.status==='observed').length+'; Unavailable searches: '+searches.filter(s=>s.status==='unavailable').length+'.',
    '### Source captures',
    table(['ID','URL','Version / revision','Locator','Capture SHA-256','Evidence key','Citing claims'],sources.map(s=>[s.id,s.url,[s.version,s.revision].filter(Boolean).join(' / '),s.locator,s.capture.sha256,evidenceKey(s),citing('sources',s.id)])),
    '### Search captures',
    table(['ID','Command','Scope','Status / exit','Capture SHA-256','Evidence key','Citing claims'],searches.map(s=>[s.id,s.command,s.scope,s.status+' / '+(s.exitCode??'—'),s.sha256,evidenceKey(s),citing('searches',s.id)])),
    '### Scope coverage',
    table(['ID','Status','Claims','Searches','Reason'],order(e.scopeCoverage).map(x=>[x.id,x.status,[...x.claims].sort().join(', '),[...x.searches].sort().join(', '),x.reason])),
    '### Alternative lineage',
    table(['ID','Disposition','Stable identity (current)','Reason','Claims'],order(e.alternativeLineage).map(x=>[x.id,x.disposition,e.alternatives.find(a=>a.id===x.id)?.identity??'—',x.reason,[...x.claims].sort().join(', ')])),
    '### Evidence lineage',
    table(['Prior alias','Disposition','Current alias','Reason'],order(streams.flatMap(s=>s.lineage)).map(x=>[x.id,x.disposition,x.current??'—',x.reason])),
    ...(method?['### Proposed validation scenario inventory',
      table(['Scenario','Scope items','Question','Required scenario','Status','Claims','Reason',...validationFields],
        order(method.validationScenarios).map(x=>{
          const row=e.validationCases.find(c=>c.id===x.id);
          return [x.id,x.scopeItems.join(', '),x.question,x.scenario,row.status,row.claims.join(', '),row.reason,...validationFields.map(k=>row[k]??'—')];
        }))]:[]),
    inventoryEnd].join('\n\n');
}
export function validateResearchInventory(report,e,streams,experiments,method=null){
  const start=report.indexOf(inventoryStart),end=report.indexOf(inventoryEnd);
  need(start>=0&&end>start&&start===report.lastIndexOf(inventoryStart)&&end===report.lastIndexOf(inventoryEnd),'generated inventory missing or duplicated');
  need(report.slice(start,end+inventoryEnd.length)===renderResearchInventory(e,streams,experiments,method),'generated inventory differs from structured evidence');
}
function capture(c,label,allowEmpty=false) {
  object(c,label); timestamp(c.observedAt);
  need(typeof c.raw==='string'&&(allowEmpty||c.raw.trim().length>0),label+': raw capture required');
  need(c.sha256===digest(c.raw),label+': raw capture digest mismatch');
  str(c.command,label+' retrieval command or request');str(c.scope,label+' scope');str(c.redactions,label+' redactions');
}
export function validateStreamV2(s,qs) {
  for(const x of s.sources){
    object(x.recheck,'freshness target');url(x.recheck.url);str(x.recheck.ref,'current ref or resource identifier');
    const original=new URL(x.url),moving=new URL(x.recheck.url);
    need(original.origin===moving.origin,'freshness target must use original source origin');
    if(x.kind==='repository'){
      need(x.recheck.ref!==x.revision&&!/^[0-9a-f]{40}$/.test(x.recheck.ref),'freshness requires a moving repository ref');
      if(original.hostname==='github.com') need(original.pathname.split('/').slice(1,3).join('/')===moving.pathname.split('/').slice(1,3).join('/'),'freshness target is a different repository');
    }
    if(/\/issues\/\d+(?:[/?#]|$)/.test(x.url)) need(original.pathname.replace(/\/$/,'')===moving.pathname.replace(/\/$/,''),'freshness target is a different issue');
    capture(x.capture,x.id);
    need(x.capture.observedAt.slice(0,10)===x.accessed,'capture access date mismatch');
    one(x.capture.kind,['excerpt','response','issue'],'capture kind');
    if(/\/issues\/\d+(?:[/?#]|$)/.test(x.url)) need(x.capture.kind==='issue','live issue requires issue body capture');
    if(x.capture.kind==='issue') need(x.capture.complete===true,'issue capture must include full body and relevant comments or explicitly report unavailable evidence as a search limitation');
  }
  unique(arr(s.searches,'searches').map(x=>{
    const n=id(x.id,/^[AB]-SEARCH-[0-9]{3}$/,'search');
    need(n.startsWith(s.role==='gather-a'?'A-':'B-'),'wrong search stream');
    refs(x.questions,qs,'search questions');need(x.questions.length>0,'unscoped search');
    one(x.status,['observed','unavailable'],'search status');capture(x,x.id,true);
    if(x.status==='observed') need(Number.isInteger(x.exitCode)&&[0,1].includes(x.exitCode),'observed search must have successful or no-match exit');
    else str(x.limits,'unavailable search limits');
    return n;
  }),'search IDs');
  for(const q of qs) need(s.searches.some(x=>x.questions.includes(q)),'missing reproducible search for '+q);
}
export function validateEvidenceV2(e,qs,method,streams) {
  const ids=e.alternatives.map(a=>altId(a.id));
  unique(ids,'alternative IDs'); unique(e.alternatives.map(a=>normalized(a.name)),'alternative names');
  need(e.alternatives.filter(a=>a.kind==='status-quo').length===1,'exactly one status quo required');
  const claims=e.claims.map(c=>c.id), covered=[];
  const searches=streams.flatMap(s=>s.searches);
  for(const c of e.claims){
    need(typeof c.absence==='boolean','claim absence flag must be boolean');refs(c.alternatives,ids,'claim alternative references');
    refs(c.searches,searches.filter(s=>s.questions.includes(c.question)).map(s=>s.id),'claim search references');
    if(c.absence&&c.status!=='unknown') need(c.searches.some(i=>searches.find(s=>s.id===i).status==='observed'),'absence claim missing observed scoped search');
  }
  const assess=(a,allowed,label,option,question)=>{
    one(a.status,allowed,label+' status');str(a.reason,label+' reason');refs(a.claims,claims,label+' claims');
    need(a.claims.every(i=>e.claims.find(c=>c.id===i).alternatives.includes(option)),label+' wrong alternative claims');
    if(question) need(a.claims.every(i=>e.claims.find(c=>c.id===i).question===question),label+' wrong criterion claims');
    if(['pass','fail','supported','refuted'].includes(a.status)) need(a.claims.some(i=>e.claims.find(c=>c.id===i).status!=='unknown'),label+' lacks evidence');
    if(a.status==='not-applicable') need(a.claims.length===0,label+' not applicable cannot masquerade as evidence');
  };
  for(const a of e.alternatives) {
    one(a.kind,['status-quo','proposal'],'alternative kind');str(a.benefits,'benefits');str(a.costs,'costs');str(a.risks,'risks');
    assess(a.feasibility,['supported','refuted','unknown'],'feasibility',a.id);covered.push(a.id+'/feasibility');
    exact(arr(a.criteria,'criteria').map(x=>x.question),qs,'alternative criteria');
    for(const c of a.criteria){assess(c,['pass','fail','unknown'],'criterion',a.id,c.question);covered.push(a.id+'/'+c.question);}
    exact(arr(a.lifecycle,'lifecycle').map(x=>x.topic),lifecycleTopics,'lifecycle inventory');
    for(const l of a.lifecycle){assess(l,['supported','refuted','unknown','not-applicable'],'lifecycle '+l.topic,a.id);covered.push(a.id+'/lifecycle/'+l.topic);}
  }
  need(e.selected===null||ids.includes(e.selected),'selected alternative missing or unknown');
  if(['adopt','pilot'].includes(e.recommendation)) need(e.selected!==null,'actionable recommendation requires selected alternative');
  const selected=e.alternatives.find(a=>a.id===e.selected);
  const adoptable=decisionEligible('adopt',selected,e.answers,method);
  if(e.recommendation==='adopt') need(adoptable,'adoption requires supported feasibility, passing mandatory criteria, resolved lifecycle and answers');
  if(e.recommendation==='pilot') need(decisionEligible('pilot',selected,e.answers,method),'cannot pilot refuted feasibility');
  return {adoptable,selected:e.selected,pilotable:decisionEligible('pilot',selected,e.answers,method),covered};
}
export function validateFreshness(r,input,streams,claims,method) {
  bound(r,'ocelle-research-freshness/v2','freshness',input);
  need(r.reviewer==='verifier-vera'&&r.complete===true,'independent freshness reconciliation incomplete');
  const sources=streams.flatMap(s=>s.sources);
  exact(arr(r.sources,'freshness sources').map(x=>x.id),sources.map(x=>x.id),'freshness source inventory');
  const checkedAt=timestamp(r.checkedAt);
  for(const x of r.sources){
    const original=sources.find(s=>s.id===x.id);
    need(x.url===original.recheck.url&&x.ref===original.recheck.ref,'freshness target differs from captured source');
    one(x.impact,['unchanged','non-material','material','unknown'],'freshness impact');
    capture(x.capture,'freshness '+x.id,true);
    const observed=timestamp(x.capture.observedAt);
    need(observed>=timestamp(original.capture.observedAt)&&observed<=checkedAt&&checkedAt-observed<=method.freshnessMaxHours*3600000,'freshness observation outside window');
    str(x.comparison,'baseline comparison');refs(x.claims,claims,'affected claims');
    if(x.impact!=='unknown'){
      need(x.capture.raw.trim().length>0,'freshness requires observed content');
      if(original.kind==='repository'){
        sha(x.revision);
        if(x.impact==='unchanged') need(x.revision===original.revision,'changed revision cannot be unchanged');
      } else if(x.impact==='unchanged') need(x.capture.sha256===original.capture.sha256,'changed mutable source cannot be unchanged');
    }
  }
  const searches=streams.flatMap(s=>s.searches);
  exact(arr(r.searches,'freshness searches').map(x=>x.id),searches.map(x=>x.id),'freshness search inventory');
  for(const x of r.searches){
    const original=searches.find(s=>s.id===x.id);
    need(x.command===original.command&&x.scope===original.scope,'freshness search differs from original scope');
    one(x.impact,['unchanged','non-material','material','unknown'],'search freshness impact');
    capture(x.capture,'freshness search '+x.id,true);
    const observed=timestamp(x.capture.observedAt);
    need(observed>=timestamp(original.observedAt)&&observed<=checkedAt&&checkedAt-observed<=method.freshnessMaxHours*3600000,'freshness search outside window');
    str(x.comparison,'search baseline comparison');refs(x.claims,claims,'affected claims');
    if(x.impact!=='unknown'){
      need(Number.isInteger(x.exitCode)&&[0,1].includes(x.exitCode),'freshness requires observed search');
      if(x.impact==='unchanged') need(original.status==='observed'&&x.exitCode===original.exitCode&&x.capture.sha256===original.sha256,'changed search cannot be unchanged');
    }
  }
  return {blocked:[...r.sources,...r.searches].filter(x=>['material','unknown'].includes(x.impact)).map(x=>x.id),checkedAt,expires:checkedAt+method.freshnessMaxHours*3600000};
}

export function validateBrief(b, missionDigest) {
  bound(b,'ocelle-research-brief/v1','scope',missionDigest);
  for(const k of ['decision','scope','nonGoals','constraints']) str(b[k],k);
  need(arr(b.questions,'questions').length > 0,'no questions');
  return unique(b.questions.map(q=>{str(q.question,'question'); return id(q.id,/^Q-[0-9]{3}$/,'question');}),'questions');
}
export function validateMethod(m, input, qs) {
  bound(m,'ocelle-research-method/v1','methodology',input);
  for(const k of ['budget','sourcePolicy','freshnessPolicy','selectionPolicy','limitations']) str(m[k],k);
  exact(arr(m.checks,'checks').map(c=>c.question),qs,'methodology questions');
  for(const c of m.checks) {
    for(const k of ['method','criterion','negativeControl']) str(c[k],k);
    need(typeof c.probeRequired === 'boolean','probeRequired must be boolean');
  }
}
export function validateStream(s, role, input, qs) {
  bound(s,'ocelle-research-stream/v1',role,input);
  const prefix=role==='gather-a'?'A':'B';
  const ids=unique(arr(s.sources,'sources').map(x=>{
    const n=id(x.id,new RegExp('^'+prefix+'-S[0-9]{3}$'),'source');
    one(x.kind,['primary','secondary','repository'],'source kind'); url(x.url); date(x.accessed);
    for(const k of ['version','locator','observation','limitations']) str(x[k],k);
    if(x.kind==='repository') sha(x.revision);
    return n;
  }),'source IDs');
  exact(arr(s.coverage,'coverage').map(x=>x.question),qs,'stream questions');
  for(const c of s.coverage) { refs(c.sources,ids,'coverage sources'); str(c.notes,'coverage notes'); }
  return ids;
}
export function validateExperiments(p,input,method) {
  bound(p,'ocelle-research-experiments/v1','probe',input);
  const required=method.checks.filter(x=>x.probeRequired).map(x=>x.question);
  exact(arr(p.results,'experiments').map(x=>x.question),required,'required experiments');
  for(const x of p.results) {
    one(x.status,['observed','inconclusive','not-run'],'experiment status');
    for(const k of ['method','limits','result']) str(x[k],k);
    if(x.status==='observed'){
      one(x.mode,['local','ci'],'experiment mode'); sha(x.revision); url(x.repository);
      for(const k of ['versions','command','expected','actual','negativeControl','outputLocator']) str(x[k],k);
      if(x.mode==='ci'){
        url(x.run); need(/^https:\/\/github\.com\/[^/]+\/[^/]+\/actions\/runs\/[0-9]+$/.test(x.run),'invalid CI run URL');
        need(arr(x.jobs,'jobs').length>0,'missing CI jobs');
        unique(x.jobs.map(j=>{need(j.head===x.revision && j.status==='completed' && j.conclusion==='success','CI job not successful at revision'); return str(j.name,'job name');}),'CI jobs');
      }
    }
  }
}
export function validateEvidence(e,input,qs,streams,experiments,method) {
  bound(e,'ocelle-research-evidence/v1','synthesize',input);
  one(e.recommendation,['adopt','pilot','defer','decline'],'recommendation');
  exact(arr(e.answers,'answers').map(x=>x.question),qs,'answer questions');
  const sourceIds=streams.flatMap(s=>s.sources.map(x=>x.id));
  const claimIds=unique(arr(e.claims,'claims').map(c=>{
    const n=id(c.id,/^C-[0-9]{3}$/,'claim');
    need(qs.includes(c.question),'unknown claim question');
    one(c.status,['supported','refuted','unknown'],'claim status');
    one(c.kind,['observation','inference','assumption'],'claim kind');
    for(const k of ['claim','reasoning','limits']) str(c[k],k);
    refs(c.sources,sourceIds,'claim sources');
    const relevant=streams.flatMap(s=>s.coverage.filter(x=>x.question===c.question).flatMap(x=>x.sources));
    need(c.sources.every(s=>relevant.includes(s)),'source not gathered for claim question');
    if(c.status!=='unknown') need(c.sources.length>0 && c.kind!=='assumption','material conclusion without evidence');
    if(c.status!=='unknown' && method.checks.find(x=>x.question===c.question).probeRequired)
      need(experiments.results.some(x=>x.question===c.question && x.status==='observed'),'required experiment unproved');
    return n;
  }),'claim IDs');
  for(const a of e.answers) {
    one(a.status,['supported','refuted','unknown'],'answer status');
    str(a.summary,'answer summary'); str(a.limits,'answer limits');
    exact(arr(a.claims,'answer claims'),e.claims.filter(c=>c.question===a.question).map(c=>c.id),'question claims');
    if(a.status!=='unknown') need(a.claims.length>0 && a.claims.every(i=>e.claims.find(c=>c.id===i).status!=='unknown'),'unsupported answer');
  }
  if(e.recommendation==='adopt') need(e.answers.every(a=>a.status!=='unknown'),'adoption with unresolved question');
  need(arr(e.alternatives,'alternatives').length>=2,'compare at least two alternatives (including status quo)');
  for(const a of e.alternatives) {str(a.name,'alternative');str(a.tradeoffs,'tradeoffs');refs(a.claims,claimIds,'alternative claims');}
  str(e.dissent,'dissent and uncertainty');
  return claimIds;
}
export function validateReview(r,role,input,qs,claims,prior,extra=[]) {
  bound(r,'ocelle-research-review/v1',role,input);
  need(r.reviewer===reviewer[role] && r.complete===true,'incomplete or wrong reviewer');
  exact(arr(r.coverage,'review coverage').map(x=>x.id),[...qs,...claims,...extra],'review inventory');
  for(const x of r.coverage) str(x.checked,'review evidence');
  unique(arr(r.findings,'findings').map(f=>{
    const n=id(f.id,new RegExp('^'+role.toUpperCase()+'-[0-9]{3}$'),'finding');
    one(f.severity,['blocking','note'],'finding severity');
    need([...qs,...claims,...extra,'methodology','report'].includes(f.target),'finding target');
    for(const k of ['finding','evidence','remedy']) str(f[k],k);
    return n;
  }),'finding IDs');
  if(role==='verify'){
    exact(arr(r.previous,'prior findings').map(x=>x.id),prior,'prior blockers');
    for(const x of r.previous){one(x.status,['resolved','unresolved'],'prior disposition');str(x.evidence,'prior verification');}
  }
}
function context(cwd) {
  const git=(...args)=>execFileSync('git',args,{cwd,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
  const root=git('rev-parse','--show-toplevel');
  need(resolve(cwd)===resolve(root),'run at worktree root');
  const branch=git('symbolic-ref','--short','HEAD');
  const match=/^research\/([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(branch);
  need(match,'dedicated research/<slug> branch required');
  const rel='knowledge/research/'+match[1], dir=join(root,rel);
  for(const p of ['knowledge','knowledge/research',rel]) {const f=join(root,p);if(existsSync(f))need(lstatSync(f).isDirectory(),'non-directory research path '+p);}
  const path=p=>join(dir,p);
  const read=p=>{const f=path(p);need(existsSync(f)&&lstatSync(f).isFile(),'missing or nonregular '+p);return readFileSync(f,'utf8');};
  const json=p=>JSON.parse(read(p));
  const hash=files=>digest(JSON.stringify(files.map(p=>[p,digest(read(p))])));
  const clean=()=>need(!git('status','--porcelain','--untracked-files=all'),'dirty worktree');
  const head=()=>git('rev-parse','HEAD');
  const within=()=>{
    clean();
    const m=json('mission.json');
    need(['ocelle-research-mission/v1','ocelle-research-mission/v2','ocelle-research-mission/v3','ocelle-research-mission/v4','ocelle-research-mission/v5'].includes(m.schema)&&m.slug===match[1]&&m.branch===branch,'mission identity mismatch');
    sha(m.base);str(m.question,'operator question');
    git('merge-base','--is-ancestor',m.base,head());
    need(git('log','--format=%H',m.base+'..HEAD','--',rel+'/mission.json').split('\n').length===1,'mission manifest must remain immutable');
    // No code, other mission, feature pointer, history merge or symlink changes.
    const changed=git('log','--format=','--name-only','--no-renames',m.base+'..HEAD').split('\n').filter(Boolean);
    need(changed.every(p=>p.startsWith(rel+'/')),'out-of-mission change since baseline');
    need(!git('rev-list','--merges',m.base+'..HEAD'),'merge in research mission');
    if(!m.schema.endsWith('/v1')) need(git('log','--format=','--name-status','--no-renames',m.base+'..HEAD').split('\n').filter(Boolean).every(x=>x.startsWith('A\t')),'research ledger is append-only');
    for(const line of git('ls-files','-s','--',rel).split('\n').filter(Boolean))
      need(line.startsWith('100644 '),'nonregular or executable mission file');
    return m;
  };
  const writeCommit=(p,data,msg)=>{
    clean();need(!existsSync(path(p)),'refusing overwrite '+p);
    mkdirSync(resolve(path(p),'..'),{recursive:true});writeFileSync(path(p),JSON.stringify(data,null,2)+'\n',{flag:'wx'});
    git('add','--',rel+'/'+p);git('commit','-s','-m',msg);clean();
  };
  const stage=(p)=>existsSync(path(p));
  const inspect=()=>{
    const manifest=within(),version=Number(manifest.schema.slice(-1)),v2=version>=2,v3=version>=3,v4=version>=4,v5=version>=5;
    const result={directory:rel,head:head(),version,next:'scope',round:0,ready:false,blocking:0};
    const roundDirs=stage('rounds')?readdirSync(path('rounds')):[];
    const allowed=new Set(['mission.json']);
    const finish=()=>{const files=git('ls-files','--',rel).split('\n').filter(Boolean).map(p=>p.slice(rel.length+1));need(files.every(p=>allowed.has(p)),'unexpected or out-of-order mission file');return result;};
    if(!stage('brief.json')) return finish();
    allowed.add('brief.json');
    const brief=json('brief.json'),qs=validateBrief(brief,hash(['mission.json']));result.questions=qs;
    if(v3){validateBriefV3(brief,qs);result.scope_exclusions=brief.scopeItems.filter(x=>x.disposition==='excluded');}
    if(v4){result.scope_items=includedScope(brief).map(x=>x.id);result.decision_policy=researchDecisionPolicy();result.method_challenge_inventory=[...qs,...challengeTopics(version),...result.scope_items];}
    result.next='methodology';
    const methodFiles=['mission.json','brief.json'];let method,methodPrior=[];
    for(let n=1;;n++){
      result.method_round=n;result.method_blockers=methodPrior;
      const mp=n===1?'methodology.json':'methodology-review/'+n+'-methodology.json';
      result.method_files=[...methodFiles];
      if(!stage(mp))return finish();
      allowed.add(mp);method=json(mp);validateMethod(method,hash(methodFiles),qs);methodFiles.push(mp);
      if(!v2)break;
      validateMethodV2(method);
      if(v3){validateMethodV3(method,qs);result.discovery_exclusions=method.discovery.filter(x=>x.disposition==='excluded').map(({question,topic,reason})=>({question,topic,reason}));}
      if(v4)validateMethodV4(method,brief);
      if(v5){
        validateMethodV5(method,brief);
        result.validation_scope=method.validationScope;result.validation_scenarios=method.validationScenarios;
        result.method_challenge_inventory=[...qs,...challengeTopics(version),...result.scope_items,...method.validationScenarios.map(x=>x.id)];
      }
      result.next='methodology-challenge';result.method_files=[...methodFiles];
      const rp='methodology-review/'+n+'-challenge.json';
      if(!stage(rp))return finish();
      allowed.add(rp);const receipt=json(rp);validateMethodChallenge(receipt,hash(methodFiles),qs,methodPrior,version,v4?[...result.scope_items,...(v5?method.validationScenarios.map(x=>x.id):[])]:[]);methodFiles.push(rp);
      methodPrior=[...receipt.previous.filter(x=>x.status==='unresolved').map(x=>x.id),...receipt.findings.filter(x=>x.severity==='blocking').map(x=>n+'/'+x.id)];
      result.method_blockers=methodPrior;
      if(!methodPrior.length)break;
      result.next='methodology';
    }
    const methodDigest=hash(methodFiles);result.method_digest=methodDigest;result.method_files=[...methodFiles];result.next='approve-methodology';
    if(!stage('methodology-approval.json'))return finish();
    allowed.add('methodology-approval.json');
    const approval=json('methodology-approval.json');need(approval.schema==='ocelle-research-method-approval/v1'&&approval.accepted_by==='human:operator'&&approval.input_digest===methodDigest,'stale methodology approval');
    result.next='begin-round';
    let prior=[],previousCandidate=null,previousEvidence=null,previousStreams=[],priorGroups=[],finalInputs=[];
    const alternativeHistory=new Map(),evidenceHistory=new Set();
    const sorted=roundDirs.map(x=>{need(/^[1-9][0-9]*$/.test(x),'invalid round directory');return Number(x);}).sort((a,b)=>a-b);
    exact(sorted,Array.from({length:sorted.length},(_,i)=>i+1),'round sequence');
    for(const n of sorted){
      need(result.next==='begin-round','round started before prior convergence check');
      result.round=n;if(v4){delete result.review_inventory;delete result.scope_uncovered;} const prefix='rounds/'+n+'/';const f=p=>prefix+p;
      const rjson=p=>json(f(p));const has=p=>stage(f(p));
      const round=rjson('round.json');allowed.add(f('round.json'));
      need(round.schema==='ocelle-research-round/v1'&&round.round===n&&round.method_digest===methodDigest&&JSON.stringify(round.previous)===JSON.stringify(prior),'invalid round start');
      if(v4)need(round.previous_candidate===previousCandidate,'invalid previous candidate digest');
      if(v5){need(same(round.previous_groups,priorGroups),'invalid previous remediation groups');result.previous_groups=priorGroups;delete result.remediation_groups;delete result.remediation_count;delete result.validation_uncovered;}
      const baseFiles=[...methodFiles,'methodology-approval.json',f('round.json')];
      const gatherDigest=hash(baseFiles);let streams=[],experiments,evidence,claims=[],reviews={},assessment;
      const probeFiles=[...baseFiles,f('stream-a.json'),f('stream-b.json')];
      const evidenceFiles=[...probeFiles,f('experiments.json')];
      const candidateFiles=[...evidenceFiles,f('evidence.json'),f('report.md')];
      for(const role of stages){
        result.next=role;
        const files=roundFile(role);
        if(!files.every(has)) return finish();
        files.forEach(p=>allowed.add(f(p)));
        if(role.startsWith('gather')){
          const s=rjson(files[0]);validateStream(s,role,gatherDigest,qs);if(v2)validateStreamV2(s,qs);if(v3)validateStreamV3(s,method);if(v4)validateStreamV4(s,brief,previousStreams.find(x=>x.role===role),evidenceHistory);if(v5)validateStreamV5(s);streams.push(s);
        } else if(role==='probe'){
          experiments=rjson(files[0]);validateExperiments(experiments,hash(probeFiles),method);if(v2)for(const x of experiments.results.filter(x=>x.status==='observed'))capture(x.capture,'probe '+x.question);
        } else if(role==='synthesize'){
          evidence=rjson(files[0]);claims=validateEvidence(evidence,hash(evidenceFiles),qs,streams,experiments,method);str(read(f('report.md')),'report');if(v2)assessment=validateEvidenceV2(evidence,qs,method,streams);if(v3)assessment=validateEvidenceV3(evidence,method,assessment);if(v4){assessment=validateEvidenceV4(evidence,brief,streams,assessment,previousEvidence,alternativeHistory);if(v5){assessment=validateEvidenceV5(evidence,method,assessment);result.validation_uncovered=evidence.validationCases.filter(x=>x.status==='uncovered').map(x=>x.id);}
          validateResearchInventory(read(f('report.md')),evidence,streams,experiments,v5?method:null);result.scope_uncovered=evidence.scopeCoverage.filter(x=>x.status==='uncovered').map(x=>x.id);result.review_inventory=[...qs,...claims,...assessment.covered];}
        } else {
          const inputs=role==='verify'?[...candidateFiles,...roles.slice(0,3).map(x=>f(roundFile(x)[0]))]:candidateFiles;
          const receipt=rjson(files[0]);validateReview(receipt,role,hash(inputs),qs,claims,prior,assessment?.covered??[]);reviews[role]=receipt;
        }
      }
      const blockers=roles.flatMap(role=>reviews[role].findings.filter(x=>x.severity==='blocking').map(x=>n+'/'+x.id));
      const open=reviews.verify.previous.filter(x=>x.status==='unresolved').map(x=>x.id);
      prior=[...open,...blockers];
      if(v5){priorGroups=validateBlockerGroups(reviews.verify.blockerGroups,prior);result.remediation_groups=priorGroups;result.remediation_count=priorGroups.length;}
      result.blocking=prior.length;result.blockers=prior;result.ready=prior.length===0;
      finalInputs=[...candidateFiles,...roles.map(x=>f(roundFile(x)[0]))];result.candidate_digest=hash(finalInputs);
      if(v4){previousCandidate=result.candidate_digest;previousEvidence=evidence;previousStreams=streams;for(const a of evidence.alternatives)alternativeHistory.set(a.id,a);for(const s of streams)for(const x of records(s))evidenceHistory.add(x.id);}
      result.recommendation=evidence.recommendation;result.unknown=evidence.answers.filter(a=>a.status==='unknown').map(a=>a.question);
      result.next=result.ready?'decision':'begin-round';result.reviews_ready=result.ready;
      if(v2){
        Object.assign(result,{adoptable:assessment.adoptable,pilotable:assessment.pilotable,selected:assessment.selected});
        if(result.ready){
          result.ready=false;result.next='freshness';
          const fp=f('freshness.json');
          if(!stage(fp))return finish();
          allowed.add(fp);
          const receipt=json(fp),fresh=validateFreshness(receipt,result.candidate_digest,streams,claims,method);
          if(v5)for(const x of [...receipt.sources,...receipt.searches])validateRetrievalCommand(x.capture.command,'freshness '+x.id);
          result.freshness_blockers=fresh.blocked;result.freshness_expires=fresh.expires;result.freshness_checked_at=fresh.checkedAt;
          finalInputs.push(fp);result.candidate_digest=hash(finalInputs);
          result.ready=fresh.blocked.length===0;result.next=result.ready?'decision':'freshness-blocked';
        }
      }
    }
    if(stage('decision.json')){
      need(result.ready,'decision on unready research');
      allowed.add('decision.json');const d=json('decision.json');
      need(d.schema==='ocelle-research-decision/v1'&&d.accepted_by==='human:operator'&&d.input_digest===result.candidate_digest,'stale decision');
      one(d.choice,['adopt','pilot','defer','decline'],'operator decision');
      need(d.choice!=='adopt'||result.unknown.length===0,'adoption with unknown questions');
      if(v2){const decided=timestamp(d.decidedAt);need(decided>=result.freshness_checked_at&&decided<=result.freshness_expires,'decision outside freshness window');need(d.choice!=='adopt'||result.adoptable,'adoption criteria not met');need(d.choice!=='pilot'||result.pilotable,'pilot needs viable selected alternative');}
      result.decision=d.choice;result.next=['adopt','pilot'].includes(d.choice)?'handoff':'complete';
      if(v5&&result.next==='handoff'){
        let priorHandoff=[];
        const handoffInputs=[...finalInputs,'decision.json'];
        result.handoff_inventory=[...handoffTopics,...method.validationScenarios.map(x=>x.id)];
        for(let n=1;;n++){
          result.handoff_round=n;result.handoff_blockers=priorHandoff;result.handoff_inputs=[...handoffInputs];result.next='handoff';
          const draft=handoffDraft(n),receipt=handoffReceipt(n);
          if(!stage(draft))return finish();
          allowed.add(draft);str(read(draft),'draft handoff');handoffInputs.push(draft);
          result.handoff_file=draft;result.handoff_inputs=[...handoffInputs];result.next='handoff-verify';
          if(!stage(receipt))return finish();
          allowed.add(receipt);
          const review=json(receipt);validateHandoffReview(review,hash(handoffInputs),result.handoff_inventory,priorHandoff);
          handoffInputs.push(receipt);
          priorHandoff=[...review.previous.filter(x=>x.status==='unresolved').map(x=>x.id),...review.findings.filter(x=>x.severity==='blocking').map(x=>n+'/'+x.id)];
          result.handoff_blockers=priorHandoff;result.handoff_review=receipt;
          if(!priorHandoff.length){result.next='complete';break;}
        }
      }else if(stage('handoff.md')){
        need(result.next==='handoff','handoff without adopt/pilot');allowed.add('handoff.md');str(read('handoff.md'),'handoff');result.next='complete';
      }
    }
    return finish();
  };
  const input=(role,s)=>{
    need(s.next===role,'expected '+s.next+', not '+role);
    const f=p=>'rounds/'+s.round+'/'+p, base=[...(s.method_files??[]),'methodology-approval.json',f('round.json')];
    const probe=[...base,f('stream-a.json'),f('stream-b.json')];
    const synthesis=[...probe,f('experiments.json')];
    const candidate=[...synthesis,f('evidence.json'),f('report.md')];
    let files,inputs;
    if(role==='scope'){files=['brief.json'];inputs=['mission.json'];}
    else if(role==='methodology'){files=[s.method_round===1?'methodology.json':'methodology-review/'+s.method_round+'-methodology.json'];inputs=s.method_files;}
    else if(role==='methodology-challenge'){files=['methodology-review/'+s.method_round+'-challenge.json'];inputs=s.method_files;}
    else if(role==='freshness'){files=[f('freshness.json')];inputs=[...candidate,...roles.map(x=>f(roundFile(x)[0]))];}
    else if(role==='handoff'||role==='handoff-verify'){
      if(s.version>=5){files=[role==='handoff'?handoffDraft(s.handoff_round):handoffReceipt(s.handoff_round)];inputs=s.handoff_inputs;}
      else {need(role==='handoff','legacy handoff has no independent gate');files=['handoff.md'];inputs=['decision.json'];}
    }
    else {need(stages.includes(role),'unknown role');files=roundFile(role).map(f);inputs=role.startsWith('gather')?base:role==='probe'?probe:role==='synthesize'?synthesis:role==='verify'?[...candidate,...roles.slice(0,3).map(x=>f(roundFile(x)[0]))]:candidate;}
    const previous=s.version>=4&&s.round>1?(role.startsWith('gather')?{previous_stream:rel+'/rounds/'+(s.round-1)+'/'+roundFile(role)[0]}:role==='synthesize'?{previous_evidence:rel+'/rounds/'+(s.round-1)+'/evidence.json'}:{}):{};
    return {...s,...previous,role,files:files.map(p=>rel+'/'+p),input_digest:hash(inputs)};
  };
  return {git,rel,dir,path,read,json,head,clean,inspect,input,writeCommit,hash,branch,slug:match[1]};
}
export function run(args,cwd=process.cwd()){
  const [cmd,...a]=args;
  if(cmd==='decision-policy'){need(!a.length,'decision-policy takes no arguments');return researchDecisionPolicy();}
  const c=context(cwd);
  if(cmd==='render-inventory'){
    need(a.length===1&&/^[1-9][0-9]*$/.test(a[0]),'render-inventory <round>');
    const manifest=c.json('mission.json');need(['ocelle-research-mission/v4','ocelle-research-mission/v5'].includes(manifest.schema),'render-inventory requires v4+');
    const prefix='rounds/'+a[0];
    for(const dir of ['rounds',prefix])need(lstatSync(c.path(dir)).isDirectory(),'non-directory round path');
    const method=manifest.schema.endsWith('/v5')?(()=>{
      // Render while evidence.json is not yet committed. Approval pins the last complete method.
      const revisions=existsSync(c.path('methodology-review'))?readdirSync(c.path('methodology-review')).filter(x=>/^[1-9][0-9]*-methodology\.json$/.test(x)).map(x=>Number(x.split('-')[0])):[];
      return c.json(revisions.length?'methodology-review/'+Math.max(...revisions)+'-methodology.json':'methodology.json');
    })():null;
    return renderResearchInventory(c.json(prefix+'/evidence.json'),['stream-a.json','stream-b.json'].map(p=>c.json(prefix+'/'+p)),c.json(prefix+'/experiments.json'),method);
  }
  if(cmd==='init'){
    c.clean();need(a.length===1,'init requires one operator question');str(a[0],'question');need(!existsSync(c.dir),'mission directory already exists');
    c.writeCommit('mission.json',{schema:'ocelle-research-mission/v5',branch:c.branch,slug:c.slug,base:c.head(),question:a[0]},'docs(research): initialize mission');
    return c.inspect();
  }
  if(cmd==='check'){
    need(a.length===2,'check <role> <prior-head>');const [role,old]=a;sha(old);
    need(c.git('rev-parse','HEAD^')===old,'role must write exactly one commit on prior head');
    need(c.git('log','-1','--format=%B').includes('Signed-off-by:'),'role commit missing signoff');
    const s=c.inspect(),f=p=>c.rel+'/rounds/'+s.round+'/'+p;
    const challengeRound=s.next==='methodology'?s.method_round-1:s.method_round;
    const files=role==='scope'?[c.rel+'/brief.json']:role==='methodology'?[c.rel+'/'+(s.method_round===1?'methodology.json':'methodology-review/'+s.method_round+'-methodology.json')]:role==='methodology-challenge'?[c.rel+'/methodology-review/'+challengeRound+'-challenge.json']:role==='freshness'?[f('freshness.json')]:role==='handoff'?[c.rel+'/'+(s.version>=5?handoffDraft(s.handoff_round):'handoff.md')]:role==='handoff-verify'&&s.version>=5?[c.rel+'/'+s.handoff_review]:roundFile(role)?.map(f);
    need(files,'unknown role');const diff=c.git('diff','--name-status','--no-renames',old,'HEAD').split('\n').filter(Boolean);
    need(diff.every(x=>x.startsWith('A\t')),'role may only add its new files');exact(diff.map(x=>x.slice(2)),files,'role scope');
    return s;
  }
  const s=c.inspect();
  if(cmd==='status')return s;
  if(cmd==='require-method-ready'){need(s.next==='approve-methodology','methodology challenge not ready; resolve blockers or stop');return s;}
  if(cmd==='input'){need(a.length===1,'input <role>');return c.input(a[0],s);}
  if(cmd==='approve-methodology'){
    need(s.next==='approve-methodology'&&a.length===1&&a[0]===s.method_digest,'methodology approval must match reviewed digest');
    c.writeCommit('methodology-approval.json',{schema:'ocelle-research-method-approval/v1',accepted_by:'human:operator',input_digest:a[0]},'docs(research): record operator methodology approval');
  } else if(cmd==='begin-round'){
    need(s.next==='begin-round'&&a.length===0,'cannot start next round');
    c.writeCommit('rounds/'+(s.round+1)+'/round.json',{schema:'ocelle-research-round/v1',round:s.round+1,method_digest:s.method_digest,previous:s.blockers??[],...(s.version>=4?{previous_candidate:s.candidate_digest??null}:{}),...(s.version>=5?{previous_groups:s.remediation_groups??[]}: {})},'docs(research): open review round '+(s.round+1));
  } else if(cmd==='require-ready'){
    need(s.next==='decision'&&s.ready,'research not ready; resolve blockers or stop');
    need(s.version===1||Date.now()<=s.freshness_expires,'freshness expired; stop and restart research from new baseline');return s;
  } else if(cmd==='decide'){
    need(s.next==='decision'&&s.ready&&a.length===2&&a[0]===s.candidate_digest,'decision must match ready reviewed digest');
    need(s.version===1||Date.now()<=s.freshness_expires,'freshness expired; stop and restart research from new baseline');
    const choice=one(a[1],['adopt','pilot','defer','decline'],'decision');
    need(choice!=='adopt'||s.unknown.length===0,'unknown answers cannot be adopted');
    if(s.version>=2){need(choice!=='adopt'||s.adoptable,'adoption criteria not met');need(choice!=='pilot'||s.pilotable,'pilot needs viable selected alternative');}
    c.writeCommit('decision.json',{schema:'ocelle-research-decision/v1',accepted_by:'human:operator',input_digest:a[0],choice,...(s.version>=2?{decidedAt:new Date().toISOString()}:{})},'docs(research): record operator '+choice);
  } else if(cmd==='require-complete'){
    need(s.next==='complete','research handoff not complete');return s;
  } else fail('unknown command');
  return c.inspect();
}
if(process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  try{const result=run(process.argv.slice(2));console.log(typeof result==='string'?result:JSON.stringify(result));}catch(e){console.error(e.message);process.exitCode=1;}
}
