import { findingPolicy } from "./execution-policy.mjs";
// Deterministic design checks. No filesystem, network or model inference.
function insist(ok, message) { if (!ok) throw new Error(message); }

function obj(x, label) { insist(x !== null && typeof x === "object" && !Array.isArray(x), `${label}: object required`); return x; }

function str(x, label) { insist(typeof x === "string" && x.trim().length > 0, `${label}: nonempty string required`); return x; }

function arr(x, label) { insist(Array.isArray(x), `${label}: array required`); return x; }

function uniqueStrings(x, label) {
  arr(x,label);
  for(const s of x) str(s,label);
  insist(new Set(x).size===x.length,`${label}: duplicate value`);
  return x;
}

function exactSet(actual, expected, label) {
  uniqueStrings(actual,label);
  insist(actual.length===expected.length && expected.every(x=>actual.includes(x)),`${label}: expected ${expected.join(", ")}; got ${actual.join(", ")}`);
}

function hex(x,n,label) { insist(typeof x==="string" && x.length===n && /^[0-9a-f]+$/.test(x),`${label}: invalid digest or revision`); return x; }

function integer(x,label) { insist(typeof x==="number"&&Number.isSafeInteger(x)&&x>=0,`${label}: nonnegative integer required`);return x; }

function metaNumber(x,label) {
  insist(typeof x==="string" && /^(0|[1-9]\d*)$/.test(x),`${label}: missing or invalid count`);
  return integer(Number(x),label);
}

function header(text) {
  insist(typeof text==="string","frontmatter: report missing");
  const lines=text.replace(/\r\n/g,"\n").split("\n");
  insist(lines[0]==="---","frontmatter: missing opening delimiter");
  const end=lines.indexOf("---",1);
  insist(end>1,"frontmatter: missing closing delimiter");
  const fields=Object.create(null);
  for(const line of lines.slice(1,end)){
    const m=/^([A-Za-z_][A-Za-z0-9_-]*):[ \t]*(.+?)\s*$/.exec(line);
    insist(m,"frontmatter: invalid field");
    insist(!Object.hasOwn(fields,m[1]),`frontmatter: duplicate ${m[1]}`);
    fields[m[1]]=m[2].replace(/^"(.*)"$/,"$1");
  }
  return {fields,body:lines.slice(end+1).join("\n")};
}

function cells(line) {
  const s=line.trim();insist(s.startsWith("|")&&s.endsWith("|"),"table row: missing delimiter");
  let value="",out=[];
  for(let i=1;i<s.length-1;i++){
    const c=s[i];
    if(c==="\\"&&s[i+1]==="|"){value+="|";i++;}
    else if(c==="|"){out.push(value.trim());value="";}
    else value+=c;
  }
  out.push(value.trim());return out;
}

function tableRows(text, cols) {
  const lines=text.replace(/\r\n/g,"\n").split("\n");
  const hits=[];
  for(let i=0;i<lines.length;i++){
    if(!lines[i].trim().startsWith("|")||!lines[i].trim().endsWith("|"))continue;
    const c=cells(lines[i]);if(c.length===cols.length&&c.every((v,k)=>v.toLowerCase()===cols[k].toLowerCase()))hits.push(i);
  }
  insist(hits.length===1,`table: expected exactly one ${cols.join(" / ")} header`);
  const start=hits[0]; const divider=cells(lines[start+1]??"");
  insist(divider.length===cols.length&&divider.every(x=>/^:?-{3,}:?$/.test(x)),"table: invalid separator");
  const rows=[];
  for(let i=start+2;i<lines.length&&lines[i].trim().startsWith("|");i++){
    const row=cells(lines[i]);insist(row.length===cols.length&&row.every(x=>x.length>0),`table row ${i+1}: wrong column count or empty cell`);rows.push(row);
  }
  uniqueStrings(rows.map(r=>r[0]),"table finding IDs");
  return rows;
}

function currentDigest(fields,snapshot) {
  hex(snapshot.digest,64,"snapshot digest");
  insist(hex(fields.input_digest,64,"input_digest")===snapshot.digest,"stale review: design inputs changed");
}

