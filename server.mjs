import {createServer} from 'node:http'
import {readFileSync,mkdirSync,readdirSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {randomBytes,randomUUID,scrypt,timingSafeEqual} from 'node:crypto'
import {promisify} from 'node:util'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const dir=process.env.DATA_DIR||'data',origin=process.env.PUBLIC_URL,port=Number(process.env.PORT||3000)
mkdirSync(dir,{recursive:true})
const db=new DatabaseSync(dir+'/old.sqlite')
db.exec(`CREATE TABLE IF NOT EXISTS accounts(id TEXT PRIMARY KEY,name TEXT UNIQUE COLLATE NOCASE,salt TEXT,hash BLOB,role TEXT);
CREATE TABLE IF NOT EXISTS league(id INTEGER PRIMARY KEY,data TEXT,rev INTEGER);
INSERT OR IGNORE INTO league VALUES(1,'{"real":{"teams":[],"games":[],"cups":[],"money":[],"players":[]}}',0);`)
const sql=q=>db.prepare(q),random=()=>randomBytes(32).toString('hex'),derive=promisify(scrypt)
if(!sql("SELECT id FROM accounts WHERE role='owner'").get()){
 const pw=process.env.OWNER_PASSWORD,salt=random()
 if(!pw||pw.length<12||pw.length>128)throw Error('Set OWNER_PASSWORD (12-128 characters) before first start')
 sql('INSERT INTO accounts VALUES(?,?,?,?,?)').run(randomUUID(),'owner',salt,await derive(pw,salt,64),'owner')
}
const assets=new Map(readdirSync('public').map(f=>['/'+f,readFileSync('public/'+f)]))
const sessions=new Map(),tries=new Map()
setInterval(()=>{tries.clear();for(const [k,v] of sessions)if(v.until<Date.now())sessions.delete(k)},600000).unref()
createServer(async(req,res)=>{
 const send=(v={},code=200)=>{res.writeHead(code,{'Content-Type':'application/json'});res.end(JSON.stringify(v))}
 try{
 res.setHeader('Content-Security-Policy',"default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Cache-Control','no-store')
 const path=req.url.split('?')[0].replace(/^\/$/,'/index.html')
 if(req.method==='GET'&&assets.has(path)){
 res.setHeader('Content-Type',({js:'text/javascript',css:'text/css',png:'image/png',svg:'image/svg+xml',html:'text/html; charset=utf-8'})[path.split('.').pop()])
 return res.end(assets.get(path))}
 if(path!='/api'||req.method!=='POST'||req.headers['content-type']!=='application/json'||req.headers.origin!==(origin||'http://localhost:'+port))return send({},403)
 let body='',len=0;req.setEncoding('utf8')
 for await(const part of req){len+=part.length;if(len>5000000)return send({},413);body+=part}
 const q=JSON.parse(body),a=q.action,token=req.headers.cookie?.match(/(?:^|; *)old=([0-9a-f]+)/)?.[1]
 if(a==='signup'||a==='login'){
 const name=String(q.name).trim(),pw=q.password,ip=req.socket.remoteAddress
 if(!/^[\p{L}\p{N}._-]{1,32}$/u.test(name)||typeof pw!=='string'||pw.length<12||pw.length>128)return send({},400)
 tries.set(ip,(tries.get(ip)||0)+1);if(tries.get(ip)>30)return send({},429)
 let u=sql('SELECT * FROM accounts WHERE name=?').get(name)
 const salt=u?.salt||random(),hash=await derive(pw,salt,64)
 if(a==='signup'){
 const id=randomUUID()
 if(!sql('INSERT OR IGNORE INTO accounts VALUES(?,?,?,?,?)').run(id,name,salt,hash,'guest').changes)return send({},409)
 u={id}
 }else if(!u||!timingSafeEqual(hash,u.hash))return send({},401)
 const key=random();sessions.set(key,{id:u.id,until:Date.now()+86400000})
 res.setHeader('Set-Cookie','old='+key+'; Path=/; HttpOnly; SameSite=Strict; Max-Age=86400'+(origin?'; Secure':''))
 return send({ok:true})}
 if(a==='logout'){sessions.delete(token);return send({ok:true})}
 const sess=sessions.get(token)
 if(!sess||sess.until<Date.now())return send({},401)
 const {name,role,id}=sql('SELECT * FROM accounts WHERE id=?').get(sess.id),owner=role==='owner',admin=owner||role==='admin'
 const row=sql('SELECT * FROM league').get()
 if(!a)return send({name,role,rev:row.rev,users:owner?sql("SELECT id,name,role FROM accounts WHERE role NOT IN ('owner','guest')").all():[],...(admin?JSON.parse(row.data):{})})
 if(a==='request'&&role==='guest')sql("UPDATE accounts SET role='pending' WHERE id=?").run(id)
 else if(a==='role'&&owner&&['blocked','admin'].includes(q.role))sql("UPDATE accounts SET role=? WHERE id=? AND role!='owner'").run(q.role,q.id)
 else if(a==='save'&&admin&&['demo','real'].includes(q.mode)){
 if(q.rev!==row.rev)return send({},409)
 if(!['teams','cups','games','players','money'].every(k=>Array.isArray(q.data[k]))||/[<>"]/.test(JSON.stringify(q.data).replace(/(?<!\\)"/g,'')))return send({},400)
 sql('UPDATE league SET data=?,rev=rev+1').run(JSON.stringify({...JSON.parse(row.data),[q.mode]:q.data}))
 }else return send({},403)
 return send({ok:true})
 }catch{send({},400)}
}).listen(port,origin?'0.0.0.0':'127.0.0.1',()=>console.log(origin||'http://localhost:'+port))
