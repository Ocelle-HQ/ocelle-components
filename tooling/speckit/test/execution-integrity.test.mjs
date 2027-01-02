import test from 'node:test';
import assert from 'node:assert/strict';
import { analysis, executionContract, executionReview } from '../bin/design-evidence-core.mjs';
import { regressionReview, REGRESSION_TOPICS } from '../bin/design-assurance.mjs';
import { architectureReview } from '../bin/architecture-evidence.mjs';
const spec = '- **FR-001**: Preserve the public format.\n';
const tasks = '## Phase 1: Work\n- [ ] T001 [P] Relocate module\n- [ ] T002 [P] Update fixture\n';
const contract = () => ({schema:'ocelle-execution-contract/v2',initialFacts:[],tasks:[
  {id:'T001',phase:1,dependsOn:[],requires:[],establishes:[],invalidates:[],covers:['FR-001'],writes:['old/module.js','new/module.js'],moves:[{from:'old/module.js',to:'new/module.js'}]},
  {id:'T002',phase:1,dependsOn:[],requires:[],establishes:[],invalidates:[],covers:[],writes:['test/fixture.js'],moves:[]}
],requirementProofs:[{id:'FR-001',owner:'T001',verify:'T001',behavior:'Public format stays stable',positive:'Compare old and new valid inputs',negative:'Reject invalid input',scope:'Packaged entry and fixture'}],checkpoints:[{after:'T002',requires:[],evidence:'Run public format checks'}]});
const digest='a'.repeat(64), head='b'.repeat(40), snapshot={digest,head};
const topicIds=['sequencing','compatibility','integration','architecture','verification','repository-drift'];
const topics=ids=>ids.map(id=>({id,assessment:'checked',evidence:'Synthetic evidence'}));
const f=(id,severity='MEDIUM',mandatory=false)=>({id,severity,mandatory,obligation:mandatory?'Constitution MUST: literal ownership':undefined,route:'tasks',claim:'Ownership gap',evidence:'Task source',remedy:'Repair owner',...(severity==='LOW'&&!mandatory?{deferralRationale:'Cosmetic wording only'}:{})});
const review=findings=>({schema:'ocelle-execution-review/v2',complete:true,head,input_digest:digest,topics:topics(topicIds),findings});
const reg=findings=>({schema:'ocelle-design-regression/v1',reviewer:'reviewer-renata',complete:true,round:1,head,input_digest:digest,topics:topics(REGRESSION_TOPICS),findings});
test('v2 requires explicit literal endpoints and proof ownership',()=>{
  assert.equal(executionContract(contract(),spec,tasks).tasks,2);
  for(const mutate of [c=>delete c.tasks[0].moves,c=>c.tasks[0].writes.pop(),c=>c.tasks[0].writes.shift(),c=>c.tasks[0].moves[0].to='old/module.js',c=>c.requirementProofs=[],c=>c.requirementProofs[0].verify='T002',c=>delete c.requirementProofs[0].negative]){
    const c=contract();mutate(c);assert.throws(()=>executionContract(c,spec,tasks));
  }
  const c=contract();c.tasks[1].writes=['new/module.js'];assert.throws(()=>executionContract(c,spec,tasks),/overlap/);
});
test('mandatory breaches block even LOW; MEDIUM blocks; cosmetic LOW needs rationale',()=>{
  for(const item of [f('EXEC-001','LOW',true),f('EXEC-001')])assert.equal(executionReview(review([item]),snapshot).blocking,1);
  const low=f('EXEC-001','LOW');assert.equal(executionReview(review([low]),snapshot).blocking,0);
  delete low.deferralRationale;assert.throws(()=>executionReview(review([low]),snapshot),/rationale/i);
});
test('regression and execution architecture enforce the same policy',()=>{
  assert.equal(regressionReview(reg([f('REG-001')]),snapshot,1,true).blocking,1);
  assert.equal(regressionReview(reg([f('REG-001','LOW',true)]),snapshot,1,true).blocking,1);
  const arch={schema:'ocelle-architecture-review/v1',reviewer:'architect-andy',complete:true,stage:'execution',round:1,head,input_digest:digest,topics:topics(['boundaries','compatibility','sequencing','graph-and-inventory','enforcement','integration']),findings:[{...f('ARCH-001','LOW',true),severity:'note',impact:'LOW',route:'remediate'}]};
  assert.equal(architectureReview(JSON.stringify(arch),{stage:'execution',round:1,input_digest:digest,strict:true}).blocking,1);
});

test("analysis classifies mandatory low and refuses unexplained optional low",()=>{
  const report=category=>"---\nanalyzed_at: 2026-01-01T00:00:00Z\nhead: "+head+"\ninput_digest: "+digest+"\ncritical: 0\nhigh: 0\nmedium: 0\nlow: 1\ncoverage: 100\n---\n\n| ID | Category | Severity | Location(s) | Summary | Recommendation |\n|----|----|----|----|----|----|\n| A1 | "+category+" | LOW | tasks | Gap | Fix |\n";
  assert.equal(analysis(report("mandatory: approved task scope"),snapshot,true).mandatory_low,1);
  assert.throws(()=>analysis(report("optional: cosmetics"),snapshot,true),/rationale/);
  assert.equal(analysis(report("optional: cosmetics").replace("Fix |","defer: cosmetic only |"),snapshot,true).mandatory_low,0);
});