function analysis(text,snapshot,strict=false) {
  const {fields,body}=header(text);currentDigest(fields,snapshot);
  hex(fields.head,40,"analysis head");
  insist(typeof fields.analyzed_at==="string"&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z$/.test(fields.analyzed_at)&&Number.isFinite(Date.parse(fields.analyzed_at)),"analyzed_at: invalid timestamp");
  const rows=tableRows(body,["ID","Category","Severity","Location(s)","Summary","Recommendation"]);
  const result={present:true,critical:0,high:0,medium:0,low:0,coverage:0,...(strict?{mandatory_low:0}:{})};
  for(const row of rows){
    insist(/^[A-Z][A-Z0-9-]*\d$/.test(row[0]),`analysis finding ID: ${row[0]}`);
    const s=row[2].toLowerCase();
    insist(["critical","high","medium","low"].includes(s),`analysis severity: ${row[2]}`);
    result[s]++;
    if(strict){
      insist(/^(mandatory|optional):\s*\S/.test(row[1]),`${row[0]}: analysis category must identify mandatory or optional and cite the obligation or scope`);
      if(s==="low"){
        if(row[1].startsWith("mandatory:"))result.mandatory_low++;
        else insist(/^defer:\s*\S/i.test(row[5]),`${row[0]}: optional LOW analysis finding needs deferral rationale`);
      }
    }
  }
  for(const key of ["critical","high","medium","low"])insist(metaNumber(fields[key],key)===result[key],`${key}: count disagrees with findings table`);
  insist(typeof fields.coverage==="string"&&/^(?:\d{1,3})(?:\.\d+)?$/.test(fields.coverage)&&Number(fields.coverage)<=100,"coverage: missing or invalid percentage");
  result.coverage=Number(fields.coverage);return result;
}

function specCheck(text,number,snapshot) {
  const {fields,body}=header(text);currentDigest(fields,snapshot);
  insist(metaNumber(fields.check,"check")===number,"spec check: wrong check number");
  const rows=tableRows(body,["ID","Severity","Where","Finding","Fix"]);
  let blocking=0,operator_questions=0;
  for(const row of rows){
    insist(new RegExp(`^SPEC-${number}-\\d+$`).test(row[0]),`spec finding ID: ${row[0]}`);
    insist(["blocking","operator","note"].includes(row[1]),`spec severity: ${row[1]}`);
    if(row[1]==="blocking")blocking++;
    if(row[1]==="operator")operator_questions++;
  }
  const verdict=blocking+operator_questions>0?"issues":"clean";
  insist(fields.verdict===verdict,"spec verdict disagrees with findings");
  return {check:number,verdict,blocking,operator_questions};
}

export function planLenses(round) { return round === 1 ? ["correctness","a11y-security","testability","fresh","architecture"] : ["fresh","architecture","testability"]; }

