// Standalone empirical validation ledger. No command execution or GitHub writes by this controller.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve, join, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { acceptedConsolidation } from './research.mjs';

const need=(ok,msg)=>{if(!ok)throw Error('validation: '+msg);};
const text=(v,k)=>{need(typeof v==='string'&&v.trim().length>0,k+' requires text');return v;};
const object=(v,k)=>{need(v&&typeof v==='object'&&!Array.isArray(v),k+' requires object');return v;};
const array=(v,k)=>{need(Array.isArray(v),k+' requires array');return v;};
const one=(v,a,k)=>{need(a.includes(v),'invalid '+k);return v;};
const unique=(a,k)=>{need(new Set(a).size===a.length,'duplicate '+k);return a;};
const exact=(a,b,k)=>{unique(a,k);need(a.length===b.length&&a.every(x=>b.includes(x)),k+' inventory differs');};
const hash=s=>createHash('sha256').update(s).digest('hex');
const sha=s=>{need(typeof s==='string'&&/^[0-9a-f]{40}$/.test(s),'invalid candidate revision');return s;};
const time=t=>{need(typeof t==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/.test(t)&&Number.isFinite(Date.parse(t))&&Date.parse(t)<=Date.now(),'invalid observation timestamp');return Date.parse(t);};
const id=(s,p,k)=>{need(typeof s==='string'&&p.test(s),'invalid '+k);return s;};
const https=s=>{let u;try{u=new URL(s);}catch{need(false,'invalid source URL');}need(u.protocol==='https:'&&!u.username&&!u.password,'invalid source URL');return u;};
const pathIn=(value,prefix)=>{need(typeof value==='string'&&value.startsWith(prefix)&&value.split('/').every(x=>/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(x)),'invalid approved file scope');return value;};
const roles={
 hypotheses:'methodologist-maya',design:'tester-timmy',
 'design-fresh':'refuter-rik','design-architecture':'architect-andy','design-protocol':'protocol-peter','design-verify':'verifier-vera',
 harness:'tester-timmy','prototype-a':'implementer-ivan','prototype-b':'implementer-ivan',execute:'tester-timmy',synthesize:'analyst-alice',
 'result-fresh':'refuter-rik','result-architecture':'architect-andy','result-protocol':'protocol-peter','result-testing':'tester-timmy','result-verify':'verifier-vera'
};
const designReviews=['design-fresh','design-architecture','design-protocol','design-verify'];
const resultReviews=['result-fresh','result-architecture','result-protocol','result-testing','result-verify'];
const topics=['scope','controls','independence','budget','protocol'];
const protocolTopics=['protocol/identity','protocol/state-transition','protocol/ordering','protocol/failure-recovery','protocol/version-compatibility','protocol/interoperability','protocol/security-boundary','protocol/observability'];
const states=['supported','refuted','inconclusive'];
const schema=(v,name)=>need(v.schema==='ocelle-validation-'+name+'/v1','wrong '+name+' schema');
const digest=(role,head)=>hash(JSON.stringify([role,head]));
function hypotheses(h){
 schema(h,'hypotheses');text(h.scope,'scope');text(h.limits,'limits');
 for(const r of array(h.references,'references')){https(r.url);sha(r.revision);text(r.locator,'reference locator');}
 need(array(h.hypotheses,'hypotheses').length>0,'empty hypotheses');
 unique(h.hypotheses.map(x=>{id(x.id,/^H-\d{3}$/,'hypothesis');for(const k of ['statement','support','refute','limits'])text(x[k],k);need(x.support.trim()!==x.refute.trim(),'support and refute criteria must discriminate');need(typeof x.mandatory==='boolean','mandatory flag required');return x.id;}),'hypotheses');
 need(h.hypotheses.some(x=>x.mandatory),'at least one mandatory hypothesis');
}
// New validation missions admit the exact accepted brief, not mutable branch state.
function sourceInventory(brief){
 return brief?[...brief.cases.map(x=>({id:x.id,kind:'case',caseIds:[x.id]})),...brief.controls.map(x=>({id:x.id,kind:'control',caseIds:x.caseIds})),...brief.originalReviewFindings.map(x=>({id:'brief-review/'+x.id,kind:'finding',caseIds:[]})),...brief.conflicts.map(x=>({id:x.id,kind:'conflict',caseIds:x.cases}))]:[];
}
export function validateSourceCoverage(h,brief){
 if(!brief)return;
 const inventory=sourceInventory(brief),rows=array(h.sourceCoverage,'brief source coverage');
 exact(rows.map(x=>x.id),inventory.map(x=>x.id),'brief source coverage');
 for(const x of rows){
   one(x.disposition,inventory.find(y=>y.id===x.id).kind==='finding'?['included','deferred','addressed']:['included','deferred'],'source disposition');text(x.reason,'source disposition reason');
   unique(array(x.hypotheses,'source hypothesis links'),'source hypothesis links');
   need(x.hypotheses.every(id=>h.hypotheses.some(y=>y.id===id)),'source hypothesis link outside inventory');
   need(x.disposition==='included'?x.hypotheses.length>0:x.hypotheses.length===0,'deferred/included source hypothesis linkage');
   if(x.disposition==='included'&&inventory.find(y=>y.id===x.id).kind==='control'){
     const related=inventory.find(y=>y.id===x.id).caseIds;
     if(related.length)need(related.some(id=>rows.some(y=>y.id===id&&y.disposition==='included'&&x.hypotheses.some(h=>y.hypotheses.includes(h)))),'included control must trace to linked included brief case');
   }
 }
 for(const h0 of h.hypotheses)need(rows.some(x=>x.hypotheses.includes(h0.id)),'hypothesis not linked to brief source inventory');
 // A fresh brief-consumption design must preserve gaps as explicit deferrals, not assert a product-wide proceed.
}
export function validateSourceExperiments(d,h,brief){
 if(!brief)return;
 const revalidation=array(d.sourceRevalidation,'source freshness revalidation plan');
 exact(revalidation.map(x=>x.id),brief.sourceStates.map(x=>x.id),'source freshness revalidation inventory');
 for(const x of revalidation){text(x.plan,'exact mutable-source recheck plan before execution');text(x.onDrift,'disposition of material or unknown drift');}
 const included=h.sourceCoverage.filter(x=>x.disposition==='included'),rows=array(d.sourceExperiments,'brief source experiment mapping');
 exact(rows.map(x=>x.id),included.map(x=>x.id),'brief experiment coverage');
 for(const x of rows){
   const src=included.find(y=>y.id===x.id);
   unique(array(x.experiments,'mapped experiments'),'mapped experiments');need(x.experiments.length>0,'included proof item needs experiment');
   need(x.experiments.every(id=>d.experiments.some(e=>e.id===id&&src.hypotheses.includes(e.hypothesis))),'source experiment/hypothesis mismatch');
   text(x.observation,'individual source observation');text(x.passCriteria,'source pass criterion');text(x.failCriteria,'source fail criterion');need(x.passCriteria.trim()!==x.failCriteria.trim(),'source criteria must discriminate');
 }
}
const signal=(s,k)=>{object(s,k);need(Number.isInteger(s.expectedExit)&&s.expectedExit>=0&&s.expectedExit<=255,'invalid '+k+' exit');text(s.expectedLine,k+' signal');need(!/[\r\n]/.test(s.expectedLine),k+' signal must be a single exact output line');};
const matchesSignal=(c,s)=>c.exitCode===s.expectedExit&&c.raw.split(/\r?\n/).includes(s.expectedLine);
function design(d,h){
 schema(d,'design');object(d.budget,'budget');need(Number.isInteger(d.budget.minutes)&&d.budget.minutes>0&&Number.isInteger(d.budget.runs)&&d.budget.runs>=1&&d.budget.runs<=3,'budget requires positive minutes and 1..3 evidence rounds');
 text(d.environment,'environment');text(d.independence,'independence policy');
 const files=unique(array(d.harnessFiles,'harness files').map(x=>pathIn(x,'harness/')),'harness files');need(files.length>0,'independent harness required');
 const p=array(d.prototypes,'prototypes');need(p.length<=2,'v1 permits at most two isolated peers');
 for(let i=0;i<p.length;i++){const x=p[i];need(x.id===['A','B'][i],'prototype IDs and order must be A then B');text(x.language,'language');text(x.independence,'independent authoring');const fs=unique(array(x.files,'prototype files').map(y=>pathIn(y,'prototypes/'+x.id.toLowerCase()+'/')),'prototype files');need(fs.length>0,'empty prototype');}
 const hs=h.hypotheses.map(x=>x.id);
 unique(array(d.experiments,'experiments').map(x=>{
   id(x.id,/^E-\d{3}$/,'experiment');need(hs.includes(x.hypothesis),'experiment outside hypothesis inventory');
   one(x.mode,['local','ci'],'execution mode');for(const k of ['candidate','criterion','limits'])text(x[k],k);
   if(x.mode==='ci'){const u=https(x.repository);need(u.hostname==='github.com'&&/^\/[^/]+\/[^/]+$/.test(u.pathname)&&!u.search&&!u.hash,'invalid approved CI repository');}
   object(x.candidateOutcomes,'candidate outcomes');
   for(const k of ['supported','refuted'])signal(x.candidateOutcomes[k],'candidate '+k);
   need(x.candidateOutcomes.supported.expectedLine!==x.candidateOutcomes.refuted.expectedLine,'candidate signals must discriminate support and refutation');
   for(const k of ['positive','negative']){signal(x[k],k+' control');text(x[k].command,k+' command');}
   need(x.positive.expectedLine!==x.negative.expectedLine,'positive and negative controls must have distinct signals');
   unique([x.candidate,x.positive.command,x.negative.command],'candidate and control commands');return x.id;
 }),'experiments');
 for(const id of hs)need(d.experiments.some(x=>x.hypothesis===id),'missing experiment for '+id);
}
function review(v,role,coverage,prior){
 schema(v,'review');need(v.reviewer===roles[role]&&v.complete===true,'wrong or incomplete reviewer');
 exact(array(v.coverage,'review coverage').map(x=>x.id),coverage,'review coverage');for(const x of v.coverage)text(x.checked,'review evidence');
 unique(array(v.findings,'findings').map(x=>{id(x.id,/^F-\d{3}$/,'finding');one(x.severity,['blocking','note'],'finding severity');need(coverage.includes(x.target),'unknown finding target');for(const k of ['finding','evidence','remedy'])text(x[k],k);return x.id;}),'findings');
 if(role.endsWith('verify')){exact(array(v.previous,'previous blockers').map(x=>x.id),prior,'prior blockers');for(const x of v.previous){one(x.status,['resolved','unresolved'],'prior disposition');text(x.evidence,'prior resolution');}}
}
export function validateExperimentResults(v,d,candidate,authorizedAt,version=1){
 need(v.schema==='ocelle-validation-results/v'+version,'wrong results schema');need(v.candidateRevision===candidate,'result candidate revision mismatch');
 exact(array(v.results,'results').map(x=>x.id),d.experiments.map(x=>x.id),'experiment result');
 for(const r of v.results){
   one(r.status,states,'result status');text(r.reason,'result reason');const e=d.experiments.find(x=>x.id===r.id),cs=array(r.captures,'captures');
   unique(cs.map(c=>c.kind),'capture kinds');
   for(const c of cs){
     one(c.kind,['candidate','positive','negative'],'capture kind');const expected=c.kind==='candidate'?e.candidate:e[c.kind].command;
     need(c.command===expected,'capture command differs from approved contract');
     need(typeof c.raw==='string'&&Buffer.byteLength(c.raw,'utf8')<=65536&&c.sha256===hash(c.raw),'capture digest mismatch or capture exceeds 64 KiB');
     need(c.head===candidate,'capture candidate revision mismatch');
     const observed=time(c.observedAt);need(observed>=authorizedAt,'capture predates run authorization');
     need(observed<=authorizedAt+d.budget.minutes*60000,'capture outside approved run budget');
     text(c.environment,'observed environment');text(c.outputLocator,'capture output locator');need(Number.isInteger(c.exitCode)&&c.exitCode>=0&&c.exitCode<=255,'invalid capture exit code');
     if(e.mode==='ci'){const u=https(c.run),repo=https(e.repository);need(u.hostname==='github.com'&&/^\/[^/]+\/[^/]+\/actions\/runs\/\d+$/.test(u.pathname)&&!u.search&&!u.hash&&u.pathname.startsWith(repo.pathname+'/actions/runs/'),'invalid CI run URL or wrong approved repository');need(c.jobStatus==='completed','CI capture not completed at candidate');text(c.job,'CI job');one(c.conclusion,['success','failure'],'CI job conclusion');}
   }
   if(version>=2){
     const observation=(kind,expected,opposite)=>{
       const c=cs.find(x=>x.kind===kind);
       return !c?'not-observed':matchesSignal(c,expected)&&!c.raw.split(/\r?\n/).includes(opposite.expectedLine)?'passed':'failed';
     };
     const positive=observation('positive',e.positive,e.negative),negative=observation('negative',e.negative,e.positive);
     const support=observation('candidate',e.candidateOutcomes.supported,e.candidateOutcomes.refuted),refute=observation('candidate',e.candidateOutcomes.refuted,e.candidateOutcomes.supported);
     const candidateObservation=support==='passed'?'supported':refute==='passed'?'refuted':'inconclusive';
     const captureStatus=cs.length===3?'complete':cs.length?'partial':'not-run';
     const executionVerdict=cs.length!==3?'incomplete':positive==='passed'&&negative==='passed'&&candidateObservation!=='inconclusive'?'valid':'invalid';
     need(r.captureStatus===captureStatus&&r.executionVerdict===executionVerdict,'execution verdict contradicts captured commands/signals');
     need(r.controlVerdicts?.positive===positive&&r.controlVerdicts?.negative===negative,'control verdict contradicts observed signal');
     need(r.candidateObservation===candidateObservation,'candidate observation contradicts raw signal');
     need(r.status===(executionVerdict==='valid'?candidateObservation:'inconclusive'),'hypothesis verdict cannot be substituted for successful execution/control verdict');
   }
   if(r.status!=='inconclusive'){
     exact(cs.map(x=>x.kind),['candidate','positive','negative'],'conclusive capture');
     for(const k of ['positive','negative']){const c=cs.find(x=>x.kind===k),other=k==='positive'?'negative':'positive';need(matchesSignal(c,e[k])&&!c.raw.split(/\r?\n/).includes(e[other].expectedLine),'invalid '+k+' control signal');}
     const c=cs.find(x=>x.kind==='candidate'),other=r.status==='supported'?'refuted':'supported';
     need(matchesSignal(c,e.candidateOutcomes[r.status])&&!c.raw.split(/\r?\n/).includes(e.candidateOutcomes[other].expectedLine),'candidate outcome contradicts captured signal');
   }
 }
}
function synthesize(v,h,d,r){
 schema(v,'synthesis');text(v.limits,'synthesis limits');one(v.recommendation,['proceed','revise','retest','abandon'],'recommendation');
 exact(array(v.answers,'hypothesis answers').map(x=>x.id),h.hypotheses.map(x=>x.id),'hypothesis answer');
 for(const x of v.answers){
   const expected=d.experiments.filter(e=>e.hypothesis===x.id).map(e=>e.id);exact(array(x.experiments,'answer experiments'),expected,'answer experiment');
   const observed=r.results.filter(e=>expected.includes(e.id)).map(e=>e.status);
   const derived=observed.includes('refuted')?'refuted':observed.every(x=>x==='supported')?'supported':'inconclusive';
   need(x.status===derived,'hypothesis conclusion contradicts observed results');text(x.reason,'answer reasoning');
 }
 const eligible=h.hypotheses.filter(x=>x.mandatory).every(x=>v.answers.find(a=>a.id===x.id).status==='supported');
 need(v.recommendation!=='proceed'||eligible,'mandatory hypotheses not supported');
 return eligible;
}
function context(cwd){
 const git=(...args)=>execFileSync('git',args,{cwd,encoding:'utf8',stdio:['ignore','pipe','pipe'],maxBuffer:32*1024*1024});
 const g=(...a)=>git(...a).trim(),head=()=>g('rev-parse','HEAD');
 need(resolve(cwd)===resolve(g('rev-parse','--show-toplevel')),'run at worktree root');
 const branch=g('symbolic-ref','--short','HEAD'),match=/^validation\/([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(branch);
 need(match,'dedicated validation/<slug> branch required');
 const rel='knowledge/validation/'+match[1],dir=join(cwd,rel),manifest=rel+'/mission.json';
 const clean=()=>need(!g('status','--porcelain','--untracked-files=all'),'dirty worktree');
 const read=(rev,p)=>git('show',rev+':'+rel+'/'+p),json=(rev,p)=>JSON.parse(read(rev,p));
 const write=(file,data,msg)=>{clean();const f=join(dir,file);need(!existsSync(f),'refusing overwrite');mkdirSync(dirname(f),{recursive:true});writeFileSync(f,JSON.stringify(data,null,2)+'\n',{flag:'wx'});g('add','--',rel+'/'+file);g('commit','-s','-m',msg);clean();};
 const init=(request,baseline,briefPin=null)=>{
   clean();text(request,'operator question');need(sha(baseline)===head(),'operator approved baseline must equal HEAD');
   for(const p of ['knowledge','knowledge/validation',rel])if(existsSync(join(cwd,p)))need(lstatSync(join(cwd,p)).isDirectory(),'non-directory validation path');
   need(!existsSync(dir),'validation directory exists');
   if(briefPin)acceptedConsolidation(cwd,briefPin);
   write('mission.json',{schema:'ocelle-validation-mission/v2',branch,slug:match[1],base:head(),baselineApproval:{revision:baseline,accepted_by:'human:operator'},request,briefPin},'docs(validation): initialize mission');
 };
 function inspect(){
   clean();need(existsSync(join(cwd,manifest)),'validation mission not initialized');const m=json(head(),'mission.json');one(m.schema,['ocelle-validation-mission/v1','ocelle-validation-mission/v2'],'mission schema');const version=Number(m.schema.slice(-1));if(version>=2)need(m.baselineApproval?.revision===m.base&&m.baselineApproval.accepted_by==='human:operator','missing exact operator baseline approval');const brief=version>=2&&m.briefPin?acceptedConsolidation(cwd,m.briefPin):null;need(m.branch===branch&&m.slug===match[1],'mission identity mismatch');sha(m.base);text(m.request,'operator request');
   g('merge-base','--is-ancestor',m.base,head());
   const commits=g('rev-list','--reverse',m.base+'..HEAD').split('\n').filter(Boolean);need(commits.length>0,'empty validation history');
   let next='init',prev=m.base,lastRole=null,h,d,r,syn,designRound=1,resultRound=1,designPrior=[],resultPrior=[],blockers=[],candidateRevision=null,authorizedAt=0,eligible=false,decision=null;
   const designPath=()=> 'designs/'+designRound+'/',resultPath=()=> 'rounds/'+resultRound+'/';
   const coverage=()=>[...h.hypotheses.map(x=>x.id),...d.experiments.map(x=>x.id),...d.harnessFiles,...d.prototypes.map(x=>'prototype/'+x.id),...topics,...(brief?['brief-authority','brief-freshness-and-deferrals',...sourceInventory(brief).map(x=>x.id)]:[]),...(next.endsWith('-protocol')?protocolTopics:[]),...(next.startsWith('result-')?['provenance']:[])];
   const files=()=>{
     if(next==='init')return ['mission.json'];if(next==='hypotheses')return ['hypotheses.json'];if(next==='design')return [designPath()+'contract.json'];
     if(designReviews.includes(next))return [designPath()+next+'.json'];
     if(next==='approve-design')return ['design-approval.json'];if(next==='harness')return d.harnessFiles;
     if(next.startsWith('prototype-'))return d.prototypes.find(x=>x.id.toLowerCase()===next.slice(-1)).files;
     if(next==='authorize-run')return [resultPath()+'authorization.json'];if(next==='execute')return [resultPath()+'results.json'];if(next==='synthesize')return [resultPath()+'synthesis.json',resultPath()+'report.md'];
     if(resultReviews.includes(next))return [resultPath()+next+'.json'];if(next==='decision')return ['decision.json'];return [];
   };
   const endBuild=(rev)=>{candidateRevision=rev;next='authorize-run';};
   for(const rev of commits){
     need(!['complete','design-blocked','results-blocked'].includes(next),'commit after terminal validation state');
     need(g('rev-list','--parents','-n','1',rev)===rev+' '+prev,'validation history must be linear');
     const author=g('show','-s','--format=%an <%ae>',rev);need(g('show','-s','--format=%B',rev).split('\n').includes('Signed-off-by: '+author),'commit lacks matching author signoff');
     const expected=files(),raw=git('diff-tree','--no-commit-id','--name-status','--no-renames','-r','-z',prev,rev).split('\0').filter(Boolean);
     need(raw.length%2===0,'invalid commit inventory');const changed=[];
     for(let i=0;i<raw.length;i+=2){need(raw[i]==='A','validation is append-only');changed.push(raw[i+1]);}
     exact(changed,expected.map(p=>rel+'/'+p),'role scope '+next);
     for(const p of changed)need(g('ls-tree',rev,'--',p).startsWith('100644 blob '),'nonregular or executable validation file');
     const role=next;lastRole=role;
     if(role==='init'){need(rev===commits[0],'invalid manifest order');next='hypotheses';}
     else if(role==='approve-design'||role==='authorize-run'||role==='decision'){
       const v=json(rev,expected[0]);schema(v,role==='approve-design'?'design-approval':role==='authorize-run'?'run-authorization':'decision');
       need(v.accepted_by==='human:operator'&&v.input_digest===digest(role,prev),'stale operator digest');
       if(role==='approve-design'){next='harness';}
       else if(role==='authorize-run'){need(v.candidateRevision===candidateRevision,'wrong candidate authorization');authorizedAt=time(v.authorizedAt);next='execute';blockers=[];eligible=false;syn=null;r=null;}
       else {decision=one(v.choice,['proceed','revise','retest','abandon'],'operator decision');need(decision!=='proceed'||eligible,'mandatory hypotheses not supported');next='complete';}
     } else if(role==='harness'){if(d.prototypes.length)next='prototype-a';else endBuild(rev);}
     else if(role==='prototype-a'){if(d.prototypes.length===2)next='prototype-b';else endBuild(rev);}
     else if(role==='prototype-b')endBuild(rev);
     else {
       const v=json(rev,expected[0]);need(v.role===role&&v.input_digest===digest(role,prev),'role or stale input digest');
       if(role==='hypotheses'){hypotheses(v);if(version>=2)validateSourceCoverage(v,brief);h=v;next='design';}
       else if(role==='design'){design(v,h);if(version>=2)validateSourceExperiments(v,h,brief);d=v;blockers=[];next=designReviews[0];}
       else if(role==='execute'){validateExperimentResults(v,d,candidateRevision,authorizedAt,version);r=v;next='synthesize';}
       else if(role==='synthesize'){eligible=synthesize(v,h,d,r);syn=v;text(read(rev,expected[1]),'report');next=resultReviews[0];}
       else {
         const isDesign=designReviews.includes(role),round=isDesign?designRound:resultRound,seq=isDesign?designReviews:resultReviews,prior=isDesign?designPrior:resultPrior;
         review(v,role,coverage(),prior);blockers.push(...v.findings.filter(x=>x.severity==='blocking').map(x=>round+'/'+role+'/'+x.id));
         if(role.endsWith('verify')){
           blockers.push(...v.previous.filter(x=>x.status==='unresolved').map(x=>x.id));
           if(!blockers.length)next=isDesign?'approve-design':'decision';
           else if(isDesign){designPrior=[...blockers];if(designRound>=3)next='design-blocked';else{designRound++;next='design';}}
           else {resultPrior=[...blockers];if(resultRound>=d.budget.runs)next='results-blocked';else{resultRound++;next='authorize-run';}}
         }else next=seq[seq.indexOf(role)+1];
       }
     }
     prev=rev;
   }
   return {directory:rel,head:head(),version,next,lastRole,designRound,resultRound,blocking:blockers.length,blockers,designPrior,resultPrior,candidateRevision,eligible,decision,
     ...(brief?{brief,source_inventory:sourceInventory(brief),source_deferred:h?h.sourceCoverage.filter(x=>x.disposition==='deferred').map(x=>x.id):[],proceed_scope:'approved validation hypotheses only; no delivery or product-wide acceptance'}:{}),
     ...(r&&version>=2?{experiment_verdicts:r.results.map(x=>({id:x.id,captureStatus:x.captureStatus,executionVerdict:x.executionVerdict,controlVerdicts:x.controlVerdicts,candidateObservation:x.candidateObservation,hypothesisVerdict:x.status}))}:{}),
     ...(h?{hypotheses:h.hypotheses.map(x=>x.id),hypotheses_file:rel+'/hypotheses.json'}:{}),...(d?{experiments:d.experiments.map(x=>x.id),budget:d.budget,design_contract:rel+'/designs/'+(next==='design'?designRound-1:designRound)+'/contract.json',prototype_ids:d.prototypes.map(x=>x.id)}:{}),
     ...(next==='execute'?{authorizedAt:new Date(authorizedAt).toISOString(),authorization:rel+'/rounds/'+resultRound+'/authorization.json'}:{}),
     ...(next==='approve-design'?{design_digest:digest(next,prev)}:{}),...(next==='authorize-run'?{run_digest:digest(next,prev)}:{}),...(next==='decision'?{candidate_digest:digest(next,prev)}:{}),
     ...(syn?{recommendation:syn.recommendation,answers:syn.answers.map(x=>({id:x.id,status:x.status}))}:{}),
     files:files().map(p=>rel+'/'+p),...(roles[next]?{profile:roles[next],input_digest:digest(next,prev)}:{}),
     ...((designReviews.includes(next)||resultReviews.includes(next))?{coverage:coverage()}:{}),
     ...((next.startsWith('prototype-'))?{prototype:d.prototypes.find(x=>x.id.toLowerCase()===next.slice(-1))}:{})};
 }
 return {init,inspect,write,g};
}
export function run(args,cwd=process.cwd()){
 const [cmd,...a]=args,c=context(cwd);
 if(cmd==='init'||cmd==='init-brief'){need(a.length===(cmd==='init'?3:6)&&a.at(-2)==='--baseline','init requires full operator question and --baseline <full SHA>; init-brief adds <slug> <revision> <reviewed digest> before question');const pin=cmd==='init-brief'?{slug:a[0],revision:a[1],reviewedDigest:a[2]}:null;c.init(a.at(-3),a.at(-1),pin);return c.inspect();}
 const s=c.inspect();
 if(cmd==='status')return s;
 if(cmd==='input'){need(a.length===1&&roles[a[0]]&&s.next===a[0],'expected '+s.next+', not '+a[0]);return s;}
 if(cmd==='check'){need(a.length===2&&roles[a[0]]&&s.lastRole===a[0]&&c.g('rev-parse','HEAD^')===sha(a[1]),'role must add exactly one signed commit on prior head');return s;}
 if(cmd==='require-design-ready'){need(s.next==='approve-design','design not ready');return s;}
 if(cmd==='require-run-ready'){need(s.next==='authorize-run','candidate not ready for run authorization');return s;}
 if(cmd==='require-ready'){need(s.next==='decision','results not ready');return s;}
 if(cmd==='require-complete'){need(s.next==='complete','validation not complete');return s;}
 const record=(file,data)=>{c.write(file,data,'docs(validation): record operator '+cmd);return c.inspect();};
 if(cmd==='approve-design'){need(s.next==='approve-design'&&a.length===1&&a[0]===s.design_digest,'design not ready or digest mismatch');return record('design-approval.json',{schema:'ocelle-validation-design-approval/v1',accepted_by:'human:operator',input_digest:a[0]});}
 if(cmd==='authorize-run'){need(s.next==='authorize-run'&&a.length===1&&a[0]===s.run_digest,'candidate not ready or digest mismatch');return record('rounds/'+s.resultRound+'/authorization.json',{schema:'ocelle-validation-run-authorization/v1',accepted_by:'human:operator',input_digest:a[0],candidateRevision:s.candidateRevision,authorizedAt:new Date().toISOString()});}
 if(cmd==='decide'){need(s.next==='decision'&&a.length===2&&a[0]===s.candidate_digest,'decision not ready or digest mismatch');const choice=one(a[1],['proceed','revise','retest','abandon'],'decision');need(choice!=='proceed'||s.eligible,'mandatory hypotheses not supported');return record('decision.json',{schema:'ocelle-validation-decision/v1',accepted_by:'human:operator',input_digest:a[0],choice});}
 need(false,'unknown command');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){try{console.log(JSON.stringify(run(process.argv.slice(2))));}catch(e){console.error(e.message);process.exitCode=1;}}
