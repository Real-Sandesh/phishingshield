import {execFileSync} from 'node:child_process'
import {readFileSync,existsSync} from 'node:fs'
import {parseEnv} from 'node:util'
const env=existsSync('.env')?parseEnv(readFileSync('.env','utf8')):{}
const privateValues=Object.entries(env).filter(([key,value])=>/KEY|TOKEN|SECRET|PASSWORD|CLIENT_ID/.test(key)&&value.length>=8).map(([,v])=>Buffer.from(v))
const git=(...args)=>execFileSync('git',args,{maxBuffer:128*1024*1024,stdio:['ignore','pipe','pipe']})
const files=git('ls-files','--cached','--others','--exclude-standard','-z').toString().split('\0').filter(Boolean)
const patterns=/-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----|GOCSPX-[\w-]{20,}|AIza[\w-]{35}|gh[pousr]_[A-Za-z0-9]{35,}|github_pat_[\w]{30,}|AKIA[A-Z0-9]{16}|(?:mongodb(?:\+srv)?|postgres(?:ql)?|mysql):\/\/[^/\s]+:[^/\s]+@|(?:SECRET|API_KEY|PASSWORD|TOKEN)[ \t]*=[ \t]*["']?(?!process\.env\.)[A-Za-z0-9_./+-]{20,}/i
const supabaseKeys = /\b(?:sb_(?:secret|publishable)_|sbp_)[\w-]{20,}|\beyJ[\w-]{12,}\.eyJ[\w-]{20,}\.[\w-]{20,}/
let hits=0
function check(name,body,where){
 if(!body.includes(0) && supabaseKeys.test(body.toString())){
   console.error('Review possible key in '+where+' file '+name)
   hits++
   return
 }
 if(/(^|\/)(\.env(?!\.example$)(?:\..*)?|[^/]+\.(?:key|pem|sqlite.*|db|p12|pfx|jks|keystore|bak|dump)|client_secret.*\.json|[^/]*credentials[^/]*\.json)$/i.test(name)||privateValues.some(v=>body.includes(v))||(!body.includes(0)&&patterns.test(body.toString()))){
 console.error('Review '+where+' file '+name)
 hits++
 }
}
for(const name of files)if(existsSync(name))check(name,readFileSync(name),'working')
const objects=new Map()
for(const line of git('rev-list','--objects','--all').toString().trim().split('\n')){
 const [id,...parts]=line.split(' ')
 if(parts.length)objects.set(id,parts.join(' '))
}
for(const entry of git('ls-files','--stage','-z').toString().split('\0').filter(Boolean)){
 const [meta,name]=entry.split('\t')
 if(/(^|\/)\.env(?:\.|$)/i.test(name) && existsSync(name)){
   console.error('Review tracked environment file '+name)
   hits++
 }
 objects.set(meta.split(' ')[1],name)
}
const data=execFileSync('git',['cat-file','--batch'],{input:[...objects.keys()].join('\n')+'\n',maxBuffer:256*1024*1024})
let offset=0,count=0
while(offset<data.length){
 const end=data.indexOf(10,offset)
 const [id,kind,size]=data.toString('ascii',offset,end).split(' ')
 if(!Number.isSafeInteger(+size))throw Error('Cannot inspect Git object')
 offset=end+1
 if(kind==='blob'){check(objects.get(id),data.subarray(offset,offset+Number(size)),'Git');count++}
 offset+=Number(size)+1
}
console.log(files.length,'paths considered,',count,'Git blobs checked,',hits,'possible exposures')
if(hits)process.exitCode=1