function planRound(input) {
  const r=integer(input.round,"round");insist(r>0,"round: missing");
  const expected=planLenses(r);
  exactSet(input.expected,expected,"round expected lenses");
  hex(input.input.digest,64,"round input digest");hex(input.current.digest,64,"current digest");
  exactSet(Object.keys(obj(input.lenses,"lenses")),expected,"lens inventory");
  const found=new Map();
  for(const name of expected){
    const lens=obj(input.lenses[name],name);
    if(name==="architecture")insist(lens.reviewer==="architect-andy","architecture lens reviewer missing");
    if(name==="testability")insist(lens.reviewer==="tester-timmy","testability lens reviewer missing");
    insist(lens.schema==="review-findings/v1"&&lens.complete===true,`${name}: incomplete or invalid lens`);
    insist(lens.phase==="plan"&&lens.round===r&&lens.lens===name&&lens.input_digest===input.input.digest,`${name}: stale or mismatched lens`);
    for(const f of arr(lens.findings,`${name} findings`)){
      obj(f,"finding");
      insist(typeof f.id==="string"&&new RegExp(`^PLAN-${name.toUpperCase()}-${r}-\\d+$`).test(f.id),`${name}: invalid finding ID`);
      insist(!found.has(f.id),`duplicate finding ${f.id}`);
      insist(Number.isInteger(f.severity)&&f.severity>=1&&f.severity<=4,`${f.id}: invalid severity`);
      insist(typeof f.mandatory==="boolean",f.id+": mandatory classification required");
      if(f.mandatory)str(f.obligation,f.id+": obligation required");
      str(f.title,"finding title");str(f.claim,"finding claim");uniqueStrings(f.remedies,"finding remedies");insist(f.remedies.length>0,"finding remedies missing");
      const ev=arr(f.evidence,"finding evidence");let artifact=false,code=false;
      for(const item of ev){obj(item,"evidence");if(item.artifact!==undefined){str(item.artifact,"artifact evidence");artifact=true;}if(item.code!==undefined){str(item.code,"code evidence");code=true;}}
      insist(artifact&&code,`${f.id}: artifact and repository evidence required`);
      found.set(f.id,f);
    }
  }
  const rows=tableRows(input.refute,["ID","Verdict","Kind","Decision","Reason"]);
  exactSet(rows.map(r=>r[0]),[...found.keys()],"finding disposition inventory");
  const confirmed=[],forks=[],mandatory=new Set();let undecided=0,fixes=0;
  const confirmedIds=new Set(rows.filter(r=>r[1]==="confirmed").map(r=>r[0]));
  for(const [id,verdict,kind,decision,reason] of rows){
    insist(["confirmed","refuted","duplicate"].includes(verdict),`${id}: invalid verdict`);
    if(verdict!=="confirmed"){
      insist(kind==="-"&&decision==="-","invalid nonconfirmed disposition: "+id);
      if(verdict==="duplicate"){
        const targets=reason.match(/PLAN-[A-Z-]+-\d+-\d+/g)??[];
        const target=targets.find(t=>confirmedIds.has(t));
        insist(target,"duplicate must name a confirmed canonical finding: "+id);
        if(found.get(id).mandatory)mandatory.add(target);
      }
      continue;
    }
    if(found.get(id).mandatory)mandatory.add(id);
    confirmed.push(id);
    insist(["fix","fork"].includes(kind),`${id}: invalid confirmed disposition`);
    if(kind==="fix"){insist(decision==="-",`${id}: invalid fix decision`);fixes++;continue;}
    forks.push(id);
    if(decision==="undecided"||decision==="-")undecided++;
    else {insist(/^[a-z]$/.test(decision)&&reason.includes(`(${decision})`),`${id}: invalid operator option`);}
  }
  let unresolved=confirmed.length, mandatory_unresolved=mandatory.size, fresh=false;
  const k=integer(input.verifyNumber,"verify");
  if(k>0){
    const {fields,body}=header(input.verify);
    hex(fields.input_digest,64,"verify input_digest");
    const vr=tableRows(body,["ID","Status","Reason"]);
    exactSet(vr.map(row=>row[0]),confirmed,"verification inventory");
    for(const row of vr)insist(["resolved","unresolved"].includes(row[1]),`${row[0]}: invalid verification status`);
    fresh=fields.input_digest===input.current.digest;
    if(fresh){unresolved=vr.filter(row=>row[1]==="unresolved").length;mandatory_unresolved=vr.filter(row=>row[1]==="unresolved"&&mandatory.has(row[0])).length;}
  } else {
    insist(input.verify===null,"verification file without number");
    fresh=input.input.digest===input.current.digest;
  }
  let accepted=false;
  if(input.accept!==null){
    const a=obj(input.accept,"operator acceptance");
    insist(a.round===r&&a.accepted_verify===k&&k>0&&typeof a.accepted_by==="string"&&/^human:[A-Za-z0-9._-]{1,64}$/.test(a.accepted_by),"invalid operator acceptance");
    hex(a.input_digest,64,"acceptance digest");
    accepted=fresh&&a.input_digest===input.current.digest&&unresolved>0&&undecided===0&&mandatory_unresolved===0;
  }
  const ready=fresh&&undecided===0&&(unresolved===0||accepted);
  return {round:r,lens_files:expected.length,confirmed:confirmed.length,fixes,forks:forks.length,undecided,verify:k,unresolved,mandatory_unresolved,fresh,accepted,ready};
}

function specIds(text) {
  const ids=[];for(const line of text.split(/\r?\n/)){
    const m=/^\s*(?:[-*]\s+)?(?:\*\*)?((?:FR|SC)-\d+)(?:\*\*)?\s*[:—-]/.exec(line);
    if(m)ids.push(m[1]);
  }
  insist(ids.length>0,"requirements inventory: no FR/SC IDs found");
  return uniqueStrings(ids,"requirements inventory");
}

