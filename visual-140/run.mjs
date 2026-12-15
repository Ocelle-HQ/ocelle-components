import { createHash } from 'node:crypto'
import { readFileSync as read, writeFileSync as write, mkdirSync, readdirSync, copyFileSync as copy } from 'node:fs'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { captureRun, readPin, pinCheck, removeDockerCopy } from '../gates/lib/visual-host.ts'
import { pinReference, runArgs, runDir } from '../gates/lib/container.ts'
import { baselineName, storyThemes, themes } from '../gates/lib/visual-verdict.ts'
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const fileHash=path=>sha(read(path))
const inventory=dir=>Object.fromEntries(readdirSync(dir,{recursive:true,withFileTypes:true}).filter(e=>e.isFile()).map(e=>join(e.parentPath,e.name).slice(dir.length+1)).sort().map(f=>[f,fileHash(join(dir,f))]))
const cmd=(exe,...args)=>execFileSync(exe,args,{encoding:'utf8',maxBuffer:24e6}).trim()
const git=(...args)=>cmd('git',...args)
const [merge,base,head] = [process.env.MERGE,process.env.BASE,process.env.HEAD_SHA]
if (![merge,base,head].every(ref=>/^[0-9a-f]{40}$/.test(ref))||git('rev-parse','HEAD')!==merge||git('show','-s','--format=%P','HEAD')!==base+' '+head||git('status','--porcelain','--untracked-files=no'))throw Error('wrong checkout')
const root=process.cwd()
const pin=(await readPin(root)).value
const dist=inventory('storybook/dist')
const request={stories:[
 ...['arranging','narrow-focus','combined-state'].map(s=>'elements-ocelle-workflow-canvas--'+s),
 ...['authoring','run-inspection','software-delivery'].map(s=>'workflow-studio-'+s+'--journey'),
 ...['branching','empty','named-connections','read-only','reduced-motion','rejected-connection'].map(s=>'elements-ocelle-workflow-canvas--'+s)
],themes}
const historical=JSON.parse(read('visual-140/history.json'))
const identity={merge,head,base,tree:git('rev-parse','HEAD^{tree}'),runner:[process.platform,process.arch,process.version],pnpm:cmd('pnpm','--version'),job:process.env.GITHUB_RUN_ID,support:process.env.GITHUB_SHA,pin,pinFile:fileHash('storybook/visual/container.json'),lock:fileHash('pnpm-lock.yaml'),dist,build:sha(JSON.stringify(dist)),scripts:inventory('visual-140'),stock:fileHash('gates/visual/capture.ts')}
console.log('candidate',JSON.stringify(identity))
const hashes={}
for(const [run,engine] of [[1,'docker'],[2,'podman']]){
  const dir='evidence/'+engine
  mkdirSync(dir,{recursive:true})
  const save=(name,data)=>write(join(dir,name),JSON.stringify(data,null,2)+'\n')
  const failure=await pinCheck([engine],pin,process.env)
  if(failure)throw Error(failure)
  const version=cmd(engine,'--version')
  const inspect=JSON.parse(cmd(engine,'image','inspect',pinReference(pin)))
  save('inspect.json',inspect)
  save('identity.json',{...identity,run,engine,version})
  const output=await captureRun(root,run,engine,pin,[request],process.env)
  if(output.cause)throw Error(output.cause)
  const out=runDir(root,run)
  for(const file of ['request.json','result.json'])copy(join(out,file),join(dir,file))
  const evidence={}
  for(const at of storyThemes(request)){
    const name=baselineName(at.story,at.theme)
    const result=output.value.find(c=>c.entry.file===name)
    if(result?.entry.status!=='captured'||!result.bytes)throw Error('missing stock '+name)
    copy(join(out,name),join(dir,name))
    const path='storybook/baselines/'+name
    const digest=sha(result.bytes)
    evidence[name]={baseline:fileHash(path),blob:git('rev-parse','HEAD:'+path),stock:digest,historical:historical[name],replicatesPrevious:digest===historical[name]}
  }
  hashes[engine]=Object.fromEntries(Object.entries(evidence).map(([name,value])=>[name,value.stock]))
  save('stock.json',evidence)
  const args=runArgs({engine,repo:root,root,run,uid:process.getuid(),gid:process.getgid(),pin})
  if(args.at(-2)!==join(root,'gates/visual/capture.ts'))throw Error('unexpected engine command')
  args[args.length-2]=join(root,'visual-140/observe.mjs')
  save('diagnostic-command.json',[engine,...args])
  try {
    execFileSync(engine,args,{stdio:'inherit'})
  }finally{
    const observed=join(out,'observations')
    const payload=join(dir,'observations')
    mkdirSync(payload,{recursive:true})
    for(const entry of readdirSync(observed))copy(join(observed,entry),join(payload,entry))
    save('manifest.json',inventory(dir))
  }
  const findings=JSON.parse(read(join(dir,'observations/results.json')))
  if(findings.length!==24)throw Error('incomplete run')
  for(const row of findings){
    if(row.stock!==evidence[row.name].stock||row.baseline!==evidence[row.name].baseline||row.deltas.current.pixels!==0)throw Error('unmatched '+row.name)
    console.log(engine,row.name,JSON.stringify(row.deltas),JSON.stringify(Object.entries(row.arms).map(([arm,data])=>[arm,data.unreached,data.focused.length])))
  }
  if(sha(JSON.stringify(inventory('storybook/dist')))!==identity.build||git('status','--porcelain','--untracked-files=no'))throw Error('candidate changed')
  if(run===1){
    const note=await removeDockerCopy(pin,process.env)
    if(note)console.log(note)
  }
}
if(JSON.stringify(hashes.docker)!==JSON.stringify(hashes.podman))throw Error('engine differences')
