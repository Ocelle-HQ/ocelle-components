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
const challengeTopics=version=>version>=3?[...methodTopics,...v3Topics]:methodTopics;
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
export function validateMethodChallenge(r,input,qs,prior,version=2) {
  bound(r,'ocelle-research-method-challenge/v2','methodology-challenge',input);
  need(r.reviewer==='tester-timmy'&&r.complete===true,'independent methodology challenge incomplete');
  exact(arr(r.coverage,'method challenge coverage').map(x=>x.id),[...qs,...challengeTopics(version)],'method challenge coverage');
  for(const x of r.coverage) str(x.checked,'challenge evidence');
  unique(arr(r.findings,'method findings').map(f=>{
    need([...qs,...challengeTopics(version)].includes(f.target),'method challenge target');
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
  const adoptable=Boolean(selected&&selected.feasibility.status==='supported'&&selected.criteria.every(c=>!method.checks.find(k=>k.question===c.question).mandatory||c.status==='pass')&&selected.lifecycle.every(l=>['supported','not-applicable'].includes(l.status))&&e.answers.every(a=>a.status!=='unknown'));
  if(e.recommendation==='adopt') need(adoptable,'adoption requires supported feasibility, passing mandatory criteria, resolved lifecycle and answers');
  if(e.recommendation==='pilot') need(selected.feasibility.status!=='refuted','cannot pilot refuted feasibility');
  return {adoptable,selected:e.selected,pilotable:Boolean(selected&&selected.feasibility.status!=='refuted'),covered};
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
    need(['ocelle-research-mission/v1','ocelle-research-mission/v2','ocelle-research-mission/v3'].includes(m.schema)&&m.slug===match[1]&&m.branch===branch,'mission identity mismatch');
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
    const manifest=within(),version=Number(manifest.schema.slice(-1)),v2=version>=2,v3=version>=3;
    const result={directory:rel,head:head(),version,next:'scope',round:0,ready:false,blocking:0};
    const roundDirs=stage('rounds')?readdirSync(path('rounds')):[];
    const allowed=new Set(['mission.json']);
    const finish=()=>{const files=git('ls-files','--',rel).split('\n').filter(Boolean).map(p=>p.slice(rel.length+1));need(files.every(p=>allowed.has(p)),'unexpected or out-of-order mission file');return result;};
    if(!stage('brief.json')) return finish();
    allowed.add('brief.json');
    const brief=json('brief.json'),qs=validateBrief(brief,hash(['mission.json']));result.questions=qs;
    if(v3){validateBriefV3(brief,qs);result.scope_exclusions=brief.scopeItems.filter(x=>x.disposition==='excluded');}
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
      result.next='methodology-challenge';result.method_files=[...methodFiles];
      const rp='methodology-review/'+n+'-challenge.json';
      if(!stage(rp))return finish();
      allowed.add(rp);const receipt=json(rp);validateMethodChallenge(receipt,hash(methodFiles),qs,methodPrior,version);methodFiles.push(rp);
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
    let prior=[];
    const sorted=roundDirs.map(x=>{need(/^[1-9][0-9]*$/.test(x),'invalid round directory');return Number(x);}).sort((a,b)=>a-b);
    exact(sorted,Array.from({length:sorted.length},(_,i)=>i+1),'round sequence');
    for(const n of sorted){
      need(result.next==='begin-round','round started before prior convergence check');
      result.round=n; const prefix='rounds/'+n+'/';const f=p=>prefix+p;
      const rjson=p=>json(f(p));const has=p=>stage(f(p));
      const round=rjson('round.json');allowed.add(f('round.json'));
      need(round.schema==='ocelle-research-round/v1'&&round.round===n&&round.method_digest===methodDigest&&JSON.stringify(round.previous)===JSON.stringify(prior),'invalid round start');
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
          const s=rjson(files[0]);validateStream(s,role,gatherDigest,qs);if(v2)validateStreamV2(s,qs);if(v3)validateStreamV3(s,method);streams.push(s);
        } else if(role==='probe'){
          experiments=rjson(files[0]);validateExperiments(experiments,hash(probeFiles),method);if(v2)for(const x of experiments.results.filter(x=>x.status==='observed'))capture(x.capture,'probe '+x.question);
        } else if(role==='synthesize'){
          evidence=rjson(files[0]);claims=validateEvidence(evidence,hash(evidenceFiles),qs,streams,experiments,method);str(read(f('report.md')),'report');if(v2)assessment=validateEvidenceV2(evidence,qs,method,streams);if(v3)assessment=validateEvidenceV3(evidence,method,assessment);
        } else {
          const inputs=role==='verify'?[...candidateFiles,...roles.slice(0,3).map(x=>f(roundFile(x)[0]))]:candidateFiles;
          const receipt=rjson(files[0]);validateReview(receipt,role,hash(inputs),qs,claims,prior,assessment?.covered??[]);reviews[role]=receipt;
        }
      }
      const blockers=roles.flatMap(role=>reviews[role].findings.filter(x=>x.severity==='blocking').map(x=>n+'/'+x.id));
      const open=reviews.verify.previous.filter(x=>x.status==='unresolved').map(x=>x.id);
      prior=[...open,...blockers];
      result.blocking=prior.length;result.blockers=prior;result.ready=prior.length===0;
      result.candidate_digest=hash([...candidateFiles,...roles.map(x=>f(roundFile(x)[0]))]);
      result.recommendation=evidence.recommendation;result.unknown=evidence.answers.filter(a=>a.status==='unknown').map(a=>a.question);
      result.next=result.ready?'decision':'begin-round';result.reviews_ready=result.ready;
      if(v2){
        Object.assign(result,{adoptable:assessment.adoptable,pilotable:assessment.pilotable,selected:assessment.selected});
        if(result.ready){
          result.ready=false;result.next='freshness';
          const fp=f('freshness.json');
          if(!stage(fp))return finish();
          allowed.add(fp);
          const fresh=validateFreshness(json(fp),result.candidate_digest,streams,claims,method);
          result.freshness_blockers=fresh.blocked;result.freshness_expires=fresh.expires;result.freshness_checked_at=fresh.checkedAt;
          result.candidate_digest=hash([...candidateFiles,...roles.map(x=>f(roundFile(x)[0])),fp]);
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
      if(stage('handoff.md')){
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
    else if(role==='handoff'){files=['handoff.md'];inputs=['decision.json'];}
    else {need(stages.includes(role),'unknown role');files=roundFile(role).map(f);inputs=role.startsWith('gather')?base:role==='probe'?probe:role==='synthesize'?synthesis:role==='verify'?[...candidate,...roles.slice(0,3).map(x=>f(roundFile(x)[0]))]:candidate;}
    return {...s,role,files:files.map(p=>rel+'/'+p),input_digest:hash(inputs)};
  };
  return {git,rel,dir,path,head,clean,inspect,input,writeCommit,hash,branch,slug:match[1]};
}
export function run(args,cwd=process.cwd()){
  const [cmd,...a]=args,c=context(cwd);
  if(cmd==='init'){
    c.clean();need(a.length===1,'init requires one operator question');str(a[0],'question');need(!existsSync(c.dir),'mission directory already exists');
    c.writeCommit('mission.json',{schema:'ocelle-research-mission/v3',branch:c.branch,slug:c.slug,base:c.head(),question:a[0]},'docs(research): initialize mission');
    return c.inspect();
  }
  if(cmd==='check'){
    need(a.length===2,'check <role> <prior-head>');const [role,old]=a;sha(old);
    need(c.git('rev-parse','HEAD^')===old,'role must write exactly one commit on prior head');
    need(c.git('log','-1','--format=%B').includes('Signed-off-by:'),'role commit missing signoff');
    const s=c.inspect(),f=p=>c.rel+'/rounds/'+s.round+'/'+p;
    const challengeRound=s.next==='methodology'?s.method_round-1:s.method_round;
    const files=role==='scope'?[c.rel+'/brief.json']:role==='methodology'?[c.rel+'/'+(s.method_round===1?'methodology.json':'methodology-review/'+s.method_round+'-methodology.json')]:role==='methodology-challenge'?[c.rel+'/methodology-review/'+challengeRound+'-challenge.json']:role==='freshness'?[f('freshness.json')]:role==='handoff'?[c.rel+'/handoff.md']:roundFile(role)?.map(f);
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
    c.writeCommit('rounds/'+(s.round+1)+'/round.json',{schema:'ocelle-research-round/v1',round:s.round+1,method_digest:s.method_digest,previous:s.blockers??[]},'docs(research): open review round '+(s.round+1));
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
  try{console.log(JSON.stringify(run(process.argv.slice(2))));}catch(e){console.error(e.message);process.exitCode=1;}
}