function taskRows(text) {
  const rows=[];let phase=0;let previousPhase=0;
  for(const line of text.split(/\r?\n/)){
    const p=/^##\s+Phase\s+(\d+)\b/.exec(line);
    if(p){phase=Number(p[1]);insist(Number.isSafeInteger(phase)&&phase>previousPhase,"tasks: phases must be increasing");previousPhase=phase;}
    if(!/^\s*-\s+\[[ xX]\]/.test(line))continue;
    const m=/^\s*-\s+\[[ xX]\]\s+(T\d+[A-Za-z0-9-]*)\b(.*)$/.exec(line);
    insist(m&&phase>0,"task inventory: malformed task or missing phase");
    rows.push({id:m[1],phase,parallel:/^\s+\[P\](?:\s|$)/.test(m[2])});
  }
  insist(rows.length>0,"task inventory: no tasks");
  uniqueStrings(rows.map(r=>r.id),"task inventory");return rows;
}

function factList(x,label) {
  for(const f of uniqueStrings(x,label))insist(/^[A-Za-z0-9][A-Za-z0-9._:-]*$/.test(f),`${label}: invalid fact ID ${f}`);
  return x;
}

function writePaths(x,label){
  for(const p of uniqueStrings(x,label)){
    insist(!/[\x00-\x1f\\:*?[\]{}<>]/.test(p)&&!p.startsWith("/")&&p.split("/").every(part=>part!==""&&part!==".."&&part!==".")&&!p.startsWith(".git/")&&p!==".git",`${label}: invalid write path ${p}`);
  }return x;
}

function executionContract(contract,spec,tasks) {
  obj(contract,"execution contract");insist(["ocelle-execution-contract/v1","ocelle-execution-contract/v2"].includes(contract.schema),"execution contract: unknown schema");
  const strict=contract.schema==="ocelle-execution-contract/v2";
  const reqs=specIds(spec), rows=taskRows(tasks), list=arr(contract.tasks,"contract tasks");
  insist(list.length===rows.length,"task inventory: count mismatch");
  exactSet(list.map(x=>obj(x,"task").id),rows.map(r=>r.id),"task inventory");
  const initial=factList(contract.initialFacts,"initial facts");
  const facts=new Map(initial.map(f=>[f,null])), coverage=new Set(), completed=new Map();
  const checkpoints=arr(contract.checkpoints,"checkpoints");
  const phaseEnds=rows.filter((r,i)=>i===rows.length-1||rows[i+1].phase!==r.phase).map(r=>r.id);
  exactSet(checkpoints.map(c=>obj(c,"checkpoint").after),phaseEnds,"checkpoint inventory");
  for(let i=0;i<rows.length;i++){
    const row=rows[i],t=list[i];
    insist(t.id===row.id,"task inventory: contract must match task document order");
    insist(t.phase===row.phase,`${row.id}: phase mismatch`);
    const deps=uniqueStrings(t.dependsOn,`${row.id} dependencies`);
    const ancestors=new Set();
    for(const dep of deps){
      insist(completed.has(dep),`${row.id}: prerequisite ${dep} must occur earlier`);
      ancestors.add(dep);for(const d of completed.get(dep).ancestors)ancestors.add(d);
    }
    const requires=factList(t.requires,`${row.id} requires`), establishes=factList(t.establishes,`${row.id} establishes`), invalidates=factList(t.invalidates,`${row.id} invalidates`);
    for(const f of requires){
      insist(facts.has(f),`${row.id}: precondition ${f} unavailable`);
      const producer=facts.get(f);insist(producer===null||ancestors.has(producer),`${row.id}: missing explicit prerequisite for ${f} from ${producer}`);
    }
    for(const id of uniqueStrings(t.covers,`${row.id} coverage`)){insist(reqs.includes(id),`${row.id}: unknown requirement ${id}`);coverage.add(id);}
    const writes=writePaths(t.writes,`${row.id} write path`);
    if(strict){
      const moves=arr(t.moves,`${row.id} moves`), endpoints=new Set();
      for(const move of moves){
        obj(move,`${row.id} move`);
        const [from,to]=writePaths([move.from,move.to],`${row.id} move endpoints`);
        insist(writes.includes(from)&&writes.includes(to),`${row.id}: both move endpoints must be literal task writes: ${from} / ${to}`);
        insist(!endpoints.has(from)&&!endpoints.has(to),`${row.id}: repeated move endpoint`);
        endpoints.add(from);endpoints.add(to);
      }
    }
    for(const prior of completed.values()){
      if(!row.parallel||!prior.row.parallel||row.phase!==prior.row.phase||ancestors.has(prior.row.id))continue;
      for(const a of writes)for(const b of prior.writes)insist(a!==b&&!a.startsWith(b+"/")&&!b.startsWith(a+"/"),`${row.id}: parallel write overlap with ${prior.row.id}: ${a} / ${b}`);
      for(const f of invalidates)insist(!prior.requires.includes(f)&&!prior.establishes.includes(f),`${row.id}: parallel fact conflict with ${prior.row.id}: ${f}`);
      for(const f of prior.invalidates)insist(!requires.includes(f)&&!establishes.includes(f),`${row.id}: parallel fact conflict with ${prior.row.id}: ${f}`);
    }
    for(const f of invalidates){insist(facts.has(f),`${row.id}: invalidates unknown fact ${f}`);facts.delete(f);}
    for(const f of establishes)facts.set(f,row.id);
    completed.set(row.id,{row,ancestors,writes,requires,establishes,invalidates});
    if(phaseEnds.includes(row.id)){
      const c=checkpoints.find(c=>c.after===row.id);
      for(const f of factList(c.requires,`${row.id} checkpoint requirements`))insist(facts.has(f),`${row.id}: checkpoint missing fact ${f}`);
      str(c.evidence,"checkpoint evidence");
    }
  }
  exactSet([...coverage],reqs,"requirement coverage");
  if(strict){
    const proofs=arr(contract.requirementProofs,"requirement proofs");
    exactSet(proofs.map(p=>obj(p,"requirement proof").id),reqs,"requirement proof inventory");
    for(const p of proofs){
      const owner=list.find(t=>t.id===p.owner), proof=completed.get(p.verify);
      insist(owner?.covers.includes(p.id),`${p.id}: proof owner must cover requirement`);
      insist(proof&&(p.verify===p.owner||proof.ancestors.has(p.owner)),`${p.id}: verification must explicitly depend on owner`);
      for(const key of ["behavior","positive","negative","scope"])str(p[key],`${p.id} proof ${key}`);
    }
  }
  return {tasks:rows.length,requirements:reqs.length,checkpoints:checkpoints.length};
}

