import test from 'node:test';
import assert from 'node:assert/strict';
import { assertionKey, classifyStoryEvidence } from '../../../gates/lib/test-evidence.ts';
import { projectLineage } from '../../../gates/lib/story-lineage.ts';
import { inspectPhase } from '../bin/phase-evidence.mjs';
import { parseRequest, validateHostedRun, validateCIReceipt, makeCIReceipt, validateLineageReview } from '../bin/story-ci-evidence.mjs';

const A='a'.repeat(40), B='b'.repeat(40), C='c'.repeat(40), D='d'.repeat(64);
const assertion=(text,test='behaviour',line=2)=>({project:'p',file:'test/a.test.ts',test,source:{text,occurrence:1,line}});
const old=assertion('expect(x).toBe(1)'), next=assertion('expect(x).toStrictEqual(1)'), added=assertion('expect(y).toBe(2)','extra',3);
const reds=[{label:'phase',sha:C,assertions:[old]}];
const files=[{path:'test/a.test.ts',blob:B}];
const p={schema:'ocelle-tdd-lineage/v1',phase:2,base:A,redCommits:[{label:'phase',sha:C}],testFiles:files,
 mappings:[{label:'phase',from:assertionKey(old),to:next,reason:'strengthen equality'}],
 additional:[{lane:'base',assertion:added,reason:'new independently verified failure'}]};
test('post-red lineage preserves all historical identities and projects exact current failures',()=>{
 const q=projectLineage(p,{phase:2,base:A,reds,testFiles:files,scaffold:false});
 assert.deepEqual(q.byLane.base,[next,added]);assert.deepEqual(q.head,[next,added]);
 for(const alter of [x=>x.redCommits[0].sha=B,x=>x.testFiles[0].blob=C,x=>x.mappings[0].from='unknown',x=>x.mappings.push(x.mappings[0]),x=>x.additional[0].lane='scaffold',x=>x.additional[0].assertion=next,x=>x.mappings[0].to.source.text='']){
  const y=structuredClone(p);alter(y);assert.throws(()=>projectLineage(y,{phase:2,base:A,reds,testFiles:files,scaffold:false}));
 }
});
test('unmapped historical assertions remain required; unrelated extras cannot become historical obligations',()=>{
 const y=structuredClone(p);y.mappings=[];const q=projectLineage(y,{phase:2,base:A,reds,testFiles:files,scaffold:false});
 assert.deepEqual(q.byLane.base,[old,added]);assert.ok(q.head.some(x=>assertionKey(x)===assertionKey(old)));
});
test('replay classifier still rejects changed assertion identity and accepts explicitly mapped exact failing set',()=>{
 const inputs={selected:[{project:'p',file:'test/a.test.ts'}],changedTests:['test/a.test.ts'],changedLines:{'test/a.test.ts':[{start:2,end:2}]},sources:{'test/a.test.ts':['it("behaviour",() => {',next.source.text,'});']},run:{errors:[],files:[{project:'p',file:'test/a.test.ts',state:'failed',durationMs:1,errors:[],tests:[{name:'behaviour',state:'failed',startLine:1,errors:[{name:'AssertionError',message:'expected 0 to equal 1',line:2}]}]}]}};
 assert.equal(classifyStoryEvidence({...inputs,expected:[old]}).status,'invalid');
 assert.equal(classifyStoryEvidence({...inputs,expected:[next]}).status,'red');
});
const marker='<!-- ocelle-story-tdd: specs/076-component-colocation-atomic-design 2 -->';
const request={feature:'specs/076-component-colocation-atomic-design',phase:2};
const meta={repository:'Ocelle-HQ/ocelle-components',candidate:B,feature:request.feature,phase:2,run:123,attempt:1,artifact:'story-tdd-2-attempt-1',environment:{image:'ubuntu-24.04',imageVersion:'1',node:'v24.24.0',font:'font match',browser:'Chromium'}};
const tdd={phase:2,status:'pass',base:A,head:B,head_exit:0,final_tests_on_base_exit:1,final_tests_on_scaffold_exit:null,red_commits:[{label:'phase',sha:C,exit_code:1}],problems:[],focused:{}};
const hosted={id:123,run_attempt:1,event:'pull_request',status:'completed',conclusion:'success',head_sha:B,path:'.github/workflows/story-tdd-evidence.yml',head_repository:{full_name:meta.repository}};
const jobs=[{name:'Story TDD evidence',head_sha:B,status:'completed',conclusion:'success'}];
const artifact={id:42,name:meta.artifact,expired:false,digest:'sha256:'+D};
test('explicit same-repository CI request, no arbitrary path or ambiguous selection',()=>{
 assert.deepEqual(parseRequest(marker),request);
 for(const body of ['<!-- ocelle-story-tdd: ../../ 2 -->',marker+'\n'+marker,'<!-- ocelle-story-tdd: specs/076-x 0 -->',''])assert.throws(()=>parseRequest(body));
});
test('CI receipt requires exact candidate, workflow, completed job, attempt, hash and all TDD verdicts',()=>{
 assert.doesNotThrow(()=>validateHostedRun(meta,hosted,jobs,artifact,D));
 for(const patch of [{head_sha:A},{conclusion:'failure'},{path:'.github/workflows/ci.yml'},{run_attempt:2},{event:'workflow_dispatch'}])assert.throws(()=>validateHostedRun(meta,{...hosted,...patch},jobs,artifact,D));
 assert.throws(()=>validateHostedRun(meta,hosted,[{...jobs[0],conclusion:'skipped'}],artifact,D));
 assert.throws(()=>validateHostedRun(meta,hosted,jobs,artifact,'e'.repeat(64)));
 const r=makeCIReceipt(meta,tdd,artifact,D);assert.doesNotThrow(()=>validateCIReceipt(r,tdd));
 for(const patch of [{head:A},{status:'fail'},{head_exit:1},{deferred_ci:[{file:'test'}]},{red_commits:[]}])assert.throws(()=>validateCIReceipt(r,{...tdd,...patch}));
});
test('lineage review exact candidate, digest and every mapping/extra/file verified; CI review binds receipt',()=>{
 const lane={digest:D,reviewIds:['mapping:phase:0','additional:base:0','file:test/a.test.ts']};
 const t={...tdd,post_red_lineage:lane};
 const review={schema:'ocelle-tdd-lineage-review/v1',reviewer:'tester-timmy',phase:2,head:B,lineage_digest:D,verdict:'approved',coverage:lane.reviewIds.map(id=>({id,checked:'actual semantics and distinguishing negative control',proof:'observed output'}))};
 assert.doesNotThrow(()=>validateLineageReview(review,t));
 assert.throws(()=>validateLineageReview({...review,coverage:review.coverage.slice(1)},t));
 assert.throws(()=>validateLineageReview({...review,head:A},t));
 const e={base:A,boundary:B,round:1,reviewSections:true,blocking:false,exempt:false,tdd:t,
 review:{phase:'2',round:'1',reviewer:'reviewer-renata',verdict:'approved',base:A,head:B,tdd_check:'pass',contract_check:'pass',mutation_check:'pass',checks_check:'pass',plants_check:'pass'}};
 const inspect=()=>inspectPhase({phase:2,open:0},e,(a,b)=>a===b,false);
 assert.ok(inspect().problems.some(x=>x.includes('lineage')));
 e.lineage={ready:true,digest:D};e.review.tdd_lineage_digest=D;
 assert.equal(inspect().problems.length,0);
 e.tdd={...tdd,ci:{candidate:B}};assert.ok(inspect().problems.some(x=>x.includes('CI TDD')));
});

