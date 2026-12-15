import { chromium } from 'playwright'
import { existsSync, readFileSync as read, writeFileSync as write, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import { captureStatus, contextOptions, refusal, screenshotOptions } from '../gates/lib/capture-plan.ts'
import { parsePin } from '../gates/lib/container.ts'
import { decode, normalise } from '../gates/lib/png.ts'
import { conditionsAfterRender, openStory, scrollBack, waitForRender, settle } from '../gates/lib/story-page.ts'
import { serve } from '../gates/lib/storybook-serve.ts'
import { baselineName, storyThemes } from '../gates/lib/visual-verdict.ts'
const sha = data => createHash('sha256').update(data).digest('hex')
const req = JSON.parse(read(process.argv[2]))
const {dist,out} = req
const pin=parsePin(read('storybook/visual/container.json','utf8'))
const executable = '/ms-playwright/'+pin.browser+'/chrome-headless-shell-linux64/chrome-headless-shell'
const rejected = refusal({platform:process.platform,arch:process.arch,version:process.version,env:process.env,exists:existsSync,executable},pin)
if(rejected) throw Error(rejected)
const browser = await chromium.launch({executablePath:executable})
const server = await serve(dist)
const folder = join(out,'observations')
mkdirSync(folder,{recursive:true})
const save = (path,data) => {
  const bytes = Buffer.isBuffer(data) ? data : Buffer.from(JSON.stringify(data)+'\n')
  write(join(folder,path),bytes)
  return {path,sha256:sha(bytes)}
}
const setup = (hosts,arm) => hosts.map((host,i)=>{
  const root=host.shadowRoot
  const css = {reset:'.relationships {margin-block:0}',navigator:'.navigator {padding-block:var(--ocelle-space-2)}','zoom-dock':'.zoom-dock {padding-block-end:var(--ocelle-space-1)}',relationships:'.relationships {padding-block:var(--ocelle-space-1)}',larger:':host {--ocelle-focus-width:5px;--ocelle-focus-offset:3px}'}
  const keys=arm==='all'?['navigator','zoom-dock','relationships']:arm==='camera-control'?['navigator','zoom-dock','relationships','reset']:arm==='current'||arm==='before-follow'?[]:[arm]
  if(keys.length){
    const sheet=new CSSStyleSheet()
    sheet.replaceSync(keys.map(key=>css[key]).join('\n'))
    root.adoptedStyleSheets=[...root.adoptedStyleSheets,sheet]
  }
  return {host:i,id:host.id,keys,counts:Object.fromEntries(['navigator','zoom-dock','relationships'].map(k=>[k,root.querySelectorAll('.'+k).length]))}
})
function sample(hosts) {
  const describe=node=>node.localName+'#'+node.id+'.'+Array.from(node.classList).join('.')
  const box=node=>{
    const css=getComputedStyle(node),{left,top,right,bottom,width,height}=node.getBoundingClientRect()
    return {name:describe(node),left,top,right,bottom,width,height,padding:[css.paddingBlockStart,css.paddingBlockEnd],
      clip:css.clipPath,filter:css.filter,transform:css.transform,overflow:[css.overflowX,css.overflowY],contain:css.contain,
      client:[node.clientLeft,node.clientTop,node.clientWidth,node.clientHeight],scroll:[node.scrollLeft,node.scrollTop]}
  }
  const chain=node=>{
    let rows=[]
    for(let n=node;n;n=n.assignedSlot??n.parentElement??n.getRootNode().host)rows.push(box(n))
    return rows
  }
  const controls='.navigator > label select, .navigator > button, .navigator summary, .zoom-dock button, .relationship > button'
  return hosts.map((h,index)=>{
    const root=h.shadowRoot
    const style=getComputedStyle(h)
    const buttons=[...root.querySelectorAll(controls)].map((c,i)=>{
      const css=getComputedStyle(c), rect=box(c), scale=[rect.width/c.offsetWidth,rect.height/c.offsetHeight]
      const focused=c===root.activeElement
      const u=parseFloat(css.getPropertyValue('--ocelle-focus-width')),v=parseFloat(css.getPropertyValue('--ocelle-focus-offset'))
      const s=(u+v)*scale[0],t=(u+v)*scale[1]
      const ring=[rect.left-s,rect.top-t,rect.right+s,rect.bottom+t]
      const ctx=document.createElement('canvas').getContext('2d')
      ctx.fillStyle=css.outlineColor
      ctx.fillRect(0,0,1,1)
      return {id:index+'-'+i,label:c.getAttribute('aria-label')??(c.localName==='select'?'Step':c.textContent.trim()),value:c.value,
        rect,scale,focusTokens:[u,v],ring,withinViewport:ring[0]>=0&&ring[1]>=0&&ring[2]<=innerWidth&&ring[3]<=innerHeight,
        visible:c.checkVisibility({visibilityProperty:true,opacityProperty:true}),disabled:c.matches(':disabled'),focused,
        focusVisible:c.matches(':focus-visible'),outline:[css.outlineStyle,css.outlineWidth,css.outlineOffset,css.outlineColor],
        rgba:[...ctx.getImageData(0,0,1,1).data],ancestors:chain(c).slice(1)}
    })
    return {index,host:box(h),viewport:h.viewport,selected:h.selectedNodeId,mode:h.mode,scroll:[window.scrollX,window.scrollY],
      dpr:devicePixelRatio,view:[innerWidth,innerHeight],tokens:['space-1','space-2','focus-width','focus-offset','border-width'].map(k=>style.getPropertyValue('--ocelle-'+k)),
      regions:[...root.querySelectorAll('.canvas, .navigator, .map, .canvas-footer, .relationships, .zoom-dock')].map(box),buttons}
  })
}
function measure(image,control,scroll){
  const [style,w,off]=control.outline
  const width=parseFloat(w),offset=parseFloat(off)
  const {left,top,right,bottom}=control.rect
  const x=(left+right)/2,y=(top+bottom)/2
  const [dx,dy]=scroll
  const read=(x,y)=>{
    x=Math.floor(x+dx);y=Math.floor(y+dy)
    if(x<0||y<0||x>=image.width||y>=image.height)return null
    const i=4*(y*image.width+x)
    return [...image.data.slice(i,i+4)]
  }
  const sides=[[x,top,0,-1],[right,y,1,0],[x,bottom,0,1],[left,y,-1,0]]
  return sides.map(([x,y,a,b])=>{
    const scale=control.scale[a?0:1]
    const line=Array.from({length:Math.ceil((offset+width)*scale)+4},(_,i)=>read(x+a*(i+.5),y+b*(i+.5)))
    const alpha=control.rgba[3]/255
    const stroke=line.map((value,i)=>value!==null&&style==='solid'&&alpha>0&&[line.at(-1),line[0]].some(bg=>bg&&control.rgba.slice(0,3).every((color,k)=>Math.abs(color*alpha+bg[k]*(1-alpha)-value[k])<=2))?i:-1).filter(i=>i>=0)
    return {line,stroke,width:width*scale}
  })
}
function compare(a,b){
  const A=decode(a),B=decode(b)
  if(A.width!==B.width||A.height!==B.height)throw Error('dimensions differ')
  const {width:w,height:h}=A
  let left=w,top=h,right=-1,bottom=-1,n=0
  const channels=[0,0,0,0]
  for(let i=0;i<A.data.length;i+=4){
    if(A.data.readUInt32LE(i)===B.data.readUInt32LE(i))continue
    for(let j=0;j<4;j++) if(A.data[i+j]!==B.data[i+j])channels[j]++
    n++;const x=i/4%w,y=Math.floor(i/4/w)
    left=Math.min(x,left);right=Math.max(x,right);top=Math.min(y,top);bottom=Math.max(y,bottom)
  }
  return {width:w,height:h,pixels:n,channels,bounds:n?[left,top,right,bottom]:null}
}
async function armCapture(at,arm){
 const context=await browser.newContext(contextOptions(at.theme))
 try{
  const beforeFollow=arm==='before-follow'||arm==='camera-control'
  if(beforeFollow)await context.addInitScript((cameraControl)=>{
    // ReducedMotion clicks Follow before storyRendered. The first early arm tests the prior
    // padding before that click. The second keeps the larger *internal* scrollport so the
    // focus proof still works but restores the prior external height with negative margins.
    // Once the story has played, restore the historical padding and clear those margins.
    // The host chooses its own camera in both cases. Neither arm supplies baseline bytes.
    const watch=new MutationObserver(()=>{
      const host=document.querySelector('ocelle-workflow-canvas')
      const root=host?.shadowRoot
      if(!root)return
      watch.disconnect()
      const sheet=new CSSStyleSheet()
      const relationships=cameraControl?'.relationships {margin-block:calc(-2 * var(--ocelle-border-width))}':'.relationships {padding-block:var(--ocelle-space-1)}'
      sheet.replaceSync('.navigator {padding-block:var(--ocelle-space-2)} .zoom-dock {padding-block-end:var(--ocelle-space-1)} '+relationships)
      root.adoptedStyleSheets=[...root.adoptedStyleSheets,sheet]
      const record={initial:host.viewport,rules:Array.from(sheet.cssRules,r=>r.cssText),clicks:[],requests:[]}
      globalThis.focusLayoutObservation=record
      root.addEventListener('click',event=>{
        const target=event.composedPath()[0]
        const map=root.querySelector('svg.map').getBoundingClientRect()
        const control=target.getBoundingClientRect(),scrollport=root.querySelector('.relationships').getBoundingClientRect()
        const style=getComputedStyle(target)
        const outset=parseFloat(style.getPropertyValue('--ocelle-focus-offset'))+parseFloat(style.getPropertyValue('--ocelle-focus-width'))
        record.clicks.push({label:target.ariaLabel,viewport:host.viewport,map:map.toJSON(),control:control.toJSON(),scrollport:scrollport.toJSON(),outset})
      },true)
      host.addEventListener('ocelle-workflow-canvas-viewport-request',event=>record.requests.push(event.detail))
    })
    watch.observe(document,{subtree:true,childList:true})
  },arm==='camera-control')
  const {page,requests}=await openStory(context,server.origin,dist,at.story,at.theme)
  const ready=await waitForRender(page)
  if(!ready.ready)throw Error(JSON.stringify(ready))
  const status=captureStatus(await conditionsAfterRender(page,context,at.theme,requests))
  if(status.status!=='captured')throw Error(JSON.stringify(status))
  const hosts=page.locator('ocelle-workflow-canvas')
  const applied=await hosts.evaluateAll(setup,arm)
  if(!applied.length)throw Error('Missing canvas: '+at.story)
  if(arm!=='current')await settle(page)
  await scrollBack(page)
  const prefix=at.story+'.'+at.theme+'.'+arm
  const bytes=normalise(await page.screenshot(screenshotOptions()))
  const pre=save(prefix+'.png',bytes)
  const layout=await hosts.evaluateAll(sample)
  const follow=beforeFollow?await page.evaluate(()=>globalThis.focusLayoutObservation):undefined
  if(beforeFollow&&!follow?.clicks[0]?.label?.startsWith('Follow Revise '))throw Error('Missing Follow evidence')
  const original=save(prefix+'.json',{at,arm,applied,layout,requests,follow,url:page.url()})
  const needed=new Set(layout.flatMap(host=>host.buttons.filter(c=>c.visible&&!c.disabled).map(c=>c.id)))
  const focused=[],trace=[]
  for(let i=0;i<160&&needed.size;i++){
    await page.keyboard.press('Tab')
    await settle(page)
    const state=await hosts.evaluateAll(sample)
    const c=state.flatMap(h=>h.buttons).find(c=>c.focused)
    if(!c){trace.push(await page.evaluate(()=>{let n=document.activeElement;while(n?.shadowRoot?.activeElement)n=n.shadowRoot.activeElement;return n?.localName+'#'+n?.id}));continue}
    trace.push(c.id)
    if(!needed.delete(c.id))continue
    const viewport=await page.screenshot()
    const frame=save(prefix+'.viewport-'+c.id+'.png',viewport)
    const nativePaint=measure(decode(viewport),c,[0,0])
    const png=await page.screenshot(screenshotOptions())
    const file=save(prefix+'.focus-'+c.id+'.png',png)
    const evidence=save(prefix+'.focus-'+c.id+'.json',state)
    const paint=measure(decode(png),c,state[0].scroll)
    focused.push({id:c.id,label:c.label,file,evidence,frame,nativePaint,focusVisible:c.focusVisible,withinViewport:c.withinViewport,outline:c.outline,paint})
  }
  return {bytes,data:{arm,pre,original,trace,focused,unreached:[...needed]}}
 }finally{await context.close()}
}
try{
 const runtime={origin:server.origin,version:browser.version(),executable,executableHash:sha(read(executable)),node:process.version,arch:process.arch,pin}
 save('runtime.json',runtime)
 const results=[]
 for(const at of storyThemes(req)){
   const name=baselineName(at.story,at.theme)
   const baseline=read(join('storybook/baselines',name))
   const stock=read(join(out,name))
   const arms={},deltas={baselineToStock:compare(baseline,stock)}
   const treatments=['current','navigator','zoom-dock','relationships','all','larger']
   if(at.story.endsWith('--reduced-motion'))treatments.push('before-follow','camera-control')
   for(const arm of treatments){
     const {bytes,data}=await armCapture(at,arm)
     if(arm==='current'&&!bytes.equals(stock))throw Error('Stock mismatch: '+name)
     arms[arm]=data
     deltas[arm]=compare(stock,bytes)
     if(arm==='all')deltas.residual=compare(baseline,bytes)
     if(arm==='before-follow')deltas.beforeFollowResidual=compare(baseline,bytes)
     if(arm==='camera-control')deltas.cameraControlResidual=compare(baseline,bytes)
   }
   const result={name,baseline:sha(baseline),stock:sha(stock),arms,deltas}
   results.push(result)
   save(name+'.report.json',result)
   console.log(name,JSON.stringify(Object.fromEntries(Object.entries(deltas).map(([k,v])=>[k,v.pixels]))))
 }
 save('results.json',results)
}finally{await browser.close();await server.close()}
