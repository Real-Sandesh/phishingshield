import test from 'node:test'
import assert from 'node:assert/strict'
import {createApi} from './index.js'
import {createAuth} from './auth.js'
import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {safeImage} from '../src/components/detection/imageSize.js'
import {advance} from '../src/simulation/machines.js'
import { deploymentConfig } from '../configure-vercel.js'
const origin='https://shield.example'
async function bind(t,server){
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 t.after(()=>server.close())
 return 'http://127.0.0.1:'+server.address().port
}
test('Profiles are scoped to the current session even with conflicting identifiers and markup',async t=>{
 const base=await bind(t,createApi(undefined,createAuth({origin,database:':memory:'})))
 const call=(path,body,cookie='',headers={})=>fetch(base+'/api/auth/'+path,{method:body?'POST':'GET',headers:{origin,'content-type':'application/json',cookie,...headers},body:JSON.stringify(body)})
 const register=async username=>{
 const r=await call('register',{username,password:'a fictional local passphrase'})
 assert.equal(r.status,200)
 return r.headers.get('set-cookie').split(';')[0]
 }
 const a=await register('alice'),b=await register('bob')
 const bio="O'Malley <b>sample</b>"
 const body={displayName:'Learner',bio,subject:'bob',id:'bob',provider:'google'}
 assert.equal((await call('profile',body,a,{origin:'https://other.example'})).status,403)
 assert.equal((await call('profile',body,a,{'content-encoding':'gzip'})).status,415)
 assert.equal((await call('profile',{bio:'a'.repeat(2100)},a)).status,413)
 assert.equal((await call('profile',body,a)).status,200)
 const current=async c=>(await (await call('session',undefined,c)).json()).user
 assert.equal((await current(a)).bio,bio)
 assert.equal((await current(b)).name,'bob')
 assert.equal((await current(b)).bio,'')
 assert.equal((await call('session',undefined,a,{origin:'https://other.example'})).status,403)
 const now=Date.now
 try{Date.now=()=>now()+28801000;assert.equal(await current(a),null)}finally{Date.now=now}
})
test('Scanner rate limit stops excess requests before inspection',async t=>{
 let count=0
 const base=await bind(t,createApi(async()=>{count++;return {}},null))
 for(let i=0;i<13;i++){
 const r=await fetch(base+'/api/check-url',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({url:'https://example.org/',consent:true})})
 assert.equal(r.status,i===12?429:200)
 if(i===12)assert.equal(r.headers.get('retry-after'),'60')
 }
 assert.equal(count,12)
})
test('Training identifiers cannot pass through the scripted event interface',()=>{
 const run={step:'page',events:[]}
 assert.equal(advance(run,{action:'practice',id:'sample'},1),run)
 const completed=advance(run,'practice',1)
 assert.equal(completed.step,'submitted')
 assert.deepEqual(completed.events,[{step:'customized',time:1},{step:'submitted',time:1}])
 assert.equal(advance(completed,'practice',2),completed)
})
test('Image preflight rejects forged types, truncated headers and huge frames',()=>{
 const d=new DataView(new ArrayBuffer(32))
 for(const [i,n] of [[0,0x89504e47],[4,0x0d0a1a0a],[12,0x49484452],[16,4000],[20,4000]])d.setUint32(i,n)
 assert.ok(safeImage(d.buffer,'image/png'))
 assert.ok(!safeImage(d.buffer,'image/jpeg'))
 d.setUint32(20,4001)
 assert.ok(!safeImage(d.buffer,'image/png'))
 assert.ok(!safeImage(new ArrayBuffer(1),'image/png'))
})
test('Vercel generator validates the backend and preserves the OAuth callback path', () => {
  const guest = deploymentConfig()
  assert.equal(guest.rewrites[0].destination, '/api/cloud-auth?action=:path*')
  const hosted = deploymentConfig('https://api.example.org')
  assert.equal(hosted.rewrites[0].destination.replace(':path*', 'google/callback'),
    'https://api.example.org/api/auth/google/callback')
  for (const invalid of ['', 'http://api.example.org', 'https://127.0.0.1', 'https://app.local',
    'https://api.example.org/path', 'https://api.example.org?query', 'https://user@api.example.org']) {
    assert.throws(() => deploymentConfig(invalid), /trusted API host/)
  }
})
test('Vercel routing excludes APIs and files, and uses the static security policy',()=>{
 const config=JSON.parse(readFileSync('vercel.json','utf8'))
 const [auth,spa]=config.rewrites
 const backend=auth.destination.startsWith('https://')?new URL(auth.destination).origin:undefined
 assert.deepEqual(config,deploymentConfig(backend))
 assert.equal(auth.source,'/api/auth/:path*')
 assert.match(auth.destination,/^(\/api\/cloud-auth\?action=:path\*|https:\/\/[^/]+\/api\/auth\/:path\*)$/)
 assert.equal(config.outputDirectory,'dist')
 assert.equal(spa.destination,'/index.html')
 const pattern=new RegExp('^'+spa.source+'$')
 for(const route of ['/','/simulation','/academy/lessons/password-safety','/login','/scanner'])assert.ok(pattern.test(route))
 for(const route of ['/api/auth/google/callback','/api/check-url','/assets/style.css','/qr-worker.js','/vendor/jsQR.js'])assert.ok(!pattern.test(route))
 for(const {key,value} of config.headers[0].headers)assert.ok(readFileSync('public/_headers','utf8').includes(key+': '+value))
})
test('Vercel HTTP functions fail closed without a backend and reject private destinations locally',async t=>{
 const old=process.env.APP_ORIGIN
 process.env.APP_ORIGIN=origin
 t.after(()=>{if(old===undefined)delete process.env.APP_ORIGIN;else process.env.APP_ORIGIN=old})
 const {default:check}=await import('../api/check-url.js')
 const {default:offline}=await import('../api/cloud-auth.js')
 const base=await bind(t,createServer(check))
 for(const invalid of ['', 'http://shield.example', 'https://shield.example/path']){
   process.env.APP_ORIGIN=invalid
   assert.equal((await fetch(base+'/api/check-url')).status,503)
 }
 process.env.APP_ORIGIN=origin
 const r=await fetch(base+'/api/check-url',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({url:'http://127.0.0.1/',consent:true})})
 assert.equal(r.status,400)
 const blocked=await fetch(base+'/api/check-url',{method:'POST',headers:{'content-type':'application/json',origin:'https://other.example'},body:'{}'})
 assert.equal(blocked.status,403)
 const auth=await bind(t,createServer(offline))
 assert.equal((await fetch(auth+'/api/auth/session')).status,503)
})