test('native git: hosted candidate and red anchors survive folding; input drift fails closed',async()=>{
 const {execFileSync}=await import('node:child_process');
 const {mkdtempSync,mkdirSync,writeFileSync,rmSync}=await import('node:fs');
 const {tmpdir}=await import('node:os');const {join}=await import('node:path');
 const {fileURLToPath}=await import('node:url');
 const {validateCandidateInputs}=await import('../bin/story-ci-evidence.mjs');
 const root=mkdtempSync(join(tmpdir(),'story-lineage-')), old=process.cwd();
 const script=fileURLToPath(new URL('../bin/fold-history.sh',import.meta.url));
 const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();
 const write=(path,data)=>writeFileSync(join(root,path),data);
 const commit=message=>{git('add','.');git('commit','-m',message,'-s');return git('rev-parse','HEAD');};
 try {
  git('init','-b','mission');git('config','user.name','Test');git('config','user.email','test@example.invalid');
  const f='specs/001-fixture', d=f+'/reviews/phase-2';mkdirSync(join(root,d),{recursive:true});
  write('source.ts','old');const base=commit('base');
  write('test.ts','red');const red=commit('test: red');
  write('source.ts','new');write(d+'/base.sha',base+'\n');write(d+'/red-commits','phase '+red+'\n');
  const candidate=commit('feat: green');
  write(d+'/tdd-check.json',JSON.stringify({status:'pass',head:candidate}));write(d+'/tdd-ci-receipt.json','{}');commit('receipt');
  write(d+'/round-1.md','review');const boundary=commit('review');
  process.chdir(root);
  assert.doesNotThrow(()=>validateCandidateInputs(f,2,candidate));
  const result=JSON.parse(execFileSync('bash',[script,base,f,'phase-2'],{cwd:root,encoding:'utf8'}));
  assert.equal(result.ok,true);git('merge-base','--is-ancestor',candidate,'HEAD');git('merge-base','--is-ancestor',red,'HEAD');
  assert.equal(git('show','HEAD:'+d+'/red-commits'),'phase '+red);
  assert.doesNotThrow(()=>validateCandidateInputs(f,2,candidate));
  write(d+'/test-scope.txt','different\n');commit('changed replay input');
  assert.throws(()=>validateCandidateInputs(f,2,candidate));
  git('reset','--hard',boundary);write('source.ts','changed');commit('changed source');
  assert.throws(()=>validateCandidateInputs(f,2,candidate));
 } finally {process.chdir(old);rmSync(root,{recursive:true,force:true});}
});
