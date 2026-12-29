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
export function validateReview(r,role,input,qs,claims,prior) {
  bound(r,'ocelle-research-review/v1',role,input);
  need(r.reviewer===reviewer[role] && r.complete===true,'incomplete or wrong reviewer');
  exact(arr(r.coverage,'review coverage').map(x=>x.id),[...qs,...claims],'review inventory');
  for(const x of r.coverage) str(x.checked,'review evidence');
  unique(arr(r.findings,'findings').map(f=>{
    const n=id(f.id,new RegExp('^'+role.toUpperCase()+'-[0-9]{3}$'),'finding');
    one(f.severity,['blocking','note'],'finding severity');
    need([...qs,...claims,'methodology','report'].includes(f.target),'finding target');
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
    need(m.schema==='ocelle-research-mission/v1'&&m.slug===match[1]&&m.branch===branch,'mission identity mismatch');
    sha(m.base);str(m.question,'operator question');
    git('merge-base','--is-ancestor',m.base,head());
    // No code, other mission, feature pointer, history merge or symlink changes.
    const changed=git('log','--format=','--name-only','--no-renames',m.base+'..HEAD').split('\n').filter(Boolean);
    need(changed.every(p=>p.startsWith(rel+'/')),'out-of-mission change since baseline');
    need(!git('rev-list','--merges',m.base+'..HEAD'),'merge in research mission');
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
    within();
    const result={directory:rel,head:head(),next:'scope',round:0,ready:false,blocking:0};
    const roundDirs=stage('rounds')?readdirSync(path('rounds')):[];
    const allowed=new Set(['mission.json']);
    const finish=()=>{const files=git('ls-files','--',rel).split('\n').filter(Boolean).map(p=>p.slice(rel.length+1));need(files.every(p=>allowed.has(p)),'unexpected or out-of-order mission file');return result;};
    if(!stage('brief.json')) return finish();
    allowed.add('brief.json');
    const qs=validateBrief(json('brief.json'),hash(['mission.json']));result.questions=qs;
    result.next='methodology';
    if(!stage('methodology.json'))return finish();
    allowed.add('methodology.json');
    const method=json('methodology.json');validateMethod(method,hash(['mission.json','brief.json']),qs);
    const methodDigest=hash(['mission.json','brief.json','methodology.json']);result.method_digest=methodDigest;result.next='approve-methodology';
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
      const baseFiles=['mission.json','brief.json','methodology.json','methodology-approval.json',f('round.json')];
      const gatherDigest=hash(baseFiles);let streams=[],experiments,evidence,claims=[],reviews={};
      const probeFiles=[...baseFiles,f('stream-a.json'),f('stream-b.json')];
      const evidenceFiles=[...probeFiles,f('experiments.json')];
      const candidateFiles=[...evidenceFiles,f('evidence.json'),f('report.md')];
      for(const role of stages){
        result.next=role;
        const files=roundFile(role);
        if(!files.every(has)) return finish();
        files.forEach(p=>allowed.add(f(p)));
        if(role.startsWith('gather')){
          const s=rjson(files[0]);validateStream(s,role,gatherDigest,qs);streams.push(s);
        } else if(role==='probe'){
          experiments=rjson(files[0]);validateExperiments(experiments,hash(probeFiles),method);
        } else if(role==='synthesize'){
          evidence=rjson(files[0]);claims=validateEvidence(evidence,hash(evidenceFiles),qs,streams,experiments,method);str(read(f('report.md')),'report');
        } else {
          const inputs=role==='verify'?[...candidateFiles,...roles.slice(0,3).map(x=>f(roundFile(x)[0]))]:candidateFiles;
          const receipt=rjson(files[0]);validateReview(receipt,role,hash(inputs),qs,claims,prior);reviews[role]=receipt;
        }
      }
      const blockers=roles.flatMap(role=>reviews[role].findings.filter(x=>x.severity==='blocking').map(x=>n+'/'+x.id));
      const open=reviews.verify.previous.filter(x=>x.status==='unresolved').map(x=>x.id);
      prior=[...open,...blockers];
      result.blocking=prior.length;result.blockers=prior;result.ready=prior.length===0;
      result.candidate_digest=hash([...candidateFiles,...roles.map(x=>f(roundFile(x)[0]))]);
      result.recommendation=evidence.recommendation;result.unknown=evidence.answers.filter(a=>a.status==='unknown').map(a=>a.question);
      result.next=result.ready?'decision':'begin-round';
    }
    if(stage('decision.json')){
      need(result.ready,'decision on unready research');
      allowed.add('decision.json');const d=json('decision.json');
      need(d.schema==='ocelle-research-decision/v1'&&d.accepted_by==='human:operator'&&d.input_digest===result.candidate_digest,'stale decision');
      one(d.choice,['adopt','pilot','defer','decline'],'operator decision');
      need(d.choice!=='adopt'||result.unknown.length===0,'adoption with unknown questions');
      result.decision=d.choice;result.next=['adopt','pilot'].includes(d.choice)?'handoff':'complete';
      if(stage('handoff.md')){
        need(result.next==='handoff','handoff without adopt/pilot');allowed.add('handoff.md');str(read('handoff.md'),'handoff');result.next='complete';
      }
    }
    return finish();
  };
  const input=(role,s)=>{
    need(s.next===role,'expected '+s.next+', not '+role);
    const f=p=>'rounds/'+s.round+'/'+p, base=['mission.json','brief.json','methodology.json','methodology-approval.json',f('round.json')];
    const probe=[...base,f('stream-a.json'),f('stream-b.json')];
    const synthesis=[...probe,f('experiments.json')];
    const candidate=[...synthesis,f('evidence.json'),f('report.md')];
    let files,inputs;
    if(role==='scope'){files=['brief.json'];inputs=['mission.json'];}
    else if(role==='methodology'){files=['methodology.json'];inputs=['mission.json','brief.json'];}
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
    c.writeCommit('mission.json',{schema:'ocelle-research-mission/v1',branch:c.branch,slug:c.slug,base:c.head(),question:a[0]},'docs(research): initialize mission');
    return c.inspect();
  }
  if(cmd==='check'){
    need(a.length===2,'check <role> <prior-head>');const [role,old]=a;sha(old);
    need(c.git('rev-parse','HEAD^')===old,'role must write exactly one commit on prior head');
    need(c.git('log','-1','--format=%B').includes('Signed-off-by:'),'role commit missing signoff');
    const s=c.inspect(),f=p=>c.rel+'/rounds/'+s.round+'/'+p;
    const files=role==='scope'?[c.rel+'/brief.json']:role==='methodology'?[c.rel+'/methodology.json']:role==='handoff'?[c.rel+'/handoff.md']:roundFile(role)?.map(f);
    need(files,'unknown role');const diff=c.git('diff','--name-status','--no-renames',old,'HEAD').split('\n').filter(Boolean);
    need(diff.every(x=>x.startsWith('A\t')),'role may only add its new files');exact(diff.map(x=>x.slice(2)),files,'role scope');
    return s;
  }
  const s=c.inspect();
  if(cmd==='status')return s;
  if(cmd==='input'){need(a.length===1,'input <role>');return c.input(a[0],s);}
  if(cmd==='approve-methodology'){
    need(s.next==='approve-methodology'&&a.length===1&&a[0]===s.method_digest,'methodology approval must match reviewed digest');
    c.writeCommit('methodology-approval.json',{schema:'ocelle-research-method-approval/v1',accepted_by:'human:operator',input_digest:a[0]},'docs(research): record operator methodology approval');
  } else if(cmd==='begin-round'){
    need(s.next==='begin-round'&&a.length===0,'cannot start next round');
    c.writeCommit('rounds/'+(s.round+1)+'/round.json',{schema:'ocelle-research-round/v1',round:s.round+1,method_digest:s.method_digest,previous:s.blockers??[]},'docs(research): open review round '+(s.round+1));
  } else if(cmd==='require-ready'){
    need(s.next==='decision'&&s.ready,'research not ready; resolve blockers or stop');return s;
  } else if(cmd==='decide'){
    need(s.next==='decision'&&s.ready&&a.length===2&&a[0]===s.candidate_digest,'decision must match ready reviewed digest');
    const choice=one(a[1],['adopt','pilot','defer','decline'],'decision');
    need(choice!=='adopt'||s.unknown.length===0,'unknown answers cannot be adopted');
    c.writeCommit('decision.json',{schema:'ocelle-research-decision/v1',accepted_by:'human:operator',input_digest:a[0],choice},'docs(research): record operator '+choice);
  } else if(cmd==='require-complete'){
    need(s.next==='complete','research handoff not complete');return s;
  } else fail('unknown command');
  return c.inspect();
}
if(process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  try{console.log(JSON.stringify(run(process.argv.slice(2))));}catch(e){console.error(e.message);process.exitCode=1;}
}
