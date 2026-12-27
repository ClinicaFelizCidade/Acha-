import {request as http} from 'node:http'
// Testa a política HTTPS do aplicativo em loopback, sem ler o acervo.
import {spawn} from 'node:child_process'
import {randomBytes} from 'node:crypto'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const dir=mkdtempSync(join(tmpdir(),'achai-check-'))
const secret=()=>randomBytes(32).toString('hex')
const password=secret(), code=secret(), origin='https://achai.example.org'
let server
async function start(setup){
 server=spawn(process.execPath,['server.mjs'],{env:{PATH:process.env.PATH,PORT:'32978',PUBLIC_ORIGIN:origin,ACHAI_DATA:dir,SETUP_CODE:setup}})
 await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('Inicialização interrompida')})])
}
async function stop(){if(server?.exitCode===null&&!server.killed){server.kill();await once(server,'exit')}}
async function request(route,status,body,cookie='',source=origin){
 const r=await new Promise((resolve,reject)=>{
 const req=http('http://127.0.0.1:32978/api/'+route,{method:body?'POST':'GET',headers:{Host:'achai.example.org',Origin:source,'X-Achai':'1','Content-Type':'application/json',cookie}},res=>{
 let raw=''
 res.on('data',part=>{raw+=part})
 res.on('end',()=>resolve({status:res.statusCode,headers:{get:key=>res.headers[key]?.[0]},json:()=>JSON.parse(raw)}))
 })
 req.on('error',reject);req.end(body?JSON.stringify(body):undefined)
 })
 assert.equal(r.status,status,route+' '+r.status)
 return r
}
try{
 await start('')
 await request('login',403,{password})
 await stop()
 await start(code)
 await request('login',403,{password,code:secret()})
 await request('list',401)
 await request('login',403,{password,code},'','https://externo.example.org')
 const r=await request('login',200,{password,code})
 const cookie=r.headers.get('set-cookie')
 for(const flag of ['Secure','HttpOnly','SameSite=Strict'])assert.ok(cookie.includes(flag))
 await request('login',401,{name:'Visitante',password})
 await request('invite',401,{name:'Adriano'})
 const invite=await (await request('invite',200,{name:'Adriano',role:'Coordenação · Jurídico',face:1},cookie.split(';')[0])).json()
 await request('login',200,{code:invite,password})
 await request('login',401,{code:invite,password})
 await stop()
 await start('')
 await request('login',200,{name:'Daylan',password})
 await request('login',401,{name:'Visitante',password,code})
 console.log('OK · instalação protegida, origem, convite, persistência e sessão')
}finally{await stop();rmSync(dir,{recursive:true,force:true})}
