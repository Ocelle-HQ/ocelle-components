import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, readFileSync, realpathSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import * as validation from '../bin/validation.mjs';
const { run, validateExperimentResults } = validation;

const verdict=status=>status==='inconclusive'?{captureStatus:'not-run',executionVerdict:'incomplete',controlVerdicts:{positive:'not-observed',negative:'not-observed'},candidateObservation:'inconclusive'}:{captureStatus:'complete',executionVerdict:'valid',controlVerdicts:{positive:'passed',negative:'passed'},candidateObservation:status};
const hash=s=>createHash('sha256').update(s).digest('hex');
const hyp={schema:'ocelle-validation-hypotheses/v1',scope:'one contract',limits:'isolated only',references:[],hypotheses:[{id:'H-001',statement:'Candidate recovers original task',mandatory:true,support:'same task after crash',refute:'different task or indefinite working',limits:'one environment'}]};
const design={schema:'ocelle-validation-design/v1',budget:{minutes:30,runs:3},environment:'isolated offline Node',independence:'separate peers, no shared implementation',harnessFiles:['harness/controls.js'],prototypes:[{id:'A',language:'Go',independence:'independent peer',files:['prototypes/a/peer.go']},{id:'B',language:'Python',independence:'independent peer',files:['prototypes/b/peer.py']}],experiments:[{id:'E-001',hypothesis:'H-001',mode:'local',candidate:'node harness/controls.js candidate',candidateOutcomes:{supported:{expectedExit:0,expectedLine:'RECOVERED'},refuted:{expectedExit:1,expectedLine:'IDENTITY_MISMATCH'}},positive:{command:'node harness/controls.js good',expectedExit:0,expectedLine:'CONTROL_RECOVERED'},negative:{command:'node harness/controls.js broken',expectedExit:1,expectedLine:'CONTROL_IDENTITY_MISMATCH'},criterion:'same identity after crash',limits:'bounded run'}]};
function fixture(){
 const cwd=realpathSync(mkdtempSync(join(tmpdir(),'ocelle-validation-test-')));
 const git=(...args)=>execFileSync('git',args,{cwd,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
 git('init','-q','-b','main');git('config','user.name','Fixture');git('config','user.email','fixture@example.invalid');
 writeFileSync(join(cwd,'production.ts'),'untouched');git('add','.');git('commit','-qm','base');git('switch','-qc','validation/fixture');
 const r=(...args)=>run(args[0]==='init'&&args.length===2?[...args,'--baseline',git('rev-parse','HEAD')]:args,cwd);
 const write=(files)=>{for(const [p,v] of Object.entries(files)){const f=join(cwd,p);mkdirSync(dirname(f),{recursive:true});writeFileSync(f,typeof v==='string'?v:JSON.stringify(v,null,2)+'\n');}git('add','-A');git('commit','-sm','role');};
 const role=(name,body,extra={})=>{const i=r('input',name);const files={};if(body!==null)files[i.files[0]]={role:name,input_digest:i.input_digest,...body};Object.assign(files,extra);write(files);return r('check',name,i.head);};
 const review=(name,findings=[],previous=[])=>{const i=r('input',name);return role(name,{schema:'ocelle-validation-review/v1',reviewer:i.profile,complete:true,coverage:i.coverage.map(id=>({id,checked:'specific check: '+id})),findings,...(name.endsWith('verify')?{previous}:{})});};
 const initial=()=>{r('init','Validate recovery');role('hypotheses',hyp);role('design',design);};
 const designReviews=(findings=[],previous=[])=>{review('design-fresh',findings);review('design-architecture');review('design-protocol');return review('design-verify',[],previous);};
 const ready=()=>{initial();const s=designReviews();r('approve-design',s.design_digest);};
 const build=()=>{ready();for(const name of ['harness','prototype-a','prototype-b']){const i=r('input',name);role(name,null,Object.fromEntries(i.files.map(p=>[p,'fixture code'])));}return r('status');};
 const capture=(head,command,exitCode,raw='evidence')=>({head,command,exitCode,raw,sha256:hash(raw),observedAt:new Date().toISOString(),environment:'offline',outputLocator:'captured stdout/stderr'});
 const outcome=(status='supported',opts={})=>{const i=r('input','execute');const e=design.experiments[0];return {schema:'ocelle-validation-results/v2',candidateRevision:i.candidateRevision,results:[{id:e.id,status,reason:'observed boundary',...verdict(status),captures:[{kind:'candidate',...capture(i.candidateRevision,e.candidate,status==='refuted'?1:0,status==='refuted'?'IDENTITY_MISMATCH':'RECOVERED')},{kind:'positive',...capture(i.candidateRevision,e.positive.command,0,'CONTROL_RECOVERED')},{kind:'negative',...capture(i.candidateRevision,e.negative.command,1,'CONTROL_IDENTITY_MISMATCH')}],...opts}]};};
 const synth=(status='supported')=>{const i=r('input','synthesize');return role('synthesize',{schema:'ocelle-validation-synthesis/v1',answers:[{id:'H-001',status,experiments:['E-001'],reason:'based on observations'}],recommendation:status==='supported'?'proceed':'revise',limits:'one environment'}, {[i.files[1]]:'# Report\nObserved candidate and explicit limits.'});};
 const resultReviews=(findings=[],previous=[])=>{review('result-fresh',findings);review('result-architecture');review('result-protocol');review('result-testing');return review('result-verify',[],previous);};
 return {cwd,git,r,write,role,review,initial,designReviews,ready,build,outcome,synth,resultReviews,close:()=>rmSync(cwd,{recursive:true,force:true})};
}
const blocker={id:'F-001',severity:'blocking',target:'H-001',finding:'scope missed',evidence:'contract inspection',remedy:'revisit design'};
test('validation only on validation branch; no code before human digest approval, no preapproved run',()=>{
 const f=fixture();try{f.git('switch','main');assert.throws(()=>f.r('init','q'),/validation/);f.git('switch','validation/fixture');f.initial();assert.throws(()=>f.r('input','harness'),/expected/);const s=f.designReviews();assert.throws(()=>f.r('approve-design','a'.repeat(64)),/digest/);f.r('approve-design',s.design_digest);assert.throws(()=>f.r('input','execute'),/expected/);}finally{f.close();}
});
test('protocol review is required and a design blocker persists until independently resolved',()=>{
 const f=fixture();try{f.initial();const s=f.designReviews([blocker]);assert.equal(s.next,'design');assert.throws(()=>f.r('approve-design',s.design_digest),/ready|digest/);f.role('design',design);const t=f.designReviews([], [{id:'1/design-fresh/F-001',status:'resolved',evidence:'rechecked'}]);assert.equal(t.next,'approve-design');}finally{f.close();}
});
test('approved independent harness precedes prototypes; exact writes and append-only history enforced',()=>{
 const f=fixture();try{f.ready();const i=f.r('input','harness');f.write({[i.files[0]]:'harness','production.ts':'tamper'});assert.throws(()=>f.r('check','harness',i.head),/scope|inventory|append-only/);}finally{f.close();}
 const g=fixture();try{g.build();const file='knowledge/validation/fixture/harness/controls.js';g.write({[file]:'changed'});assert.throws(()=>g.r('status'),/scope|inventory|append-only/);}finally{g.close();}
});
test('conclusive evidence requires exact approved candidate and independently observed controls',()=>{
 for(const mutation of [x=>x.candidateRevision='a'.repeat(40),x=>x.results[0].captures.pop(),x=>x.results[0].captures[2].exitCode=0,x=>x.results[0].captures[1].raw='forged',x=>x.results[0].captures[0].command='different command']){
  const f=fixture();try{const s=f.build();f.r('authorize-run',s.run_digest);const o=f.outcome();mutation(o);assert.throws(()=>f.role('execute',o),/candidate|capture|control|digest|command|inventory|execution verdict/);}finally{f.close();}
 }
});
test('positive result permits proceed discussion only; refutation is valid completed evidence, not delivery approval',()=>{
 for(const status of ['supported','refuted','inconclusive']){
  const f=fixture();try{const s=f.build();assert.equal(s.next,'authorize-run');assert.throws(()=>f.r('authorize-run','a'.repeat(64)),/digest/);f.r('authorize-run',s.run_digest);f.role('execute',f.outcome(status,status==='inconclusive'?{captures:[],reason:'runner unavailable'}:{}));f.synth(status);const done=f.resultReviews();assert.equal(done.next,'decision');if(status!=='supported')assert.throws(()=>f.r('decide',done.candidate_digest,'proceed'),/mandatory/);f.r('decide',done.candidate_digest,status==='supported'?'proceed':'revise');assert.equal(f.r('require-complete').decision,status==='supported'?'proceed':'revise');assert.equal(readFileSync(join(f.cwd,'production.ts'),'utf8'),'untouched');}finally{f.close();}
 }
});
test('review blockers require a newly authorized evidence round, same frozen candidate',()=>{
 const f=fixture();try{const b=f.build();f.r('authorize-run',b.run_digest);f.role('execute',f.outcome());f.synth();const s=f.resultReviews([blocker]);assert.equal(s.next,'authorize-run');assert.equal(s.candidateRevision,b.candidateRevision);assert.throws(()=>f.r('decide',s.candidate_digest,'proceed'),/ready|digest/);f.r('authorize-run',s.run_digest);f.role('execute',f.outcome());f.synth();const t=f.resultReviews([],[{id:'1/result-fresh/F-001',status:'resolved',evidence:'reproduced raw result'}]);assert.equal(t.next,'decision');}finally{f.close();}
});
test('source and installed validation workflow parity; test-first and human gates wired',()=>{
 const file=p=>readFileSync(new URL('../../../'+p,import.meta.url),'utf8');
 const yaml=file('tooling/speckit/workflows/ocelle-validate/workflow.yml');
 assert.equal(yaml,file('.specify/workflows/ocelle-validate/workflow.yml'));
 assert.equal(file('tooling/speckit/extensions/validation/extension.yml'),file('.specify/extensions/validation/extension.yml'));
 assert.equal(file('tooling/speckit/extensions/validation/commands/speckit.validation.step.md'),file('.specify/extensions/validation/commands/speckit.validation.step.md'));
 assert.equal(file('.claude/skills/speckit-validation-step/SKILL.md'),file('.specify/extensions/validation/.specify-dev/agent-commands/claude/speckit-validation-step/SKILL.md'));
 assert.ok(yaml.indexOf('approve-design')<yaml.indexOf('input harness'));
 assert.ok(yaml.indexOf('input harness')<yaml.indexOf('input prototype-a'));
 assert.ok(yaml.indexOf('authorize-run')<yaml.indexOf('input execute'));
 assert.ok(yaml.includes('input design-protocol')&&yaml.includes('input result-protocol'));
 for(const role of ['hypotheses','design','design-fresh','design-architecture','design-protocol','design-verify','harness','prototype-a','prototype-b','execute','synthesize','result-fresh','result-architecture','result-protocol','result-testing','result-verify'])assert.ok(yaml.includes('input '+role)&&yaml.includes('check '+role+' {{'));
 assert.ok(yaml.includes("next == 'prototype-a'")&&yaml.includes("next == 'prototype-b'")&&yaml.includes("next == 'authorize-run'"));
 assert.match(file('.claude/agents/protocol-peter.md'),/name: protocol-peter/);
 assert.match(file('.claude/skills/ocelle-validate/SKILL.md'),/No publication|No automatic|No workflow automatically/);
 assert.ok(!yaml.includes('workflow: "ocelle-sdd"')&&!yaml.includes('workflow: "ocelle-implement"'));
 assert.equal(JSON.parse(file('.specify/workflows/workflow-registry.json')).workflows['ocelle-validate'].version,'2.0.0');
 assert.equal(JSON.parse(file('.specify/extensions/.registry')).extensions.validation.manifest_hash,'sha256:'+hash(file('tooling/speckit/extensions/validation/extension.yml')));
});

test('candidate and controls must match specific observed signals, not merely an exit code',()=>{
 const candidate='b'.repeat(40),t=Date.now()-1000;
 const cap=(kind,command,exitCode,raw)=>({kind,head:candidate,command,exitCode,raw,sha256:hash(raw),observedAt:new Date().toISOString(),environment:'pinned node 24',outputLocator:'stdout'});
 const e=design.experiments[0], row={id:e.id,status:'supported',reason:'recovered same task',captures:[cap('candidate',e.candidate,0,'RECOVERED'),cap('positive',e.positive.command,0,'CONTROL_RECOVERED'),cap('negative',e.negative.command,1,'CONTROL_IDENTITY_MISMATCH')]};
 const v={schema:'ocelle-validation-results/v1',candidateRevision:candidate,results:[row]};
 validateExperimentResults(v,design,candidate,t);
 for(const mutate of [
  x=>{x.results[0].captures[2].raw='MODULE_NOT_FOUND';x.results[0].captures[2].sha256=hash('MODULE_NOT_FOUND');},
  x=>{x.results[0].captures[0].exitCode=1;},
  x=>{x.results[0].captures[0].raw='RECOVERED\nIDENTITY_MISMATCH';x.results[0].captures[0].sha256=hash(x.results[0].captures[0].raw);x.results[0].captures[0].exitCode=1;},
  x=>{x.results[0].captures[1].head='c'.repeat(40);},
  x=>{x.results[0].captures[0].observedAt=new Date(t-1000).toISOString();},
  x=>{delete x.results[0].captures[0].outputLocator;}
 ]){const bad=structuredClone(v);mutate(bad);assert.throws(()=>validateExperimentResults(bad,design,candidate,t),/candidate|control|capture|authorization|locator/i);}
 assert.throws(()=>validateExperimentResults(v,{...design,budget:{minutes:1,runs:3}},candidate,t-120000),/budget/);
 const ci=structuredClone(design);ci.experiments[0].mode='ci';ci.experiments[0].repository='https://github.com/x/y';
 const remote=structuredClone(v);for(const c of remote.results[0].captures)Object.assign(c,{run:'https://github.com/x/y/actions/runs/123',head:candidate,jobStatus:'completed',job:'experiment',conclusion:'success'});
 validateExperimentResults(remote,ci,candidate,t);
 remote.results[0].captures[0].run='https://github.com/other/y/actions/runs/123';assert.throws(()=>validateExperimentResults(remote,ci,candidate,t),/repository|CI run/i);
});
test('design contract rejects indistinguishable support and refutation and mismatched control signals',()=>{
 const f=fixture();try{f.r('init','Validate recovery');f.role('hypotheses',hyp);const d=structuredClone(design);d.experiments[0].candidateOutcomes.refuted=d.experiments[0].candidateOutcomes.supported;assert.throws(()=>f.role('design',d),/discrimin|signal/i);}finally{f.close();}
});
test('empty prototypes can validate an existing pinned contract without writing delivery code',()=>{
 const f=fixture();try{f.r('init','Validate existing baseline');f.role('hypotheses',hyp);f.role('design',{...design,prototypes:[]});const s=f.designReviews();f.r('approve-design',s.design_digest);const i=f.r('input','harness');const b=f.role('harness',null,{[i.files[0]]:'isolated test harness'});assert.equal(b.next,'authorize-run');assert.equal(b.candidateRevision,b.head);assert.throws(()=>f.r('input','prototype-a'),/expected/);}finally{f.close();}
});

test('real detached-checkout probe captures actual distinguishing outcomes at the authorized revision',()=>{
 const f=fixture(),temp=mkdtempSync(join(tmpdir(),'ocelle-validation-probe-')),checkout=join(temp,'candidate');
 try{
  f.r('init','Validate a small recovery identity fixture');f.role('hypotheses',hyp);f.role('design',{...design,prototypes:[]});
  const ready=f.designReviews();f.r('approve-design',ready.design_digest);
  const i=f.r('input','harness');
  f.role('harness',null,{[i.files[0]]:`const mode=process.argv[2];const original={id:'task-1'};const received={id:mode==='broken'?'task-2':'task-1'};const equal=original.id===received.id;console.log(mode==='candidate'?(equal?'RECOVERED':'IDENTITY_MISMATCH'):equal?'CONTROL_RECOVERED':'CONTROL_IDENTITY_MISMATCH');process.exitCode=equal?0:1;`});
  const b=f.r('require-run-ready');f.r('authorize-run',b.run_digest);
  f.git('worktree','add','--detach',checkout,b.candidateRevision);
  const e=design.experiments[0],root=join(checkout,'knowledge/validation/fixture');
  const captures=['candidate','positive','negative'].map(kind=>{
   const command=kind==='candidate'?e.candidate:e[kind].command,parts=command.split(' ');
   const proc=spawnSync(process.execPath,parts.slice(1),{cwd:root,encoding:'utf8'});assert.equal(proc.error,undefined);
   const raw=proc.stdout+proc.stderr;
   const head=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
   return {kind,head,command,exitCode:proc.status,raw,sha256:hash(raw),observedAt:new Date().toISOString(),environment:process.version,outputLocator:'actual stdout/stderr'};
  });
  const result=f.role('execute',{schema:'ocelle-validation-results/v2',candidateRevision:b.candidateRevision,results:[{id:'E-001',status:'supported',...verdict('supported'),reason:'actual isolated output',captures}]});
  assert.equal(result.next,'synthesize');f.synth();const done=f.resultReviews();f.r('decide',done.candidate_digest,'proceed');
  assert.equal(f.r('require-complete').decision,'proceed');
 }finally{try{f.git('worktree','remove',checkout);}catch{}rmSync(temp,{recursive:true,force:true});f.close();}
});

test('entry gate rejects a negative control failing for the wrong semantic reason',()=>{
 const f=fixture();try{const b=f.build();f.r('authorize-run',b.run_digest);const o=f.outcome();
   const c=o.results[0].captures.find(x=>x.kind==='negative');c.raw='MODULE_NOT_FOUND';c.sha256=hash(c.raw);
   assert.throws(()=>f.role('execute',o),/control signal|execution verdict/i);
 }finally{f.close();}
});
test('budget exhaustion leaves blocked results terminal rather than granting an extra run',()=>{
 const f=fixture();try{f.r('init','Validate recovery');f.role('hypotheses',hyp);f.role('design',{...design,budget:{minutes:30,runs:1}});const d=f.designReviews();f.r('approve-design',d.design_digest);
   for(const name of ['harness','prototype-a','prototype-b']){const i=f.r('input',name);f.role(name,null,Object.fromEntries(i.files.map(p=>[p,'fixture code'])));}
   const b=f.r('require-run-ready');f.r('authorize-run',b.run_digest);f.role('execute',f.outcome());f.synth();const s=f.resultReviews([blocker]);assert.equal(s.next,'results-blocked');
   assert.throws(()=>f.r('authorize-run','a'.repeat(64)),/not ready/);assert.throws(()=>f.r('require-ready'),/not ready/);
 }finally{f.close();}
});

test('v2 execution validity distinct from supported/refuted hypothesis and failed controls',()=>{
 const f=fixture();try{
   assert.throws(()=>run(['init','q'],f.cwd),/baseline/);
   const b=f.build();f.r('authorize-run',b.run_digest);
   const refuted=f.outcome('refuted');validateExperimentResults(refuted,design,b.candidateRevision,Date.now()-1000,2);
   assert.equal(refuted.results[0].executionVerdict,'valid');assert.equal(refuted.results[0].status,'refuted');
   const mislabel=structuredClone(refuted);mislabel.results[0].status='supported';assert.throws(()=>validateExperimentResults(mislabel,design,b.candidateRevision,Date.now()-1000,2),/hypothesis verdict/);
   const invalid=f.outcome();const row=invalid.results[0],neg=row.captures.find(c=>c.kind==='negative');neg.raw='setup error';neg.sha256=hash(neg.raw);
   row.executionVerdict='invalid';row.controlVerdicts.negative='failed';row.status='inconclusive';
   validateExperimentResults(invalid,design,b.candidateRevision,Date.now()-1000,2);row.status='refuted';assert.throws(()=>validateExperimentResults(invalid,design,b.candidateRevision,Date.now()-1000,2),/hypothesis verdict/);
 }finally{f.close();}
});
test('accepted brief controls, findings, conflicts and revalidation cannot be silently dropped from validation design',()=>{
 const brief={cases:[{id:'VAL-001'}],controls:[{id:'R01/T1/negative-01',caseIds:['VAL-001']},{id:'R01/T1/negative-02',caseIds:['VAL-001']}],originalReviewFindings:[{id:'CONSOL-002'}],conflicts:[{id:'CONFLICT-001',cases:['VAL-001']}],sourceStates:[{id:'R01'}]};
 const sourceCoverage=[{id:'VAL-001',disposition:'included',hypotheses:['H-001'],reason:'selected test'},{id:'R01/T1/negative-01',disposition:'included',hypotheses:['H-001'],reason:'violation fixture'},{id:'R01/T1/negative-02',disposition:'deferred',hypotheses:[],reason:'requires separate design'},{id:'brief-review/CONSOL-002',disposition:'addressed',hypotheses:[],reason:'explicit correction documented'},{id:'CONFLICT-001',disposition:'deferred',hypotheses:[],reason:'separate product decision'}];
 const h={...hyp,sourceCoverage};validation.validateSourceCoverage(h,brief);
 const d={...design,sourceRevalidation:[{id:'R01',plan:'Recheck exact mutable source capture',onDrift:'Stop on material change'}],sourceExperiments:sourceCoverage.filter(x=>x.disposition==='included').map(x=>({id:x.id,experiments:['E-001'],observation:'independent fixture',passCriteria:'observes expected rejection',failCriteria:'violating implementation accepted'}))};
 validation.validateSourceExperiments(d,h,brief);
 assert.throws(()=>validation.validateSourceCoverage({...h,sourceCoverage:sourceCoverage.slice(1)},brief),/coverage/);
 assert.throws(()=>validation.validateSourceExperiments({...d,sourceExperiments:d.sourceExperiments.slice(0,1)},h,brief),/coverage/);
 assert.throws(()=>validation.validateSourceExperiments({...d,sourceRevalidation:[]},h,brief),/revalidation/);
});
