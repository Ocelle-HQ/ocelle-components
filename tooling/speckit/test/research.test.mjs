import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, realpathSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { run, validateStream, validateEvidence, validateExperiments, validateReview } from '../bin/research.mjs';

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
    r('init','What option meets the criterion?');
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
    g.commit({[i.files[0]]:{schema:'ocelle-research-brief/v1',role:'scope',input_digest:i.input_digest,decision:'d',scope:'s',nonGoals:'n',constraints:'c',questions:[{id:'Q-001',question:'x'}]},'knowledge/research/fixture/unexpected.md':'x'});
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
  for(const role of ['scope','methodology','gather-a','gather-b','probe','synthesize','fresh','architecture','testing','verify','handoff']){
    assert.ok(source.includes('input '+role)&&source.includes('check '+role+' {{'));
  }
  assert.ok(source.indexOf('require-ready')<source.indexOf('id: operator-decision'));
  assert.ok(source.indexOf('id: methodology-gate')<source.indexOf('approve-methodology'));
  assert.ok(!source.includes('workflow: "ocelle-sdd"')&&!source.includes('workflow: "ocelle-implement"'));
  assert.equal(JSON.parse(file('.specify/workflows/workflow-registry.json')).workflows['ocelle-research'].version,'1.0.0');
  assert.deepEqual(JSON.parse(file('.specify/extensions/.registry')).extensions.research.registered_commands.claude,['speckit.research.step']);
});
