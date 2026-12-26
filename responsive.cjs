const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const routes=['/','/scanner','/detection','/email','/sms','/batch','/qr','/login','/notes','/guide','/simulation','/practice','/academy','/academy/lessons','/academy/quizzes','/academy/scenarios','/history','/dashboard','/settings','/missing']
const widths=[320,375,390,430,540,600,768,900,1024,1151,1280,1440,1920]
;(async()=>{
const { catalog } = await import('./src/academy/progress.js')
for(const [kind,items] of Object.entries(catalog)){
 for(const item of items)routes.push('/academy/'+kind+'/'+item.id)
}
const browser=await chromium.launch({channel:'chrome'})
try{
const issues=[]
const p=await browser.newPage({reducedMotion:'reduce'})
p.on('pageerror',e=>issues.push(e.name))
p.setDefaultTimeout(9000)
if(process.env.AXE)await p.addInitScript({path:require.resolve('axe-core/axe.min.js')})
for(const route of routes){
 await p.goto((process.env.DETECTION_URL||'http://localhost:5174')+route)
 await p.locator('main h1').first().waitFor()
 await p.evaluate(()=>document.fonts.ready)
 for(const width of widths){
  await p.setViewportSize({width,height:width===600?350:850})
  const clipped=await p.evaluate(async()=>{
   await new Promise(requestAnimationFrame)
   const found=[]
   if(document.documentElement.scrollWidth>innerWidth+1)found.push('page')
   for(const el of document.querySelectorAll('header a,main a,button,input:not([type=hidden]),textarea,select,footer a')){
    const r=el.getBoundingClientRect()
    if(r.width<2||r.height<2||getComputedStyle(el).visibility==='hidden')continue
    if(r.left< -2||r.right>innerWidth+2||(el.matches('button,a')&&el.clientWidth>0&&el.scrollWidth>el.clientWidth+3&&getComputedStyle(el).overflowX==='hidden'))found.push(el.className||el.tagName)
   }
   return found
  })
  if(clipped.length)issues.push([route,width,clipped])
 }
 if(process.env.AXE)for(const width of [320,1440]){
 await p.setViewportSize({width,height:width===320?640:900})
 const failures=await p.evaluate(async()=> (await axe.run()).violations.map(v=>[v.id,v.nodes[0].target]))
 if(failures.length)issues.push([route,width,failures])
 }
 console.log(route,JSON.stringify(issues.filter(v=>v[0]===route)).slice(0,350))
}
await p.setViewportSize({width:320,height:480})
await p.locator('.menu').click()
await p.keyboard.press('Escape')
assert.equal(await p.locator('.menu').getAttribute('aria-expanded'),'false')
assert.ok(await p.locator('.menu').evaluate(e=>e===document.activeElement))
await p.locator('.menu').click()
await p.locator('#navigation a[href="/history"]').click()
assert.equal(await p.locator('.menu').getAttribute('aria-expanded'),'false')
assert.equal(issues.length,0)
console.log(routes.length*widths.length,'route/width pairs passed')
}finally{await browser.close()}
})()
