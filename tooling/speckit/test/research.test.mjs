import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, realpathSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { run, validateStream, validateEvidence, validateExperiments, validateReview, validateMethodV2, validateMethodChallenge, validateStreamV2, validateEvidenceV2, validateFreshness, researchDecisionPolicy, validateMethodV4, validateStreamV4, validateEvidenceV4, renderResearchInventory, validateResearchInventory } from '../bin/research.mjs';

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
    f.git('switch','research/fixture');f.r('init','question');
    writeFileSync(join(f.cwd,'production.ts'),'modified');
    assert.throws(()=>f.r('status'),/dirty/);
    f.git('add','production.ts');f.git('commit','-sm','out of scope');
    f.commit({'production.ts':'existing'});assert.throws(()=>f.r('status'),/out-of-mission/);
  }finally{f.close();}
  const g=make();try{
    g.r('init','question');const i=g.r('input','scope');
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
  for(const role of ['scope','methodology','methodology-challenge','gather-a','gather-b','probe','synthesize','fresh','architecture','testing','verify','freshness','handoff']){
    assert.ok(source.includes('input '+role)&&source.includes('check '+role+' {{'));
  }
  assert.ok(source.indexOf('require-ready')<source.indexOf('id: operator-decision'));
  assert.ok(source.indexOf('id: methodology-gate')<source.indexOf('approve-methodology'));
  assert.ok(!source.includes('workflow: "ocelle-sdd"')&&!source.includes('workflow: "ocelle-implement"'));
  assert.equal(JSON.parse(file('.specify/workflows/workflow-registry.json')).workflows['ocelle-research'].version,'4.0.0');
  assert.ok(source.includes("steps.methodology-check.output.data.next == 'methodology-challenge'"));
  assert.ok(!source.includes('output.data.version == 2'));
  assert.equal(JSON.parse(file('.specify/extensions/.registry')).extensions.research.version,'4.0.0');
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
   assert.equal(f.r('init','Evaluate baseline and prior art').version,4);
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

 }finally{f.close();}
});

test('v4 blocks a methodology challenge missing scope or controller-policy coverage',()=>{
 const f=make();try{f.r('init','Validate each scope item');f.role('scope',scopeV4);f.role('methodology',method4());const c=challenge4();c.coverage=c.coverage.filter(x=>x.id!=='decision-policy');assert.throws(()=>f.role('methodology-challenge',c),/inventory/);assert.throws(()=>f.r('require-method-ready'),/inventory/);}finally{f.close();}
});
test('pilot admission cannot accept refuted feasibility; unknown remains permissible',()=>{
 const streams=streams4(),e=evidence4(streams),m=method4();e.recommendation='pilot';e.alternatives[0].feasibility.status='unknown';assert.equal(validateEvidenceV2(e,['Q-001'],m,streams).pilotable,true);
 e.alternatives[0].feasibility.status='refuted';assert.throws(()=>validateEvidenceV2(e,['Q-001'],m,streams),/refuted feasibility/);
});
