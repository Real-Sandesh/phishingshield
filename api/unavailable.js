// Local SQLite and the process-bound session store require one persistent Node host.
export default function unavailable(_req,res){
 res.writeHead(503,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'})
 res.end(JSON.stringify({error:'unavailable'}))
}