function executionReview(review,snapshot) {
  obj(review,"execution review");
  insist(["ocelle-execution-review/v1","ocelle-execution-review/v2"].includes(review.schema)&&review.complete===true,"execution review: incomplete or unknown schema");
  const strict=review.schema==="ocelle-execution-review/v2";
  currentDigest(review,snapshot);hex(review.head,40,"execution review head");
  const topics=["sequencing","compatibility","integration","architecture","verification","repository-drift"];
  exactSet(arr(review.topics,"review topics").map(t=>obj(t,"topic").id),topics,"review topic inventory");
  const findings=arr(review.findings,"execution findings");
  const ids=uniqueStrings(findings.map(f=>obj(f,"finding").id),"execution finding IDs");
  let blocking=0,operator_required=0;
  const blockers=[];
  for(const f of findings){
    insist(/^EXEC-\d+$/.test(f.id),"invalid execution finding ID");
    insist(["CRITICAL","HIGH","MEDIUM","LOW"].includes(f.severity),`${f.id}: invalid severity`);
    insist(["tasks","operator"].includes(f.route),`${f.id}: invalid route`);
    str(f.claim,"finding claim");str(f.evidence,"finding evidence");str(f.remedy,"finding remedy");
    const policy=strict?findingPolicy(f):{blocking:["CRITICAL","HIGH"].includes(f.severity)||f.route==="operator",operator:f.route==="operator",deferrable:false};
    if(policy.blocking){blocking++;blockers.push({id:f.id,deferrable:policy.deferrable,claim:f.claim});}
    if(policy.operator)operator_required++;
  }
  for(const t of review.topics){
    str(t.evidence,`${t.id} evidence`);
    insist(["checked","not-applicable","unknown"].includes(t.assessment),`${t.id}: invalid assessment`);
    if(t.assessment==="unknown"){
      insist(typeof t.finding==="string"&&ids.includes(t.finding)&&blockers.some(f=>f.id===t.finding&&!f.deferrable),`${t.id}: unknown requires a blocking or operator finding`);
    }
  }
  return {blocking,operator_required,findings:findings.length,blockers,ready:blocking===0&&operator_required===0};
}

export { analysis, specCheck, planRound, executionContract, executionReview, header, tableRows, taskRows, specIds };
