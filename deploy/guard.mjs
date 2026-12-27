import {DatabaseSync} from 'node:sqlite'
import {existsSync} from 'node:fs'
import {join} from 'node:path'
const {ACHAI_DATA,PUBLIC_ORIGIN,SETUP_CODE}=process.env
if(!/^https:\/\/[a-z0-9.-]+$/.test(PUBLIC_ORIGIN||'')||new URL(PUBLIC_ORIGIN).origin!==PUBLIC_ORIGIN)throw Error('Configure PUBLIC_ORIGIN com a origem HTTPS exata.')
if(Number(process.versions.node.split('.')[0])<24)throw Error('Use Node 24.')
const file=join(ACHAI_DATA,'achai.sqlite')
let initialized=false
if(existsSync(file)){
 const db=new DatabaseSync(file,{readOnly:true})
 if(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='users'").get())initialized=!!db.prepare('SELECT 1 FROM users LIMIT 1').get()
 db.close()
}
if(!initialized && !/^[0-9a-f]{64}$/.test(SETUP_CODE||''))throw Error('A instalação precisa de código aleatório de 32 bytes em hexadecimal.')
