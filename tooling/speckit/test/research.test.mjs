import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, realpathSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { run, validateStream, validateEvidence, validateExperiments, validateReview, validateMethodV2, validateMethodChallenge, validateStreamV2, validateEvidenceV2, validateFreshness, researchDecisionPolicy, validateMethodV4, validateStreamV4, validateEvidenceV4, renderResearchInventory, validateResearchInventory, validateMethodV5, validateStreamV5, validateEvidenceV5, validateBlockerGroups, validateHandoffReview, validateMethodV6, validateRetrievalControls, validateConsolidationDraft, validateMethodV7, parseLegacyScenarios, acceptedConsolidation, validateConsolidationReview } from '../bin/research.mjs';

import {run as runValidation} from '../bin/validation.mjs';

const make=()=>{
  const cwd=realpathSync(mkdtempSync(join(tmpdir(),'ocelle-research-test-')));
  const git=(...args)=>execFileSync('git',args,{cwd,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
  git('init','-q','-b','main');git('config','user.name','Fixture');git('config','user.email','fixture@example.invalid');
  writeFileSync(join(cwd,'production.ts'),'existing');git('add','.');git('commit','-qm','base');
  git('switch','-qc','research/fixture');
  const r=(...args)=>run(args,cwd);
  const commit=(files,msg='role')=>{for(const [p,data] of Object.entries(files)){const f=join(cwd,p);mkdirSync(dirname(f),{recursive:true});writeFileSync(f,typeof data==='string'?data:JSON.stringify(data,null,2)+'\n');}git('add','-A');git('commit','-sm',msg);};
  const role=(name,body,extra)=>{const i=r('input',name);const data=typeof body==='function'?body(i):body;commit(Object.fromEntries(i.files.map((p,j)=>[p,j===0?{role:name,input_digest:i.input_digest,...data}:extra])));return r('check',name,i.head);};
  const setup=(probeRequired=false)=>{
    // Exercise the historical on-disk format without offering a v1 initialization bypass.
    commit({'knowledge/research/fixture/mission.json':{schema:'ocelle-research-mission/v1',branch:'research/fixture',slug:'fixture',base:git('rev-parse','HEAD'),question:'What option meets the criterion?'}});
    role('scope',{schema:'ocelle-research-brief/v1',decision:'select an option',scope:'one capability',nonGoals:'implementation',constraints:'no writes outside dossier',questions:[{id:'Q-001',question:'Does it fit?'}]});
    const s=role('methodology',{schema:'ocelle-research-method/v1',budget:'one hour',sourcePolicy:'primary',freshnessPolicy:'current revision',selectionPolicy:'counterexamples',limitations:'one product',checks:[{question:'Q-001',method:'compare official API',criterion:'supports required capability',negativeControl:'check unsupported case',probeRequired}]});
    assert.throws(()=>r('approve-methodology','a'.repeat(64)),/digest/);
    r('approve-methodology',s.method_digest);r('begin-round');
  };
  const stream=(name)=>role(name,{schema:'ocelle-research-stream/v1',sources:[{id:(name==='gather-a'?'A':'B')+'-S001',kind:'primary',url:'https://example.invalid/docs',accessed:'2020-01-01',version:'1',locator:'API',observation:'supports X',limitations:'version 1 only'}],coverage:[{question:'Q-001',sources:[(name==='gather-a'?'A':'B')+'-S001'],notes:'checked docs'}]});
  const candidate=(status='supported',results=[])=>{
    stream('gather-a');stream('gather-b');
    role('probe',{schema:'ocelle-research-experiments/v1',results});
    role('synthesize',{schema:'ocelle-research-evidence/v1',recommendation:status==='unknown'?'defer':'adopt',answers:[{question:'Q-001',status,summary:'answer',limits:'bounded',claims:['C-001']}],claims:[{id:'C-001',question:'Q-001',status,kind:'observation',claim:'supports X',reasoning:'docs',limits:'one version',sources:status==='unknown'?[]:['A-S001','B-S001']}],alternatives:[{name:'status quo',tradeoffs:'current behavior',claims:[]},{name:'option',tradeoffs:'capability',claims:['C-001']}],dissent:'none identified; versions limited'},'# Report\nC-001, Q-001.');
  };
  const review=(name,findings=[],previous=[])=>role(name,{schema:'ocelle-research-review/v1',reviewer:{fresh:'refuter-rik',architecture:'architect-andy',testing:'tester-timmy',verify:'verifier-vera'}[name],complete:true,coverage:[{id:'Q-001',checked:'checked answer at pinned source'},{id:'C-001',checked:'checked cited document'}],findings,...(name==='verify'?{previous}:{})});
  const reviews=(findings=[],previous=[])=>{review('fresh',findings);review('architecture');review('testing');return review('verify',[],previous);};
  return {cwd,git,r,commit,role,setup,stream,candidate,review,reviews,close:()=>rmSync(cwd,{recursive:true,force:true})};
};
const blocker={id:'FRESH-001',severity:'blocking',target:'Q-001',finding:'insufficient evidence',evidence:'source mismatch',remedy:'recheck version'};
test('full standalone adopted dossier, bound human decision, draft-only handoff',()=>{
  const f=make();try{
    f.setup();f.candidate();const s=f.reviews();
    assert.equal(s.ready,true);assert.equal(f.r('require-ready').round,1);
    assert.throws(()=>f.r('decide','a'.repeat(64),'adopt'),/digest/);
    f.r('decide',s.candidate_digest,'adopt');
    assert.throws(()=>f.r('require-complete'),/not complete/);
    const i=f.r('input','handoff');f.commit({[i.files[0]]:'# Draft ADR and issue proposal; no authorization.'});
    f.r('check','handoff',i.head);assert.equal(f.r('require-complete').decision,'adopt');
    assert.equal(readFileSync(join(f.cwd,'production.ts'),'utf8'),'existing');
  }finally{f.close();}
});
test('blocked round cannot be accepted; next round requires exact previous blocker resolution',()=>{
  const f=make();try{
    f.setup();f.candidate();const s=f.reviews([blocker]);
    assert.equal(s.ready,false);assert.equal(s.blocking,1);
    assert.throws(()=>f.r('require-ready'),/not ready/);
    assert.throws(()=>f.r('decide',s.candidate_digest,'pilot'),/ready/);
    f.r('begin-round');f.candidate();const second=f.reviews([],[{id:'1/FRESH-001',status:'unresolved',evidence:'still absent'}]);
    assert.equal(second.blocking,1);
    f.r('begin-round');f.candidate();const third=f.reviews([],[{id:'1/FRESH-001',status:'resolved',evidence:'independently verified actual source'}]);
    assert.equal(third.ready,true);assert.equal(third.round,3);
  }finally{f.close();}
});
test('unknown is honest outcome, cannot adopt; defer completes without handoff',()=>{
  const f=make();try{
    f.setup(true);f.candidate('unknown',[{question:'Q-001',status:'not-run',method:'probe',limits:'authorization unavailable',result:'not observed'}]);const s=f.reviews();
    assert.deepEqual(s.unknown,['Q-001']);
    assert.throws(()=>f.r('decide',s.candidate_digest,'adopt'),/unknown/);
    f.r('decide',s.candidate_digest,'defer');assert.equal(f.r('require-complete').next,'complete');
    assert.throws(()=>f.r('input','handoff'),/expected complete/);
  }finally{f.close();}
});
test('stale methodology, candidate, missing review and wrong role fail closed',()=>{
  const f=make();try{
    f.setup();f.candidate();f.review('fresh');assert.throws(()=>f.r('require-ready'),/not ready/);
    assert.throws(()=>f.r('input','verify'),/expected architecture/);
    f.review('architecture');f.review('testing');f.review('verify');
    f.commit({'knowledge/research/fixture/rounds/1/report.md':'changed after review'});
    assert.throws(()=>f.r('require-ready'),/stale/);
  }finally{f.close();}
});
test('wrong branch, dirty state, historical out-of-scope edit and role extra file rejected',()=>{
  const f=make();try{
    f.git('switch','main');assert.throws(()=>f.r('init','question'),/dedicated/);
    f.git('switch','research/fixture');f.r('init','question','--baseline',f.git('rev-parse','HEAD'));
    writeFileSync(join(f.cwd,'production.ts'),'modified');
    assert.throws(()=>f.r('status'),/dirty/);
    f.git('add','production.ts');f.git('commit','-sm','out of scope');
    f.commit({'production.ts':'existing'});assert.throws(()=>f.r('status'),/out-of-mission/);
  }finally{f.close();}
  const g=make();try{
    g.r('init','question','--baseline',g.git('rev-parse','HEAD'));const i=g.r('input','scope');
    g.commit({[i.files[0]]:{schema:'ocelle-research-brief/v1',role:'scope',input_digest:i.input_digest,decision:'d',scope:'s',nonGoals:'n',constraints:'c',questions:[{id:'Q-001',question:'x'}],scopeItems:[{id:'SCOPE-001',request:'x',disposition:'included',reason:'requested',questions:['Q-001']}]},'knowledge/research/fixture/unexpected.md':'x'});
    assert.throws(()=>g.r('check','scope',i.head),/unexpected/);
  }finally{g.close();}
});
test('stream sources and evidence validation reject fake links, dangling refs, vacuous CI and missing inventory',()=>{
  const d='digest',q=['Q-001'];
  const s={schema:'ocelle-research-stream/v1',role:'gather-a',input_digest:d,sources:[{id:'A-S001',kind:'primary',url:'https://example.invalid/doc',accessed:'2020-01-01',version:'1',locator:'p',observation:'o',limitations:'l'}],coverage:[{question:q[0],sources:['A-S001'],notes:'n'}]};
  validateStream(s,'gather-a',d,q);
  for(const mutate of [x=>x.sources[0].url='file:///etc/passwd',x=>x.sources[0].accessed='2020-02-31',x=>x.coverage=[],x=>x.coverage[0].sources=['B-S001']]){
    const x=structuredClone(s);mutate(x);assert.throws(()=>validateStream(x,'gather-a',d,q));
  }
  const method={checks:[{question:q[0],probeRequired:true}]};
  const p={schema:'ocelle-research-experiments/v1',role:'probe',input_digest:d,results:[{question:q[0],status:'observed',method:'probe',limits:'bounded',result:'observed',mode:'ci',revision:'a'.repeat(40),repository:'https://github.com/x/y',versions:'pinned',command:'test',expected:'pass',actual:'pass',negativeControl:'fail as expected',outputLocator:'job log',run:'https://github.com/x/y/actions/runs/123',jobs:[{name:'test',head:'a'.repeat(40),status:'completed',conclusion:'success'}]}]};
  validateExperiments(p,d,method);
  for(const mutate of [x=>x.results=[],x=>x.results[0].jobs=[],x=>x.results[0].jobs[0].head='b'.repeat(40),x=>x.results[0].jobs[0].conclusion='skipped']){
    const x=structuredClone(p);mutate(x);assert.throws(()=>validateExperiments(x,d,method));
  }
  const e={schema:'ocelle-research-evidence/v1',role:'synthesize',input_digest:d,recommendation:'adopt',answers:[{question:q[0],status:'supported',summary:'s',limits:'l',claims:['C-001']}],claims:[{id:'C-001',question:q[0],status:'supported',kind:'observation',claim:'c',reasoning:'r',limits:'l',sources:['A-S001']}],alternatives:[{name:'stay',tradeoffs:'t',claims:[]},{name:'go',tradeoffs:'t',claims:['C-001']}],dissent:'d'};
  validateEvidence(e,d,q,[s],p,method);
  for(const mutate of [x=>x.claims[0].sources=[],x=>x.claims[0].kind='assumption',x=>x.answers=[],x=>x.claims[0].sources=['B-S001']]){
    const x=structuredClone(e);mutate(x);assert.throws(()=>validateEvidence(x,d,q,[s],p,method));
  }
  assert.throws(()=>validateEvidence(e,d,q,[s],{results:[{question:q[0],status:'not-run'}]},method),/unproved/);
  const r={schema:'ocelle-research-review/v1',role:'verify',input_digest:d,reviewer:'verifier-vera',complete:true,coverage:[{id:'Q-001',checked:'q'},{id:'C-001',checked:'c'}],findings:[],previous:[]};
  assert.throws(()=>validateReview(r,'verify',d,q,['C-001'],['1/FRESH-001']),/inventory/);
  assert.throws(()=>validateReview({...r,coverage:[r.coverage[0]]},'verify',d,q,['C-001'],[]),/inventory/);
});
test('native wiring and source/installed/generated parity, no delivery dispatch',()=>{
  const file=p=>readFileSync(new URL('../../../'+p,import.meta.url),'utf8');
  const source=file('tooling/speckit/workflows/ocelle-research/workflow.yml');
  assert.equal(source,file('.specify/workflows/ocelle-research/workflow.yml'));
  assert.equal(file('tooling/speckit/extensions/research/extension.yml'),file('.specify/extensions/research/extension.yml'));
  assert.equal(file('tooling/speckit/extensions/research/commands/speckit.research.step.md'),file('.specify/extensions/research/commands/speckit.research.step.md'));
  assert.equal(file('.claude/skills/speckit-research-step/SKILL.md'),file('.specify/extensions/research/.specify-dev/agent-commands/claude/speckit-research-step/SKILL.md'));
  for(const role of ['scope','methodology','methodology-challenge','gather-a','gather-b','probe','synthesize','fresh','architecture','testing','verify','freshness','handoff','handoff-verify']){
    assert.ok(source.includes('input '+role)&&source.includes('check '+role+' {{'));
  }
  assert.ok(source.indexOf('require-ready')<source.indexOf('id: operator-decision'));
  assert.ok(source.indexOf('id: methodology-gate')<source.indexOf('approve-methodology'));
  assert.ok(!source.includes('workflow: "ocelle-sdd"')&&!source.includes('workflow: "ocelle-implement"'));
  assert.equal(JSON.parse(file('.specify/workflows/workflow-registry.json')).workflows['ocelle-research'].version,'7.0.0');
  assert.ok(source.includes("steps.methodology-check.output.data.next == 'methodology-challenge'"));
  assert.ok(!source.includes('output.data.version == 2'));
  assert.ok(source.includes("steps.handoff-check.output.data.next == 'handoff-verify'"));
  assert.ok(source.indexOf('check handoff-verify')<source.indexOf('require-complete'));
  assert.equal(JSON.parse(file('.specify/extensions/.registry')).extensions.research.version,'7.0.0');
  assert.equal(JSON.parse(file('.specify/extensions/.registry')).extensions.research.manifest_hash,'sha256:'+createHash('sha256').update(file('tooling/speckit/extensions/research/extension.yml')).digest('hex'));
  assert.deepEqual(JSON.parse(file('.specify/extensions/.registry')).extensions.research.registered_commands.claude,['speckit.research.step']);
});

const sha256=s=>createHash('sha256').update(s).digest('hex');
const cap=(raw='retrieved source content')=>({observedAt:new Date().toISOString(),raw,sha256:sha256(raw),command:'read resource',scope:'one resource',redactions:'none'});
const methodV2={schema:'ocelle-research-method/v1',budget:'one hour',sourcePolicy:'primary',freshnessPolicy:'current revision',selectionPolicy:'same criteria for all',limitations:'one product',freshnessMaxHours:24,feasibilityPolicy:'compare current state separately from proposed mechanisms',checks:[{question:'Q-001',method:'compare designs',criterion:'supports required capability',negativeControl:'unsupported case',probeRequired:false,mandatory:true}]};
const methodCoverage=['Q-001','symmetry','falsifiability','feasibility','sources','probes','budget'].map(id=>({id,checked:'specific check: '+id}));
const challenge=(findings=[],previous=[])=>({schema:'ocelle-research-method-challenge/v2',reviewer:'tester-timmy',complete:true,coverage:methodCoverage,findings,previous});
const methodBlocker={id:'METHOD-001',severity:'blocking',target:'symmetry',finding:'criteria favor status quo',evidence:'criterion requires existing implementation',remedy:'evaluate design feasibility independently'};
const source=(prefix)=>({id:prefix+'-S001',kind:'repository',url:'https://github.com/x/y/blob/'+'a'.repeat(40)+'/file',revision:'a'.repeat(40),accessed:new Date().toISOString().slice(0,10),version:'pinned',locator:'file:1',observation:'supports X',limitations:'one revision',recheck:{url:'https://github.com/x/y',ref:'main'},capture:{...cap(),kind:'excerpt'}});
const streamV2=prefix=>({schema:'ocelle-research-stream/v1',role:prefix==='A'?'gather-a':'gather-b',sources:[source(prefix)],coverage:[{question:'Q-001',sources:[prefix+'-S001'],notes:'checked file'}],searches:[{id:prefix+'-SEARCH-001',questions:['Q-001'],status:'observed',...cap(''),command:'git grep X',scope:'pinned tree',exitCode:1}]});
const assessment=(status='supported')=>({status,reason:'checked evidence',claims:['C-001']});
const topics=['state','change','invalidation','rollback','access-isolation','recovery'];
const alt=(number,kind)=>({id:'ALT-00'+number,kind,name:kind,tradeoffs:'bounded options',benefits:'benefit',costs:'cost',risks:'risk',claims:['C-001'],feasibility:assessment(),criteria:[{question:'Q-001',...assessment('pass')}],lifecycle:topics.map(topic=>({topic,...assessment()}))});
const evidenceV2=()=>({schema:'ocelle-research-evidence/v1',recommendation:'adopt',selected:'ALT-002',answers:[{question:'Q-001',status:'supported',summary:'answer',limits:'bounded',claims:['C-001']}],claims:[{id:'C-001',question:'Q-001',status:'supported',kind:'observation',claim:'supports X',reasoning:'docs',limits:'one version',sources:['A-S001','B-S001'],absence:false,searches:[],alternatives:['ALT-001','ALT-002']}],alternatives:[alt(1,'status-quo'),alt(2,'proposal')],dissent:'limits retained'});
const freshRecord=(impact='unchanged')=>{const sources=['A','B'].map(p=>({id:p+'-S001',url:'https://github.com/x/y',ref:'main',revision:impact==='unchanged'?'a'.repeat(40):'b'.repeat(40),impact,comparison:'compared relevant changes',claims:['C-001'],capture:cap()}));const searches=['A','B'].map(p=>({id:p+'-SEARCH-001',command:'git grep X',scope:'pinned tree',impact,comparison:'reran at current ref',claims:[],exitCode:1,capture:cap('')}));return {schema:'ocelle-research-freshness/v2',reviewer:'verifier-vera',complete:true,sources,searches,checkedAt:new Date().toISOString()};};
function initV2(f){
  f.commit({'knowledge/research/fixture/mission.json':{schema:'ocelle-research-mission/v2',branch:'research/fixture',slug:'fixture',base:f.git('rev-parse','HEAD'),question:'What option meets criterion?'}});
  assert.equal(f.r('status').version,2);
}
function setupV2(f,blocked=false){
  initV2(f);
  f.role('scope',{schema:'ocelle-research-brief/v1',decision:'select an option',scope:'one capability',nonGoals:'implementation',constraints:'no writes outside dossier',questions:[{id:'Q-001',question:'Does it fit?'}]});
  let s=f.role('methodology',methodV2);assert.equal(s.next,'methodology-challenge');
  assert.throws(()=>f.r('approve-methodology','a'.repeat(64)),/approval/);
  assert.throws(()=>f.r('require-method-ready'),/not ready/);
  s=f.role('methodology-challenge',challenge(blocked?[methodBlocker]:[]));
  if(blocked){
    assert.equal(s.next,'methodology');assert.deepEqual(s.method_blockers,['1/METHOD-001']);
    f.role('methodology',{...methodV2,selectionPolicy:'revised symmetric criteria'});
    s=f.role('methodology-challenge',challenge([],[{id:'1/METHOD-001',status:'resolved',evidence:'verified revised symmetric criteria'}]));
    assert.equal(s.method_round,2);
  }
  assert.equal(s.next,'approve-methodology');assert.equal(f.r('require-method-ready').method_digest,s.method_digest);
  f.r('approve-methodology',s.method_digest);f.r('begin-round');
}
function roundV2(f,e=evidenceV2()){
  f.role('gather-a',streamV2('A'));f.role('gather-b',streamV2('B'));f.role('probe',{schema:'ocelle-research-experiments/v1',results:[]});
  f.role('synthesize',e,'# Matrix report');
  const coverage=['Q-001','C-001',...e.alternatives.flatMap(a=>[a.id+'/feasibility',a.id+'/Q-001',...topics.map(t=>a.id+'/lifecycle/'+t)])].map(id=>({id,checked:'verified '+id}));
  for(const [role,reviewer] of Object.entries({fresh:'refuter-rik',architecture:'architect-andy',testing:'tester-timmy',verify:'verifier-vera'}))f.role(role,{schema:'ocelle-research-review/v1',reviewer,complete:true,coverage,findings:[],...(role==='verify'?{previous:[]}:{})});
  return f.r('status');
}
test('v2 new mission challenges and versions methodology, then binds freshness to final decision',()=>{
 const f=make();try{
   setupV2(f,true);const s=roundV2(f);assert.equal(s.next,'freshness');assert.equal(s.reviews_ready,true);assert.equal(s.ready,false);
   assert.throws(()=>f.r('require-ready'),/not ready/);assert.throws(()=>f.r('decide',s.candidate_digest,'adopt'),/ready/);
   const ready=f.role('freshness',freshRecord());assert.equal(ready.ready,true);assert.equal(ready.adoptable,true);assert.notEqual(ready.candidate_digest,s.candidate_digest);
   assert.throws(()=>f.r('decide',s.candidate_digest,'adopt'),/digest/);
   f.r('decide',ready.candidate_digest,'adopt');assert.equal(f.r('status').next,'handoff');
 }finally{f.close();}
});
test('v2 material drift cannot be accepted even as defer; nonmaterial drift passes',()=>{
 const f=make();try{setupV2(f);roundV2(f);const s=f.role('freshness',freshRecord('material'));assert.equal(s.next,'freshness-blocked');assert.equal(s.ready,false);assert.throws(()=>f.r('decide',s.candidate_digest,'defer'),/ready/);}finally{f.close();}
 const streams=[streamV2('A'),streamV2('B')];
 const rec={...freshRecord('non-material'),role:'freshness',input_digest:'d'};
 assert.deepEqual(validateFreshness(rec,'d',streams,['C-001'],methodV2).blocked,[]);
});
test('v2 fail closed for missing evidence capture, incomplete search, wrong digest, duplicate status quo and incomplete matrix',()=>{
 const s=streamV2('A');validateStreamV2(s,['Q-001']);
 for(const mutate of [x=>delete x.sources[0].capture,x=>x.sources[0].capture.raw='changed',x=>x.searches=[],x=>x.searches[0].exitCode=2,x=>x.sources[0].url='https://github.com/x/y/issues/8',x=>x.sources[0].recheck.ref=x.sources[0].revision,x=>x.sources[0].recheck.url='https://github.com/other/y']){
   const y=structuredClone(s);mutate(y);assert.throws(()=>validateStreamV2(y,['Q-001']));
 }
 const e=evidenceV2();assert.equal(validateEvidenceV2(e,['Q-001'],methodV2,[streamV2('A'),streamV2('B')]).adoptable,true);
 for(const mutate of [x=>x.alternatives[1].id=x.alternatives[0].id,x=>x.alternatives[1].name=x.alternatives[0].name,x=>x.alternatives[1].kind='status-quo',x=>x.alternatives[1].criteria=[],x=>x.alternatives[1].lifecycle.pop(),x=>x.alternatives[1].feasibility.status='unknown',x=>x.alternatives[1].criteria[0].status='fail',x=>x.alternatives[1].lifecycle[0].status='unknown',x=>x.selected=null,x=>x.alternatives[1].criteria[0].claims=[],x=>x.claims[0].absence=true,x=>x.claims[0].alternatives=['ALT-001']]){
   const y=structuredClone(e);mutate(y);assert.throws(()=>validateEvidenceV2(y,['Q-001'],methodV2,[streamV2('A'),streamV2('B')]));
 }
 e.recommendation='defer';e.alternatives[1].feasibility.status='unknown';assert.equal(validateEvidenceV2(e,['Q-001'],methodV2,[streamV2('A'),streamV2('B')]).adoptable,false);
});
test('v2 methodology and freshness reject missing coverage, stale target, misleading unchanged and wrong prior inventory',()=>{
 validateMethodV2(methodV2);assert.throws(()=>validateMethodV2({...methodV2,freshnessMaxHours:0}));
 const m={...challenge(),role:'methodology-challenge',input_digest:'d'};
 validateMethodChallenge(m,'d',['Q-001'],[]);
 assert.throws(()=>validateMethodChallenge({...m,coverage:m.coverage.slice(1)},'d',['Q-001'],[]));
 assert.throws(()=>validateMethodChallenge(m,'d',['Q-001'],['1/METHOD-001']));
 const streams=[streamV2('A'),streamV2('B')];
 const receipt={...freshRecord(),role:'freshness',input_digest:'d'};
 for(const mutate of [x=>x.sources.pop(),x=>x.sources[0].ref='other',x=>x.sources[0].revision='b'.repeat(40),x=>x.sources[0].capture.raw='changed',x=>x.sources[0].capture.observedAt='2020-01-01T00:00:00Z',x=>x.searches.pop(),x=>x.searches[0].command='different query',x=>x.searches[0].exitCode=0]){
   const y=structuredClone(receipt);mutate(y);assert.throws(()=>validateFreshness(y,'d',streams,['C-001'],methodV2));
 }
});
test('v2 human cannot override unknown selected feasibility or missing lifecycle proof',()=>{
 const f=make();try{setupV2(f);const e=evidenceV2();e.recommendation='defer';e.alternatives[1].feasibility.status='unknown';roundV2(f,e);
 const s=f.role('freshness',freshRecord());assert.equal(s.adoptable,false);assert.throws(()=>f.r('decide',s.candidate_digest,'adopt'),/criteria/);f.r('decide',s.candidate_digest,'defer');assert.equal(f.r('require-complete').decision,'defer');
 }finally{f.close();}
});

test('v2 committed dossier cannot rewrite previous evidence or downgrade manifest',()=>{
 const f=make();try{
   initV2(f);
   const p='knowledge/research/fixture/mission.json',m=JSON.parse(readFileSync(join(f.cwd,p),'utf8'));
   f.commit({[p]:{...m,schema:'ocelle-research-mission/v1'}});
   assert.throws(()=>f.r('status'),/immutable/);
 }finally{f.close();}
 const g=make();try{setupV2(g);const p='knowledge/research/fixture/methodology.json';const m=JSON.parse(readFileSync(join(g.cwd,p),'utf8'));g.commit({[p]:{...m,budget:'silently changed'}});assert.throws(()=>g.r('status'),/append-only/);}finally{g.close();}
});

const scopeV3={
  schema:'ocelle-research-brief/v1',decision:'select an option',scope:'one capability and prior art',
  nonGoals:'delivery',constraints:'read-only',questions:[{id:'Q-001',question:'Does it fit?'}],
  scopeItems:[{id:'SCOPE-001',request:'Assess existing capability and prior art',disposition:'included',reason:'operator request',questions:['Q-001']}]
};
const discoveryTopics=['baseline','prior-art','counterevidence'];
const v3Topics=['scope-fidelity','outcome-neutrality','option-comparability'];
const methodV3={
  ...methodV2,
  discovery:discoveryTopics.map(topic=>({question:'Q-001',topic,disposition:'required',plan:'Search '+topic+' sources',reason:'Relevant to decision'})),
  comparison:{level:'contract',unit:'complete externally visible capability contract',compositionPolicy:'Compare complete contracts; internal mechanisms may compose and are not competing contracts.'},
  checks:methodV2.checks.map(c=>({...c,disconfirmation:{statusQuoPass:'existing guarantees meet criterion',statusQuoFail:'existing guarantees omit criterion',proposalPass:'proposal meets criterion',proposalFail:'proposal omits criterion'}}))
};
const challengeV3=()=>({...challenge(),coverage:[...methodCoverage,...v3Topics.map(id=>({id,checked:'specific check: '+id}))]});
const streamV3=prefix=>{const s=streamV2(prefix);s.searches=discoveryTopics.map((topic,i)=>({...s.searches[0],id:prefix+'-SEARCH-00'+(i+1),discovery:[topic]}));return s;};
const evidenceV3=()=>({...evidenceV2(),selected:'ALT-001',alternatives:evidenceV2().alternatives.map(a=>({...a,comparison:{level:'contract',configuration:a.kind==='status-quo'?'existing complete contract':'extended complete contract',components:[{name:'identity',role:'protocol primitive'}],composition:'Shared identity; distinct complete choices, internal mechanisms can coexist.'}}))});
const initV3=f=>{f.commit({'knowledge/research/fixture/mission.json':{schema:'ocelle-research-mission/v3',branch:'research/fixture',slug:'fixture',base:f.git('rev-parse','HEAD'),question:'Assess existing capability and prior art'}});assert.equal(f.r('status').version,3);};
const scope3=f=>{initV3(f);f.role('scope',scopeV3);};
const method3=f=>{scope3(f);f.role('methodology',methodV3);};
const readyMethod3=f=>{method3(f);const s=f.role('methodology-challenge',challengeV3());f.r('approve-methodology',s.method_digest);f.r('begin-round');};
const gather3=f=>{readyMethod3(f);f.role('gather-a',streamV3('A'));f.role('gather-b',streamV3('B'));f.role('probe',{schema:'ocelle-research-experiments/v1',results:[]});};
const review3=(f,e)=>{const coverage=['Q-001','C-001',...v3Topics,...e.alternatives.flatMap(a=>[a.id+'/feasibility',a.id+'/Q-001',...topics.map(t=>a.id+'/lifecycle/'+t),a.id+'/comparison'])].map(id=>({id,checked:'verified '+id}));for(const [role,reviewer] of Object.entries({fresh:'refuter-rik',architecture:'architect-andy',testing:'tester-timmy',verify:'verifier-vera'}))f.role(role,{schema:'ocelle-research-review/v1',reviewer,complete:true,coverage,findings:[],...(role==='verify'?{previous:[]}:{})});};
test('v3 requires scope inventory that covers the questions and records any exclusions',()=>{
 for(const mutation of [b=>delete b.scopeItems,b=>b.scopeItems[0].questions=[],b=>b.scopeItems[0].reason='',b=>b.scopeItems[0].disposition='excluded']){
   const f=make();try{initV3(f);const b=structuredClone(scopeV3);mutation(b);assert.throws(()=>f.role('scope',b),/scope|inventory|question/i);}finally{f.close();}
 }
});
test('v3 methodology requires complete discovery plan, neutral outcome controls and fixed comparison axis',()=>{
 for(const mutation of [m=>m.discovery.pop(),m=>m.discovery[0].disposition='excluded',m=>m.discovery[1].reason='',m=>delete m.checks[0].disconfirmation.statusQuoPass,m=>m.checks[0].disconfirmation.proposalFail='',m=>delete m.comparison]){
   const f=make();try{scope3(f);const m=structuredClone(methodV3);mutation(m);assert.throws(()=>f.role('methodology',m),/discovery|control|comparison|text/i);}finally{f.close();}
 }
 const f=make();try{method3(f);assert.throws(()=>f.role('methodology-challenge',challenge()),/coverage|inventory/);}finally{f.close();}
});
test('v3 required prior-art and counterevidence searches cannot be silently omitted',()=>{
 const f=make();try{readyMethod3(f);const s=streamV3('A');s.searches.pop();assert.throws(()=>f.role('gather-a',s),/discovery|search/);}finally{f.close();}
 const g=make();try{scope3(g);const m=structuredClone(methodV3);m.discovery[1].disposition='excluded';m.discovery[1].reason='Operator requested comparison of these pinned contracts only';g.role('methodology',m);const ready=g.role('methodology-challenge',challengeV3());assert.deepEqual(ready.discovery_exclusions,[{question:'Q-001',topic:'prior-art',reason:m.discovery[1].reason}]);g.r('approve-methodology',ready.method_digest);g.r('begin-round');const s=streamV3('A');s.searches.splice(1,1);g.role('gather-a',s);}finally{g.close();}
});
test('v3 rejects cross-layer alternatives and missing composition rationale',()=>{
 for(const mutate of [e=>e.alternatives[1].comparison.level='implementation',e=>delete e.alternatives[1].comparison,e=>e.alternatives[1].comparison.composition='',e=>e.alternatives[1].comparison.components=[{name:'journal',role:''}]]){
   const f=make();try{gather3(f);const e=evidenceV3();mutate(e);assert.throws(()=>f.role('synthesize',e,'# Report'),/comparison|component|text/i);}finally{f.close();}
 }
});
test('v3 complete mission permits status quo to win and requires specialist comparison coverage',()=>{
 const f=make();try{gather3(f);const e=evidenceV3();f.role('synthesize',e,'# Report');review3(f,e);const fresh=freshRecord();
 fresh.searches=['A','B'].flatMap(p=>streamV3(p).searches.map(s=>({id:s.id,command:s.command,scope:s.scope,impact:'unchanged',comparison:'reran at current ref',claims:[],exitCode:s.exitCode,capture:cap(s.raw)})));
 fresh.checkedAt=new Date().toISOString();const ready=f.role('freshness',fresh);assert.equal(ready.selected,'ALT-001');assert.equal(ready.adoptable,true);f.r('decide',ready.candidate_digest,'adopt');assert.equal(f.r('status').next,'handoff');
 }finally{f.close();}
 const g=make();try{gather3(g);const e=evidenceV3();g.role('synthesize',e,'# Report');const coverage=['Q-001','C-001',...e.alternatives.flatMap(a=>[a.id+'/feasibility',a.id+'/Q-001',...topics.map(t=>a.id+'/lifecycle/'+t)])].map(id=>({id,checked:'verified '+id}));assert.throws(()=>g.role('fresh',{schema:'ocelle-research-review/v1',reviewer:'refuter-rik',complete:true,coverage,findings:[]}),/inventory/);}finally{g.close();}
});

const scopeV4={...scopeV3,scopeItems:[{id:'SCOPE-001',request:'baseline',disposition:'included',reason:'requested',questions:['Q-001']},{id:'SCOPE-002',request:'prior art',disposition:'included',reason:'requested',questions:['Q-001']}]};
const scopeIds=['SCOPE-001','SCOPE-002'];
const initV4=f=>{f.commit({'knowledge/research/fixture/mission.json':{schema:'ocelle-research-mission/v4',branch:'research/fixture',slug:'fixture',base:f.git('rev-parse','HEAD'),question:'Evaluate baseline and prior art'}});assert.equal(f.r('status').version,4);};
const method4=()=>({...methodV3,decisionPolicy:researchDecisionPolicy(),scopeChecks:scopeIds.map(id=>({id,method:'inspect '+id,criterion:'specific result for '+id}))});
const streams4=()=>['A','B'].map(p=>{const s=streamV3(p);return {...s,sources:s.sources.map(x=>({...x,scopeItems:scopeIds})),searches:s.searches.map(x=>({...x,scopeItems:scopeIds})),lineage:[]};});
const evidence4=streams=>{const e=evidenceV3();return {...e,claims:e.claims.map(c=>({...c,scopeItems:scopeIds})),alternatives:e.alternatives.map(a=>({...a,identity:a.kind})),scopeCoverage:scopeIds.map(id=>({id,status:'assessed',reason:'observed and evaluated',claims:['C-001'],searches:streams.flatMap(s=>s.searches.map(x=>x.id))})),alternativeLineage:e.alternatives.map(a=>({id:a.id,disposition:'added',reason:'initial candidate',claims:['C-001']}))};};
const challenge4=()=>({...challengeV3(),coverage:[...challengeV3().coverage,...['decision-policy',...scopeIds].map(id=>({id,checked:'specific check: '+id}))]});
const experiments4={schema:'ocelle-research-experiments/v1',results:[]};
test('v4 method requires each scope item and exact controller admission policy',()=>{
 const m=method4();validateMethodV4(m,scopeV4);
 for(const mutate of [x=>x.scopeChecks.pop(),x=>x.scopeChecks[1].id=x.scopeChecks[0].id,x=>x.decisionPolicy.pilot.feasibility='supported',x=>delete x.decisionPolicy.adopt]){
   const y=structuredClone(m);mutate(y);assert.throws(()=>validateMethodV4(y,scopeV4),/scope|policy|inventory/i);
 }
});
test('v4 coverage cannot be laundered through a single question or unavailable search',()=>{
 const streams=streams4(),e=evidence4(streams),m=method4();
 validateStreamV4(streams[0],scopeV4);
 const old=validateEvidenceV2(e,['Q-001'],m,streams);
 validateEvidenceV4(e,scopeV4,streams,old);
 for(const mutate of [x=>x.scopeCoverage.pop(),x=>x.scopeCoverage[1].claims=[],x=>x.scopeCoverage[1].searches.pop(),x=>x.claims[0].scopeItems=['SCOPE-001'],x=>x.scopeCoverage[1].status='uncovered']){
   const y=structuredClone(e);mutate(y);assert.throws(()=>validateEvidenceV4(y,scopeV4,streams,old),/scope|inventory|uncovered/i);
 }
 const s=structuredClone(streams[0]);s.searches[0].scopeItems=['SCOPE-999'];assert.throws(()=>validateStreamV4(s,scopeV4),/scope/i);
 const unavailable=structuredClone(streams);for(const stream of unavailable)for(const search of stream.searches)search.status='unavailable';
 assert.throws(()=>validateEvidenceV4(e,scopeV4,unavailable,old),/scope|observed/i);
});
test('v4 retained capture is immutable, removed capture requires explicit disposition, aliases cannot be recycled',()=>{
 const s=streams4()[0],next=structuredClone(s);
 next.lineage=[...s.sources,...s.searches].map(x=>({id:x.id,disposition:'retained',current:x.id,reason:'carry verified capture'}));
 validateStreamV4(next,scopeV4,s);
 const broken=structuredClone(next);broken.sources[0].capture.raw='changed';assert.throws(()=>validateStreamV4(broken,scopeV4,s),/retained/i);
 const missing=structuredClone(next);missing.lineage.pop();assert.throws(()=>validateStreamV4(missing,scopeV4,s),/inventory/i);
 const recycled=structuredClone(next);recycled.lineage[0].disposition='replaced';assert.throws(()=>validateStreamV4(recycled,scopeV4,s),/reuse|replaced/i);
 const replaced=structuredClone(next);replaced.sources[0].id='A-S002';replaced.coverage[0].sources=['A-S002'];replaced.sources[0].locator='new locator';replaced.lineage[0]={id:'A-S001',disposition:'replaced',current:'A-S002',reason:'better capture'};validateStreamV4(replaced,scopeV4,s);
 assert.throws(()=>validateStreamV4(replaced,scopeV4,s,new Set(['A-S001','A-S002',...s.searches.map(x=>x.id)])),/reuse/i);
});
test('v4 alternatives have immutable identity and explicit per-round retirement, no ID recycling',()=>{
 const streams=streams4(),e=evidence4(streams),old=validateEvidenceV2(e,['Q-001'],method4(),streams);
 const next=structuredClone(e);next.alternativeLineage=next.alternativeLineage.map(x=>({...x,disposition:'retained'}));
 validateEvidenceV4(next,scopeV4,streams,old,e);
 for(const mutate of [x=>x.alternativeLineage.pop(),x=>x.alternatives[1].identity='different option',x=>x.alternatives[1].comparison.configuration='different configuration',x=>x.alternativeLineage[1].disposition='added']){
   const y=structuredClone(next);mutate(y);assert.throws(()=>validateEvidenceV4(y,scopeV4,streams,old,e),/alternative|identity|lineage|retained/i);
 }
 const retired=structuredClone(next);retired.alternatives[1]={...retired.alternatives[1],id:'ALT-003',identity:'new design'};retired.alternativeLineage[1]={id:'ALT-002',disposition:'retired',reason:'disproved',claims:['C-001']};retired.alternativeLineage.push({id:'ALT-003',disposition:'added',reason:'found alternative',claims:['C-001']});
 validateEvidenceV4(retired,scopeV4,streams,old,e);
 assert.throws(()=>validateEvidenceV4(next,scopeV4,streams,old,retired,new Map(e.alternatives.map(a=>[a.id,a]))),/reuse|retired|lineage|alternative/i);
});
test('v4 citation inventory is deterministic and rejects stale counts, aliases and duplicate sections',()=>{
 const streams=streams4(),e=evidence4(streams),s=renderResearchInventory(e,streams,experiments4);
 assert.equal(s,renderResearchInventory(e,streams,experiments4));assert.match(s,/A-S001/);assert.match(s,/SCOPE-002/);
 validateResearchInventory('# narrative\n'+s,e,streams,experiments4);
 for(const invalid of ['# narrative',s+'\n'+s,s.replace('A-S001','A-S999'),s.replace('Sources: 2','Sources: 9')])assert.throws(()=>validateResearchInventory(invalid,e,streams,experiments4),/inventory/i);
});
test('v4 CLI admission, generated report, chained next round, and independent scope coverage',()=>{
 const f=make();try{
   initV4(f);
   f.role('scope',scopeV4);f.role('methodology',method4());
   const m=f.role('methodology-challenge',challenge4());f.r('approve-methodology',m.method_digest);f.r('begin-round');
   const streams=streams4(),e=evidence4(streams);
   f.role('gather-a',streams[0]);f.role('gather-b',streams[1]);f.role('probe',experiments4);
   const i=f.r('input','synthesize');const body={...e,role:'synthesize',input_digest:i.input_digest};writeFileSync(join(f.cwd,i.files[0]),JSON.stringify(body));const rendered=f.r('render-inventory','1');f.commit({[i.files[0]]:body,[i.files[1]]:'# Report\n'+rendered});
   let status=f.r('check','synthesize',i.head);assert.equal(status.next,'fresh');
   const coverage=['Q-001','C-001',...v3Topics,...scopeIds,'evidence-lineage/gather-a','evidence-lineage/gather-b',...e.alternatives.flatMap(a=>[a.id+'/feasibility',a.id+'/Q-001',...topics.map(t=>a.id+'/lifecycle/'+t),a.id+'/comparison','lineage/'+a.id])].map(id=>({id,checked:'verified '+id}));
   for(const [role,reviewer] of Object.entries({fresh:'refuter-rik',architecture:'architect-andy',testing:'tester-timmy',verify:'verifier-vera'}))status=f.role(role,{schema:'ocelle-research-review/v1',reviewer,complete:true,coverage,findings:role==='fresh'?[blocker]:[],...(role==='verify'?{previous:[]}:{})});
   const prior=status.candidate_digest;f.r('begin-round');const next=f.r('input','gather-a');assert.equal(next.previous_stream,'knowledge/research/fixture/rounds/1/stream-a.json');
   assert.equal(JSON.parse(readFileSync(join(f.cwd,'knowledge/research/fixture/rounds/2/round.json'),'utf8')).previous_candidate,prior);
   const retained=streams.map(s=>({...s,lineage:[...s.sources,...s.searches].map(x=>({id:x.id,disposition:'retained',current:x.id,reason:'verified prior capture remains relevant'}))}));
   f.role('gather-a',retained[0]);f.role('gather-b',retained[1]);f.role('probe',experiments4);
   const second={...e,recommendation:'pilot',answers:e.answers.map(a=>({...a,status:'unknown'})),alternatives:e.alternatives.map(a=>({...a,feasibility:{...a.feasibility,status:'unknown'}})),alternativeLineage:e.alternativeLineage.map(x=>({...x,disposition:'retained'}))};
   const j=f.r('input','synthesize'),body2={...second,role:'synthesize',input_digest:j.input_digest};writeFileSync(join(f.cwd,j.files[0]),JSON.stringify(body2));f.commit({[j.files[0]]:body2,[j.files[1]]:'# Round 2 report\n'+f.r('render-inventory','2')});f.r('check','synthesize',j.head);
   for(const [role,reviewer] of Object.entries({fresh:'refuter-rik',architecture:'architect-andy',testing:'tester-timmy',verify:'verifier-vera'}))status=f.role(role,{schema:'ocelle-research-review/v1',reviewer,complete:true,coverage,findings:[],...(role==='verify'?{previous:[{id:'1/FRESH-001',status:'resolved',evidence:'verified current source'}]}:{})});
   assert.equal(status.next,'freshness');assert.equal(status.adoptable,false);assert.equal(status.pilotable,true);
   const fresh=freshRecord();fresh.searches=retained.flatMap(s=>s.searches.map(x=>({id:x.id,command:x.command,scope:x.scope,impact:'unchanged',comparison:'reran pinned search',claims:[],exitCode:x.exitCode,capture:cap(x.raw)})));
   fresh.checkedAt=new Date().toISOString();const ready=f.role('freshness',fresh);assert.equal(ready.ready,true);assert.throws(()=>f.r('decide',ready.candidate_digest,'adopt'),/unknown/);f.r('decide',ready.candidate_digest,'pilot');assert.equal(f.r('status').next,'handoff');
   const h=f.r('input','handoff');f.commit({[h.files[0]]:'# Historical V4 draft'});f.r('check','handoff',h.head);assert.equal(f.r('require-complete').decision,'pilot');

 }finally{f.close();}
});

test('v4 blocks a methodology challenge missing scope or controller-policy coverage',()=>{
 const f=make();try{initV4(f);f.role('scope',scopeV4);f.role('methodology',method4());const c=challenge4();c.coverage=c.coverage.filter(x=>x.id!=='decision-policy');assert.throws(()=>f.role('methodology-challenge',c),/inventory/);assert.throws(()=>f.r('require-method-ready'),/inventory/);}finally{f.close();}
});
test('pilot admission cannot accept refuted feasibility; unknown remains permissible',()=>{
 const streams=streams4(),e=evidence4(streams),m=method4();e.recommendation='pilot';e.alternatives[0].feasibility.status='unknown';assert.equal(validateEvidenceV2(e,['Q-001'],m,streams).pilotable,true);
 e.alternatives[0].feasibility.status='refuted';assert.throws(()=>validateEvidenceV2(e,['Q-001'],m,streams),/refuted feasibility/);
});

const method5=()=>({...method4(),validationScope:[{id:'SCOPE-001',disposition:'required',reason:'Future conformance required'},{id:'SCOPE-002',disposition:'not-applicable',reason:'Historical survey only'}],validationScenarios:[
  {id:'SCEN-001',question:'Q-001',scopeItems:['SCOPE-001'],scenario:'Lost acknowledgement followed by retry'},
  {id:'SCEN-002',question:'Q-001',scopeItems:['SCOPE-001'],scenario:'Partial result followed by terminal seal'}
]});
const case5=(id)=>({id,status:'planned',reason:'Requires empirical validation',claims:['C-001'],hypothesis:'A correct implementation retains its result',expected:'Retry retains result identity; no duplicated effect',positiveControl:'Correct peer reuses original identity',negativeControl:'Violating peer creates duplicate identity',environment:'Two independent peers and injected failure',evidence:'Trace of both requests and outcomes',passCriteria:'Same identity and one effect',failCriteria:'Distinct identity or repeated effect',dependencies:'Independent of prior provisional inputs',uncertainty:'Not exercised yet'});
const evidence5=streams=>({...evidence4(streams),validationCases:[case5('SCEN-001'),case5('SCEN-002')]});
const challenge5=()=>({...challenge4(),coverage:[...challenge4().coverage,...['validation-scenarios','SCEN-001','SCEN-002'].map(id=>({id,checked:'specific check: '+id}))]});
const grouped=[{primary:'1/FRESH-001',members:['1/FRESH-001','1/VERIFY-001'],reason:'Same capture defect independently found',remedy:'Capture exact source once'}];
const handoffFinding={id:'HANDOFF-001',severity:'blocking',target:'claim-and-number-fidelity',finding:'inverted 18 missing coverage mappings',evidence:'Reviewed capture states 18 unmapped; draft states 18 mapped',remedy:'Correct numerical interpretation in next draft'};
const initV5=f=>{f.commit({'knowledge/research/fixture/mission.json':{schema:'ocelle-research-mission/v5',branch:'research/fixture',slug:'fixture',base:f.git('rev-parse','HEAD'),question:'Research capability and validation cases'}});assert.equal(f.r('status').version,5);};
function readyMethod5(f){
  initV5(f);
  f.role('scope',scopeV4);f.role('methodology',method5());
  const m=f.role('methodology-challenge',challenge5());assert.deepEqual(m.validation_scenarios.map(x=>x.id),['SCEN-001','SCEN-002']);
  f.r('approve-methodology',m.method_digest);f.r('begin-round');
}
function round5(f,streams,e,previous=[],findings={},groups=[],narrative='# Report'){
  f.role('gather-a',streams[0]);f.role('gather-b',streams[1]);f.role('probe',experiments4);
  const i=f.r('input','synthesize'),body={...e,role:'synthesize',input_digest:i.input_digest};
  writeFileSync(join(f.cwd,i.files[0]),JSON.stringify(body));f.commit({[i.files[0]]:body,[i.files[1]]:narrative+'\n'+f.r('render-inventory',String(i.round))});
  let s=f.r('check','synthesize',i.head);
  const coverage=s.review_inventory.map(id=>({id,checked:'verified '+id}));
  for(const [role,reviewer] of Object.entries({fresh:'refuter-rik',architecture:'architect-andy',testing:'tester-timmy',verify:'verifier-vera'}))
    s=f.role(role,{schema:'ocelle-research-review/v1',reviewer,complete:true,coverage,findings:findings[role]??[],...(role==='verify'?{previous,blockerGroups:groups}:{})});
  return s;
}
function fresh5(f,streams){
  const fresh=freshRecord();
  fresh.searches=streams.flatMap(s=>s.searches.map(x=>({id:x.id,command:x.command,scope:x.scope,impact:'unchanged',comparison:'reran pinned search',claims:[],exitCode:x.exitCode,capture:cap(x.raw)})));
  fresh.checkedAt=new Date().toISOString();return f.role('freshness',fresh);
}
const handoffReview=(f,findings=[],previous=[])=>f.role('handoff-verify',i=>({schema:'ocelle-research-handoff-review/v1',reviewer:'verifier-vera',complete:true,coverage:i.handoff_inventory.map(id=>({id,checked:'independently compared draft to exact candidate '+id})),findings,previous}));
const draft=(f,body)=>{const i=f.r('input','handoff');f.commit({[i.files[0]]:body});return f.r('check','handoff',i.head);};
test('v5 exact retrieval lint rejects source projections AND searches; v4 historical inputs unchanged',()=>{
 const s=streams4()[0];validateStreamV5(s);
 for(const command of ['gh api ...','gh api issues --jq "..."','python -c …','curl https://example.invalid; ...']) {
   for(const change of [x=>x.sources[0].capture.command=command,x=>x.searches[0].command=command]){
     const x=structuredClone(s);change(x);assert.throws(()=>validateStreamV5(x),/abbreviated retrieval/);
     validateStreamV2(x,['Q-001']);validateStreamV4(x,scopeV4);
   }
 }
 const exact=structuredClone(s);exact.sources[0].capture.command='git diff aaa...bbb -- path';validateStreamV5(exact);
 const f=make();try{readyMethod5(f);const x=structuredClone(s);x.sources[0].capture.command='gh api issues --jq ...';assert.throws(()=>f.role('gather-a',x),/abbreviated retrieval/);}finally{f.close();}
});
test('v5 methodology requires explicit validation disposition and approved fault scenario IDs',()=>{
 const m=method5();validateMethodV5(m,scopeV4);
 for(const mutate of [x=>x.validationScope.pop(),x=>x.validationScenarios=[],x=>x.validationScenarios[0].scopeItems=['SCOPE-002'],x=>x.validationScenarios[1].id='SCEN-001',x=>x.validationScenarios[1].scenario=x.validationScenarios[0].scenario,x=>x.validationScenarios[0].question='Q-999']){
   const y=structuredClone(m);mutate(y);assert.throws(()=>validateMethodV5(y,scopeV4));
 }
 const na={...m,validationScope:m.validationScope.map(x=>({...x,disposition:'not-applicable'})),validationScenarios:[]};validateMethodV5(na,scopeV4);
 const f=make();try{initV5(f);f.role('scope',scopeV4);f.role('methodology',m);assert.throws(()=>f.role('methodology-challenge',challenge4()),/inventory/);}finally{f.close();}
});
test('v5 case coverage prevents a missing partial result scenario, cross-scope claim and non-discriminating controls',()=>{
 const streams=streams4(),e=evidence5(streams),m=method5();
 const a=validateEvidenceV5(e,m,{covered:[]});assert.deepEqual(a.covered,['validation-scenarios','SCEN-001','SCEN-002']);
 for(const mutate of [x=>x.validationCases.pop(),x=>x.validationCases[1].id='SCEN-001',x=>x.validationCases[0].positiveControl=x.validationCases[0].negativeControl,x=>x.validationCases[0].passCriteria=x.validationCases[0].failCriteria,x=>x.validationCases[0].claims=['C-999'],x=>x.validationCases[0].environment='',x=>x.validationCases[0].claims=[]]){
   const y=structuredClone(e);mutate(y);assert.throws(()=>validateEvidenceV5(y,m,{covered:[]}));
 }
 const gap=structuredClone(e);gap.validationCases[1]={id:'SCEN-002',status:'uncovered',reason:'No contract for partial sealing yet',claims:[]};validateEvidenceV5(gap,m,{covered:[]});
 const rendered=renderResearchInventory(gap,streams,experiments4,m);assert.match(rendered,/SCEN-002.*Partial result followed by terminal seal.*uncovered/);
 validateResearchInventory(rendered,gap,streams,experiments4,m);
 assert.throws(()=>validateResearchInventory(rendered.replace('No contract for partial sealing yet','secretly implemented'),gap,streams,experiments4,m),/inventory/);
});
test('v5 remediation grouping is a lossless partition, not a way to waive an ID',()=>{
 const ids=['1/FRESH-001','1/VERIFY-001'];validateBlockerGroups(grouped,ids);
 for(const g of [[],[{...grouped[0],members:[ids[0]]}],[...grouped,{primary:ids[1],members:[ids[1]],reason:'duplicate',remedy:'fix'}],[{...grouped[0],primary:'1/OTHER-001'}],[{...grouped[0],reason:''}]]){
   assert.throws(()=>validateBlockerGroups(g,ids),/inventory|duplicate|primary|text/);
 }
 const f=make();try{
   readyMethod5(f);const streams=streams4(),e=evidence5(streams);
   const s=round5(f,streams,e,[],{fresh:[blocker],verify:[{...blocker,id:'VERIFY-001'}]},grouped);
   assert.equal(s.blocking,2);assert.equal(s.remediation_count,1);assert.throws(()=>f.r('require-ready'),/not ready/);
   f.r('begin-round');assert.deepEqual(f.r('input','gather-a').previous_groups,grouped);
   const retained=streams.map(s=>({...s,lineage:[...s.sources,...s.searches].map(x=>({id:x.id,disposition:'retained',current:x.id,reason:'still relevant'}))}));
   const next={...e,alternativeLineage:e.alternativeLineage.map(x=>({...x,disposition:'retained'}))};
   const unresolved=[{primary:ids[1],members:[ids[1]],reason:'Original defect still open in this evidence',remedy:'Recheck source'}];
   const r=round5(f,retained,next,[{id:ids[0],status:'resolved',evidence:'source verified'},{id:ids[1],status:'unresolved',evidence:'remaining contradiction'}],{},unresolved);
   assert.equal(r.blocking,1);assert.equal(r.remediation_count,1);assert.deepEqual(r.blockers,[ids[1]]);
 }finally{f.close();}
});
test('v5 handoff must independently verify each exact draft; numeric inversion forces append-only revision',()=>{
 const f=make();try{
   readyMethod5(f);const streams=streams4(),s=round5(f,streams,evidence5(streams));assert.equal(s.next,'freshness');
   const ready=fresh5(f,streams);f.r('decide',ready.candidate_digest,'pilot');
   const first=draft(f,'# Draft: 18 of 133 have mappings.');assert.equal(first.next,'handoff-verify');assert.throws(()=>f.r('require-complete'),/not complete/);
   const review1=handoffReview(f,[handoffFinding]);assert.equal(review1.next,'handoff');assert.deepEqual(review1.handoff_blockers,['1/HANDOFF-001']);assert.throws(()=>f.r('require-complete'),/not complete/);
   const second=draft(f,'# Revised draft: 18 of 133 lack mappings.');assert.equal(second.handoff_file,'handoff-review/2-draft.md');assert.equal(second.next,'handoff-verify');
   const completed=handoffReview(f,[],[{id:'1/HANDOFF-001',status:'resolved',evidence:'rechecked corrected number against captured result'}]);assert.equal(completed.next,'complete');
   assert.equal(f.r('require-complete').handoff_review,'handoff-review/2-review.json');
   assert.match(readFileSync(join(f.cwd,'knowledge/research/fixture/handoff.md'),'utf8'),/have mappings/);
   f.commit({'knowledge/research/fixture/handoff-review/2-draft.md':'post-review mutation'});assert.throws(()=>f.r('require-complete'),/append-only/);
 }finally{f.close();}
});
test('v5 handoff review rejects stale digest, missing coverage or prior dispositions; defer needs no handoff',()=>{
 const inventory=['claim-and-number-fidelity','SCEN-001'],prior=['1/HANDOFF-001'],input='digest';
 const review={schema:'ocelle-research-handoff-review/v1',role:'handoff-verify',reviewer:'verifier-vera',complete:true,input_digest:input,coverage:inventory.map(id=>({id,checked:'compared exact draft to candidate'})),findings:[],previous:prior.map(id=>({id,status:'resolved',evidence:'verified correction'}))};
 validateHandoffReview(review,input,inventory,prior);
 for(const mutate of [x=>x.input_digest='stale',x=>x.coverage.pop(),x=>x.previous=[],x=>x.reviewer='analyst-alice',x=>x.complete=false]){
   const y=structuredClone(review);mutate(y);assert.throws(()=>validateHandoffReview(y,input,inventory,prior));
 }
 const f=make();try{readyMethod5(f);const streams=streams4();round5(f,streams,evidence5(streams));const ready=fresh5(f,streams);f.r('decide',ready.candidate_digest,'defer');assert.equal(f.r('require-complete').decision,'defer');assert.throws(()=>f.r('input','handoff-verify'),/expected complete/);}finally{f.close();}
});

const diagnostic='curl: (22) The requested URL returned error: 404';
const failureRaw='404'+diagnostic+'\n';
const controlCommand='curl -fsS https://raw.githubusercontent.com/x/y/'+ 'a'.repeat(40)+'/file';
const controlScope='Anonymous access to known pinned private resource, NOT its contents';
const method6=()=>({...method5(),retrievalControls:[{id:'CTRL-001',stream:'gather-a',question:'Q-001',scopeItems:scopeIds,command:controlCommand,scope:controlScope,expectedExitCode:22,expectedDiagnostic:diagnostic,reason:'Reproduce known unavailable anonymous channel; source bytes verified separately'}]});
const streams6=()=>{
 const streams=streams4();
 streams[0].searches.push({...streams[0].searches[0],...cap(failureRaw),id:'A-SEARCH-004',command:controlCommand,scope:controlScope,status:'negative-control',exitCode:22,controlId:'CTRL-001',limits:'Evidence of access failure only'});
 return streams;
};
const challenge6=()=>({...challenge5(),coverage:[...challenge5().coverage,...['retrieval-controls','CTRL-001'].map(id=>({id,checked:'specific check: '+id}))]});
function freshFor(streams,version=6){
 const receipt=freshRecord();
 receipt.sources=streams.flatMap(s=>s.sources.map(x=>({id:x.id,url:x.recheck.url,ref:x.recheck.ref,revision:x.revision,impact:'unchanged',comparison:'verified pinned content through authorized channel',claims:['C-001'],capture:cap(x.capture.raw)})));
 receipt.searches=streams.flatMap(s=>s.searches.map(x=>({id:x.id,command:x.command,scope:x.scope,impact:x.status==='unavailable'?'unknown':'unchanged',comparison:'repeated exact scoped attempt',claims:x.status==='unavailable'?['C-001']:[],exitCode:x.exitCode,...(x.controlId===undefined?{}:{controlId:x.controlId}),capture:{...cap(x.raw),command:x.command,scope:x.scope}})));
 receipt.checkedAt=new Date().toISOString();return receipt;
}
test('v6 pre-approved negative retrieval controls are exact and do not masquerade as observations',()=>{
 const m=method6(),streams=streams6();validateMethodV6(m,scopeV4);validateRetrievalControls(streams[0],m);validateRetrievalControls(streams[1],m);
 validateStreamV2(streams[0],['Q-001'],6);assert.throws(()=>validateStreamV2(streams[0],['Q-001'],5),/invalid value/);
 for(const mutate of [s=>delete s.searches[3].controlId,s=>s.searches[3].command+=' --retry 1',s=>s.searches[3].scope='different',s=>s.searches[3].exitCode=28,s=>s.searches[3].raw='Network timeout',s=>s.searches[3].status='observed',s=>s.searches.pop(),s=>s.searches[3].scopeItems=['SCOPE-001']]){
   const y=structuredClone(streams[0]);mutate(y);assert.throws(()=>validateRetrievalControls(y,m));
 }
 const m2=structuredClone(m);m2.retrievalControls[0].expectedExitCode=1;assert.throws(()=>validateMethodV6(m2,scopeV4),/non-success/);
 const m3=structuredClone(m);m3.retrievalControls[0].expectedDiagnostic='404';assert.throws(()=>validateMethodV6(m3,scopeV4),/generic/);
 const evidence=evidence5(streams);evidence.claims[0].absence=true;evidence.claims[0].searches=['A-SEARCH-004'];assert.throws(()=>validateEvidenceV2(evidence,['Q-001'],m,streams),/absence claim/);
});
test('v6 repeat of exact approved negative control passes; unexpected error, drift or ordinary missing search blocks',()=>{
 const m=method6(),streams=streams6(),r={...freshFor(streams),role:'freshness',input_digest:'d'};
 assert.deepEqual(validateFreshness(r,'d',streams,['C-001'],m,6).blocked,[]);
 const control=r.searches.find(x=>x.controlId);
 for(const mutate of [x=>x.exitCode=28,x=>delete x.controlId,x=>x.capture.command+=' -v',x=>{x.capture.raw='404 on unrelated endpoint';x.capture.sha256=sha256(x.capture.raw);},x=>{x.capture.raw=failureRaw+'different';x.capture.sha256=sha256(x.capture.raw);}]) {
   const y=structuredClone(r);mutate(y.searches.find(x=>x.controlId));assert.throws(()=>validateFreshness(y,'d',streams,['C-001'],m,6));
 }
 const drift=structuredClone(r);drift.searches.find(x=>x.controlId).impact='material';assert.deepEqual(validateFreshness(drift,'d',streams,['C-001'],m,6).blocked,[control.id]);
 const unexpected=structuredClone(streams);const x=unexpected[0].searches[3];x.status='unavailable';x.exitCode=28;x.raw='network timeout';x.sha256=sha256(x.raw);validateRetrievalControls(unexpected[0],m);
 const failed={...freshFor(unexpected),role:'freshness',input_digest:'d'};assert.deepEqual(validateFreshness(failed,'d',unexpected,['C-001'],m,6).blocked,[x.id]);
 const ordinary=streams4();ordinary[0].searches[0].status='unavailable';ordinary[0].searches[0].exitCode=22;ordinary[0].searches[0].limits='missing content';const unknown={...freshFor(ordinary),role:'freshness',input_digest:'d'};
 assert.deepEqual(validateFreshness(unknown,'d',ordinary,['C-001'],m,6).blocked,[ordinary[0].searches[0].id]);
 const forged=structuredClone(unknown);forged.searches[0].impact='non-material';forged.searches[0].exitCode=0;assert.throws(()=>validateFreshness(forged,'d',ordinary,['C-001'],m,6),/unavailable evidence stays blocked/);
});
test('v6 full mission reaches decision with reproduced negative control while keeping ordinary source proof',()=>{
 const f=make();try{
   f.commit({'knowledge/research/fixture/mission.json':{schema:'ocelle-research-mission/v6',branch:'research/fixture',slug:'fixture',base:f.git('rev-parse','HEAD'),question:'Research negative access control, not private content absence'}});assert.equal(f.r('status').version,6);
   f.role('scope',scopeV4);f.role('methodology',method6());const m=f.role('methodology-challenge',challenge6());
   assert.deepEqual(m.retrieval_controls.map(x=>x.id),['CTRL-001']);f.r('approve-methodology',m.method_digest);f.r('begin-round');
   const streams=streams6(),e=evidence5(streams);e.claims[0].searches=['A-SEARCH-004','A-SEARCH-001'];
   const s=round5(f,streams,e);assert.equal(s.next,'freshness');assert.ok(s.review_inventory.includes('CTRL-001'));
   const ready=f.role('freshness',freshFor(streams));assert.equal(ready.next,'decision');assert.deepEqual(ready.freshness_blockers,[]);
   f.r('decide',ready.candidate_digest,'defer');assert.equal(f.r('require-complete').decision,'defer');
 }finally{f.close();}
});

function pinnedBlocked(f,slug,base,corroboration=false,material=false){
 f.git('switch','-qc','research/'+slug,base);
 f.commit({['knowledge/research/'+slug+'/mission.json']:{schema:'ocelle-research-mission/v'+(corroboration?4:3),branch:'research/'+slug,slug,base,question:'Read pinned brief and verify redundant anonymous retrieval'}});
 f.role('scope',corroboration?scopeV4:scopeV3);f.role('methodology',corroboration?method4():methodV3);const method=f.role('methodology-challenge',corroboration?challenge4():challengeV3());f.r('approve-methodology',method.method_digest);f.r('begin-round');
 const streams=corroboration?streams4():['A','B'].map(streamV3),url='https://github.com/x/y/blob/'+base+'/production.ts',rawUrl='https://raw.githubusercontent.com/x/y/'+base+'/production.ts';
 for(const s of streams){
   Object.assign(s.sources[0],{url,revision:base,locator:'entire production.ts',capture:{...cap('existing'),kind:'excerpt'}});
 }
 const add=(s,p,command)=>s.searches.push({...s.searches[0],...cap(failureRaw),id:p+'-SEARCH-004',command,scope:'Anonymous read of immutable full file',status:'unavailable',exitCode:22,limits:'anonymous unavailable; authorized content captured elsewhere'});
 const command='curl -fsS '+rawUrl;
 add(streams[1],'B',command);
 if(corroboration)add(streams[0],'A',command+' 2>&1');
 const e=corroboration?evidence4(streams):evidenceV3();e.claims[0].searches=['A-SEARCH-001','B-SEARCH-004',...(corroboration?['A-SEARCH-004']:[])];
 if(corroboration)round5(f,streams,e);
 else {f.role('gather-a',streams[0]);f.role('gather-b',streams[1]);f.role('probe',experiments4);f.role('synthesize',e,'# Pinned report');review3(f,e);}
 const fresh=freshFor(streams);if(material)fresh.sources[0].impact='material';
 // Historical v4 unknown rows did not have to repeat structured exitCode.
 if(corroboration)for(const x of fresh.searches.filter(s=>s.impact==='unknown'))delete x.exitCode;
 const state=f.role('freshness',fresh);assert.equal(state.next,'freshness-blocked');assert.equal(state.reviews_ready,true);
 return {slug,revision:state.head,candidateDigest:state.candidate_digest};
}
const pinArgs=(p,q)=>[p.slug,p.revision,p.candidateDigest,q.slug,q.revision,q.candidateDigest,'Accept reviewed evidence only if immutable redundant channel is proven'];
function reviewReconciliation(f,mutate=x=>x){
 const i=f.r('reconcile-input');
 const receipt={schema:'ocelle-research-reconciliation-review/v1',role:'reconcile-verify',input_digest:i.input_digest,reviewer:'verifier-vera',complete:true,
 coverage:i.inventory.map(id=>({id,checked:'Independently checked pinned evidence, original gate and authorized bytes: '+id})),
 proofs:i.proofs.map(x=>({...x,diagnostic,noUniqueEvidence:true,reason:'No unique content contribution; same full file at SHA via independent authorized reads',limitations:'Anonymous access remains unavailable'})),
 rechecks:i.rechecks.map(x=>({id:x.id,exitCode:x.exitCode,capture:{...cap(failureRaw),command:x.command,scope:x.scope}})),
 checkedAt:new Date().toISOString(),recommendationUnchanged:true,decisionReason:'Original recommendation remains policy admissible; no changes to any criterion',findings:[]};
 mutate(receipt);
 f.commit({[i.files[0]]:receipt});
 return f.r('reconcile-check',i.head);
}
test('formal reconciliation reads historical v3/v4 commits at exact pins, records separate human acceptance and preserves original gate',()=>{
 const f=make();try{
   f.git('remote','add','origin','https://github.com/x/y.git');
   const base=f.git('rev-parse','main'),original=pinnedBlocked(f,'original',base),corroborating=pinnedBlocked(f,'corroborating',base,true);
   const pinHead=f.git('rev-parse','research/original');
   f.git('switch','-qc','research/reconciliation',base);
   assert.throws(()=>f.r('reconcile-init',...pinArgs({...original,candidateDigest:'0'.repeat(64)},corroborating),'--baseline',f.git('rev-parse','HEAD')),/digest mismatch/);
   const s=f.r('reconcile-init',...pinArgs(original,corroborating),'--baseline',f.git('rev-parse','HEAD'));assert.equal(s.next,'reconcile-verify');assert.equal(s.original_gate,'freshness-blocked');
   assert.equal(s.proofs[0].sha256,sha256('existing'));assert.equal(s.rechecks.length,3);assert.throws(()=>f.r('reconcile-require-reviewed'),/not complete/);assert.throws(()=>f.r('reconcile-decide','0'.repeat(64),'accept'),/reviewed digest/);
   const verified=reviewReconciliation(f);assert.equal(verified.next,'reconcile-decision');assert.equal(verified.acceptable,true);assert.equal(f.r('reconcile-require-reviewed').reviewed_digest,verified.reviewed_digest);
   assert.throws(()=>f.r('reconcile-decide','0'.repeat(64),'accept'),/reviewed digest/);
   const accepted=f.r('reconcile-decide',verified.reviewed_digest,'accept');assert.equal(accepted.choice,'accept');assert.equal(accepted.original_gate,'freshness-blocked');
   assert.equal(f.r('reconcile-require-complete').recommendation,'adopt');
   const realNow=Date.now;try{Date.now=()=>accepted.expires+1000;const past=f.r('reconcile-status');assert.equal(past.historical_acceptance_valid,true);assert.equal(past.admission_expired,true);assert.equal(past.revalidation_required_before_validation,true);}finally{Date.now=realNow;}
   assert.equal(f.r('status-pinned','original',original.revision).candidate_digest,original.candidateDigest);
   assert.equal(f.git('rev-parse','research/original'),pinHead);assert.equal(f.git('rev-parse','research/corroborating'),corroborating.revision);
   assert.deepEqual(f.git('diff','--name-only',base,'HEAD').split('\n'),[
     'knowledge/research/reconciliation/reconciliation-decision.json','knowledge/research/reconciliation/reconciliation-review.json','knowledge/research/reconciliation/reconciliation.json']);
   f.git('switch','research/original');assert.equal(f.r('status').next,'freshness-blocked');assert.throws(()=>f.r('require-ready'),/not ready/);
   f.git('switch','-qc','research/reject-unsupported',base);f.r('reconcile-init',...pinArgs(original,corroborating),'--baseline',f.git('rev-parse','HEAD'));
   const negative=reviewReconciliation(f,r=>{r.recommendationUnchanged=false;r.proofs[0].noUniqueEvidence=false;r.findings=[{id:'RECON-001',severity:'blocking',target:'criteria-and-policy',finding:'Changed requirement',evidence:'comparison',remedy:'New targeted research'}];});
   assert.equal(negative.acceptable,false);assert.throws(()=>f.r('reconcile-decide',negative.reviewed_digest,'accept'),/unresolved/);
   assert.equal(f.r('reconcile-decide',negative.reviewed_digest,'reject').choice,'reject');
   f.git('switch','-qc','research/missing-recheck',base);f.r('reconcile-init',...pinArgs(original,corroborating),'--baseline',f.git('rev-parse','HEAD'));
   assert.throws(()=>reviewReconciliation(f,r=>r.rechecks.pop()),/reproduced failure inventory/);
 }finally{f.close();}
});
test('reconciliation cannot waive material/source freshness drift',()=>{
 const f=make();try{
   f.git('remote','add','origin','https://github.com/x/y.git');
   const base=f.git('rev-parse','main'),original=pinnedBlocked(f,'original',base,false,true),corroborating=pinnedBlocked(f,'corroborating',base,true);
   f.git('switch','-qc','research/reconciliation',base);
   assert.throws(()=>f.r('reconcile-init',...pinArgs(original,corroborating),'--baseline',f.git('rev-parse','HEAD')),/material drift, missing source/);
 }finally{f.close();}
});

test('native reconciliation wiring keeps an independent receipt and separate human decision',()=>{
 const file=p=>readFileSync(new URL('../../../'+p,import.meta.url),'utf8');
 const source=file('tooling/speckit/workflows/ocelle-reconcile/workflow.yml');
 assert.equal(source,file('.specify/workflows/ocelle-reconcile/workflow.yml'));
 assert.ok(source.indexOf('reconcile-check')<source.indexOf('reconcile-require-reviewed'));
 assert.ok(source.indexOf('id: reconciliation-gate')<source.indexOf('reconcile-decide'));
 assert.ok(source.includes('reconcile-require-complete')&&!source.includes('ocelle-implement'));
 assert.ok(file('.claude/skills/speckit-research-step/SKILL.md').includes('reconcile-input'));
 assert.equal(JSON.parse(file('.specify/workflows/workflow-registry.json')).workflows['ocelle-reconcile'].version,'2.0.0');
});

function pinnedAccepted(f,slug,base){
 f.git('switch','-qc','research/'+slug,base);
 f.commit({['knowledge/research/'+slug+'/mission.json']:{schema:'ocelle-research-mission/v4',branch:'research/'+slug,slug,base,question:'Independent related research'}});
 f.role('scope',scopeV4);f.role('methodology',method4());const method=f.role('methodology-challenge',challenge4());f.r('approve-methodology',method.method_digest);f.r('begin-round');
 const streams=streams4(),e=evidence4(streams); e.claims[0].searches=['A-SEARCH-001'];round5(f,streams,e,[],{fresh:[blocker]},[],'# Proposed bounded experiments\n- **T1 — sealing.** Positive control: seal then reject later replacement; verify the sealed state.\n- **T2 — streaming.** Negative control: reject substituted partial artifacts.');
 f.r('begin-round');const retained=streams.map(s=>({...s,lineage:[...s.sources,...s.searches].map(x=>({id:x.id,disposition:'retained',current:x.id,reason:'still relevant'}))}));
 const next={...e,alternativeLineage:e.alternativeLineage.map(x=>({...x,disposition:'retained'}))};
 round5(f,retained,next,[{id:'1/FRESH-001',status:'resolved',evidence:'source verified'}],{},[],'# Proposed bounded experiments\n- **T1 — canonicalization.** Positive control: matching bytes. Negative control: divergent bytes fail the check; unknown fields fail closed.');
 const ready=f.role('freshness',freshFor(retained));f.r('decide',ready.candidate_digest,'pilot');draft(f,'# Legacy draft');
 const s=f.r('require-complete');return {slug,revision:s.head,candidateDigest:s.candidate_digest};
}
function consolidationDraft(i){
 const c=case5('VAL-001');delete c.evidence;
 return {schema:'ocelle-research-consolidation-draft/v'+(i.inventory.version>=2?2:1),role:'consolidate-author',input_digest:i.input_digest,
 summary:'Both pinned candidates inform the proposed retry experiment.',scope:'Test request-binding effects',nonGoals:'No implementation or new searches',conflictAssessment:'Compared both candidate claims; no conflict found in this bounded fixture.',remainingUncertainty:'No empirical tests executed; revalidate assumptions.',
 cases:[{...c,scenario:'Retry effect identity',reason:'Discriminate repeated effects',questions:i.inventory.questions.map(q=>q.id),claims:i.inventory.claims.map(q=>q.id),scenarios:i.inventory.scenarios.map(q=>q.id),evidenceRequired:'Observed identity and effect traces',revalidation:'Recheck input facts at validation admission'}],
 questionCoverage:i.inventory.questions.map(q=>({id:q.id,sourceStatus:q.status,disposition:'conditional',reason:'Needs a control run',cases:['VAL-001']})),
 scenarioCoverage:i.inventory.scenarios.map(q=>({id:q.id,status:'planned',reason:'Mapped to retry test',cases:['VAL-001']})),...(i.inventory.version>=2?{controlCoverage:i.inventory.controls.map(c=>({id:c.id,status:'planned',caseId:'VAL-001',reason:'Mapped source control',check:c.source,passCriteria:'Correct control observed',failCriteria:'Distinct violating behavior observed'}))}:{}),conflicts:[]};
}
test('consolidation cannot waive historical gate or authorize validation, independently binds exact brief to accepted pins',()=>{
 const f=make();try{
   f.git('remote','add','origin','https://github.com/x/y.git');
   const base=f.git('rev-parse','main'),original=pinnedBlocked(f,'original',base),corroborating=pinnedBlocked(f,'corroborating',base,true);
   f.git('switch','-qc','research/reconciliation',base);f.r('reconcile-init',...pinArgs(original,corroborating),'--baseline',f.git('rev-parse','HEAD'));
   const checked=reviewReconciliation(f),accepted=f.r('reconcile-decide',checked.reviewed_digest,'accept');
   const recon={slug:'reconciliation',revision:accepted.head,reviewedDigest:accepted.reviewed_digest},standard=pinnedAccepted(f,'accepted-other',base);
   f.git('switch','-qc','research/consolidation',base);
   const request={question:'Consolidate exact two candidates for empirical tests',inputs:[{id:'PUR-R01',...standard},{id:'PUR-R02',...original,reconciliation:recon}],requiredScenarios:[{input:'PUR-R01',id:'T1'},{input:'PUR-R01',id:'R1-T1'},{input:'PUR-R01',id:'R1-T2'}],legacyNoScenarios:[{input:'PUR-R02',reason:'Fixture has no legacy validation rows; operator reviewed report'}]};
   const bad=structuredClone(request);delete bad.inputs[1].reconciliation;
   assert.throws(()=>f.r('consolidate-init',JSON.stringify(bad),'--baseline',f.git('rev-parse','HEAD')),/lacks completed actionable/);
   const wrong=structuredClone(request);wrong.inputs[1].reconciliation.reviewedDigest='0'.repeat(64);
   assert.throws(()=>f.r('consolidate-init',JSON.stringify(wrong),'--baseline',f.git('rev-parse','HEAD')),/not accepted at exact pin/);
   const missing=structuredClone(request);missing.requiredScenarios[0].id='T10';
   assert.throws(()=>f.r('consolidate-init',JSON.stringify(missing),'--baseline',f.git('rev-parse','HEAD')),/legacy scenario inventory/);
   const initialized=f.r('consolidate-init',JSON.stringify(request),'--baseline',f.git('rev-parse','HEAD'));assert.equal(initialized.next,'consolidate-author');
   assert.deepEqual(initialized.inventory.scenarios.map(s=>s.id),['PUR-R01/T1','PUR-R01/R1-T1','PUR-R01/R1-T2']);
   assert.ok(initialized.inventory.controls.some(x=>x.source.includes('unknown fields')));assert.equal(initialized.author_input_digest,initialized.input_digest);
   assert.equal(initialized.inventory.states[1].originalGate,'freshness-blocked');assert.equal(initialized.inventory.states[1].authority,'reconciled-evidence-only');
   const i=f.r('consolidate-input','consolidate-author'),body=consolidationDraft(i);
   const incomplete=structuredClone(body);incomplete.controlCoverage.pop();assert.throws(()=>validateConsolidationDraft(incomplete,i.input_digest,i.inventory),/individual source control inventory/);
   writeFileSync(join(f.cwd,i.files[0]),JSON.stringify(body));const report=f.r('consolidate-render');
   assert.match(report,/freshness-blocked/);assert.match(report,/unexecuted/);
   f.commit({[i.files[0]]:body,[i.files[1]]:report});assert.equal(f.r('consolidate-check','consolidate-author',i.head).next,'consolidate-verify');
   assert.throws(()=>f.r('consolidate-require-complete'),/incomplete/);
   const j=f.r('consolidate-input','consolidate-verify');assert.equal(j.author_input_digest,i.input_digest);assert.equal(j.verify_input_digest,j.input_digest);assert.notEqual(j.verify_input_digest,j.author_input_digest);
   f.commit({[j.files[0]]:{schema:'ocelle-research-consolidation-review/v2',role:'consolidate-verify',input_digest:j.input_digest,reviewer:'verifier-vera',complete:true,coverage:j.review_inventory.map(id=>({id,checked:'Compared pinned source and exact draft '+id})),findings:[]}});
   const review=f.r('consolidate-check','consolidate-verify',j.head);assert.equal(review.next,'consolidate-decision');
   assert.throws(()=>f.r('consolidate-decide','0'.repeat(64),'accept-brief'),/reviewed digest/);
   assert.equal(f.r('consolidate-decide',review.reviewed_digest,'accept-brief').choice,'accept-brief');
   const final=f.r('consolidate-require-complete');assert.equal(final.next,'complete');
   assert.equal(f.r('consolidate-status-pinned','consolidation',final.head).reviewed_digest,final.reviewed_digest);
   assert.ok(acceptedConsolidation(f.cwd,{slug:'consolidation',revision:final.head,reviewedDigest:final.reviewed_digest}).controls.length>=5);
   const decision=JSON.parse(readFileSync(join(f.cwd,final.directory,'consolidation-decision.json'),'utf8'));
   assert.equal(decision.authorizes_validation,false);assert.equal(decision.authorizes_delivery,false);
   assert.equal(f.git('rev-parse','research/original'),original.revision);assert.equal(f.git('rev-parse','research/reconciliation'),accepted.head);
   assert.equal(f.git('rev-parse','research/accepted-other'),standard.revision);
   // Original v1 brief recorded before stricter extraction. New validation admission
   // recovers historical controls read-only without revoking the accepted decision.
   f.git('switch','-qc','research/old-brief',base);
   const v1={schema:'ocelle-research-consolidation/v1',branch:'research/old-brief',slug:'old-brief',base,initializedAt:new Date().toISOString(),question:'Historic consolidation',inputs:request.inputs,requiredScenarios:[{input:'PUR-R01',scenario:'T1',locator:'Final proposed cases'}]};
   f.commit({'knowledge/research/old-brief/consolidation.json':v1});
   const oldi=f.r('consolidate-input','consolidate-author'),oldbody=consolidationDraft(oldi);
   writeFileSync(join(f.cwd,oldi.files[0]),JSON.stringify(oldbody));const oldReport=f.r('consolidate-render');
   f.commit({[oldi.files[0]]:oldbody,[oldi.files[1]]:oldReport});f.r('consolidate-check','consolidate-author',oldi.head);
   const oldv=f.r('consolidate-input','consolidate-verify');
   f.commit({[oldv.files[0]]:{schema:'ocelle-research-consolidation-review/v1',role:'consolidate-verify',input_digest:oldv.input_digest,reviewer:'verifier-vera',complete:true,coverage:oldv.review_inventory.map(id=>({id,checked:'Historic source comparison '+id})),findings:[]}});
   const oldr=f.r('consolidate-check','consolidate-verify',oldv.head),oldFinal=f.r('consolidate-decide',oldr.reviewed_digest,'accept-brief');
   f.git('switch','-qc','validation/new-brief-mission',base);
   const adm=runValidation(['init-brief','old-brief',oldFinal.head,oldFinal.reviewed_digest,'Validate the accepted brief only','--baseline',base],f.cwd);
   assert.equal(adm.next,'hypotheses');assert.equal(adm.version,2);assert.ok(adm.brief.controls.some(x=>x.scenario==='PUR-R01/R1-T2'));assert.equal(adm.brief.authorizesValidation,false);
   assert.equal(f.git('rev-parse','research/old-brief'),oldFinal.head);
   // A separate blocked draft cannot be accepted and can only be rejected.
   f.git('switch','-qc','research/consolidation-blocked',base);f.r('consolidate-init',JSON.stringify(request),'--baseline',f.git('rev-parse','HEAD'));
   const a=f.r('consolidate-input','consolidate-author'),d=consolidationDraft(a);
   writeFileSync(join(f.cwd,a.files[0]),JSON.stringify(d));const rendered=f.r('consolidate-render');
   f.commit({[a.files[0]]:d,[a.files[1]]:rendered});f.r('consolidate-check','consolidate-author',a.head);
   const v=f.r('consolidate-input','consolidate-verify');
   f.commit({[v.files[0]]:{schema:'ocelle-research-consolidation-review/v2',role:'consolidate-verify',input_digest:v.input_digest,reviewer:'verifier-vera',complete:true,coverage:v.review_inventory.map(id=>({id,checked:'Compared evidence '+id})),findings:[{id:'CONSOL-001',target:'control-discrimination',category:'missing-control',severity:'blocking',finding:'Negative control misses relevant behavior',evidence:'Test contract',remedy:'Redesign control in new ledger'}]}});
   const blocked=f.r('consolidate-check','consolidate-verify',v.head);
   assert.throws(()=>f.r('consolidate-decide',blocked.reviewed_digest,'accept-brief'),/blocked consolidation/);
   assert.equal(f.r('consolidate-decide',blocked.reviewed_digest,'reject').choice,'reject');
 }finally{f.close();}
});
test('consolidation exact scenario and answer coverage, scoped claim references and discriminating controls',()=>{
 const inventory={states:[{id:'R01'},{id:'R02'}],questions:[{id:'R01/Q-001',status:'unknown'},{id:'R02/Q-001',status:'supported'}],claims:[{id:'R01/C-001',question:'R01/Q-001',status:'unknown'},{id:'R02/C-001',question:'R02/Q-001',status:'supported'}],scenarios:[{id:'R01/T1'},{id:'R02/SCEN-001'}]};
 const body=consolidationDraft({inventory,input_digest:'d'});validateConsolidationDraft(body,'d',inventory);
 for(const mutate of [x=>x.questionCoverage.pop(),x=>x.questionCoverage[0].sourceStatus='supported',x=>x.questionCoverage[0].disposition='carry',x=>x.scenarioCoverage.pop(),x=>x.scenarioCoverage[0].status='uncovered',x=>x.cases[0].positiveControl=x.cases[0].negativeControl,x=>x.cases[0].claims.push('R02/C-999'),x=>x.cases[0].questions.pop(),x=>x.cases[0].revalidation='',x=>x.questionCoverage[1].cases=[]]){
  const y=structuredClone(body);mutate(y);assert.throws(()=>validateConsolidationDraft(y,'d',inventory));
 }
});

test('legacy parser ignores prose mentions, extracts labelled and individual controls, keeps table columns',()=>{
 const rows=parseLegacyScenarios('# Summary\nT1 was mentioned, no scenario.\n## Proposed conformance matrix\n| ID | Requirement | Positive control | Negative control |\n|---|---|---|---|\n| PR-01 | Resume task | Good peer | Bad peer must fail; unknown identity must be refused |\n## Proposed bounded experiments\n- **T1 — Request replay.** Positive control: same task. Negative control: changed content rejects; unknown fields must be refused.\n## Evidence\n- T2 — not a scenario');
 assert.deepEqual(rows.map(x=>x.scenario),['PR-01','T1']);assert.ok(rows[0].controls.some(c=>c.source.includes('unknown identity')));assert.ok(rows[1].controls.some(c=>c.source.includes('unknown fields')));
});
test('v7 baseline approval and stricter structured policy; duplicate admission prose and weakened policy rejected',()=>{
 const f=make();try{
   assert.throws(()=>f.r('init','question'),/baseline/);assert.throws(()=>f.r('init','question','--baseline','0'.repeat(40)),/baseline/);
   assert.equal(f.r('init','question','--baseline',f.git('rev-parse','HEAD')).version,7);
   f.role('scope',scopeV4);
   const stricter=method6();stricter.decisionPolicy.pilot.answers='known';stricter.decisionPolicy.pilot.feasibility='supported';
   validateMethodV7(stricter);
   const bad=structuredClone(stricter);bad.checks[0].criterion='Adopt or pilot requires no unknown answers';assert.throws(()=>validateMethodV7(bad),/duplicated admission rule/);
   const weak=structuredClone(stricter);weak.decisionPolicy.adopt.answers='any';assert.throws(()=>validateMethodV7(weak),/weakens/);
   f.role('methodology',stricter);
   const receipt={...challenge6(),coverage:[...challenge6().coverage,{id:'admission-policy',checked:'Compared all normative admission conditions to structured policy'}],
      policyAlignment:Object.entries(stricter.decisionPolicy).map(([choice,policy])=>({choice,policy,checked:'Checked original operator scope and all criterion/disconfirmation clauses',contradictions:[]}))};
   const m=f.role('methodology-challenge',receipt);assert.equal(m.next,'approve-methodology');assert.equal(m.decision_policy.pilot.answers,'known');
   const e=evidence5(streams6());e.recommendation='pilot';e.answers[0].status='unknown';
   assert.throws(()=>validateEvidenceV2(e,['Q-001'],stricter,streams6(),7),/approved admission policy/);
 }finally{f.close();}
});

test('consolidation v2 cannot downgrade missing-control or coverage-overclaim to note; v1 historical notes remain readable',()=>{
 const make=(version,category,severity)=>({schema:'ocelle-research-consolidation-review/v'+version,role:'consolidate-verify',reviewer:'verifier-vera',complete:true,input_digest:'d',coverage:[{id:'scope',checked:'checked exact source'}],findings:[{id:'CONSOL-001',target:'scope',category,severity,finding:'missed one control',evidence:'source row',remedy:'add control'}]});
 for(const category of ['missing-control','coverage-overclaim','false-claim','invalid-test','authority','material-provenance'])assert.throws(()=>validateConsolidationReview(make(2,category,'note'),'d',['scope'],2),/must block/);
 validateConsolidationReview(make(2,'hygiene','note'),'d',['scope'],2);
 validateConsolidationReview(make(2,'missing-control','blocking'),'d',['scope'],2);
 validateConsolidationReview(make(1,'missing-control','note'),'d',['scope'],1);
});
