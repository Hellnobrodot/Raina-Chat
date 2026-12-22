import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import {readFileSync} from 'node:fs'
import {assess,notifyFor,describe} from '../lib/rainaTools.ts'
// Exercise the real handler with memory-backed storage and deterministic provider fixtures.
const source=readFileSync(new URL('../scripts/desktop.mjs',import.meta.url),'utf8')
const state=new Map(),notices=[]
let handler,check
const fixture=Array.from({length:21},(_,i)=>[29700-i*300,0,0,0,i?100:105])
const io={
 createServer(fn){handler=fn;return {listen(_port,_host,ready){ready()}}},
 mkdirSync(){},join:(...p)=>p.join('/'),homedir:()=>'/test',
 existsSync:path=>state.has(path),readFileSync:path=>state.get(path),
 writeFileSync:(p,v)=>state.set(p,v),renameSync:(p,q)=>state.set(q,state.get(p)),
 process:{platform:'win32',env:{}},execFile:(_,a,b)=>notices.push(b.env.RAINA_ALERT),
 quote:async()=>assess(fixture,30000000),notifyFor,describe,
 setInterval(fn){check=fn},
 fetch:async url=>({ok:true,json:async()=>url.endsWith('/api/tags')?{models:[{name:'moondream:latest'}]}:url.endsWith('/api/show')?{capabilities:['vision']}:url.endsWith('/api/chat')?{message:{content:'Vision fixture'}}:url.endsWith('sd-models')?[{title:'Image fixture'}]:{images:['mockPNG']}})
}
function boot(){new Function(...Object.keys(io),source.slice(source.indexOf('const dir')))(...Object.values(io))}
async function request(url,body={},origin='http://localhost:3030'){
 const req=new EventEmitter()
 Object.assign(req,{url,method:'POST',headers:{origin,host:'127.0.0.1:43817','x-raina-studio':'1'},async *[Symbol.asyncIterator](){yield Buffer.from(JSON.stringify(body))}})
 let value
 const res={setHeader(){},writeHead(n){value=n;return this},end(data){if(!value)value=JSON.parse(data)}}
 await handler(req,res);return value
}
boot()
assert.equal(await request('/status',{},'https://untrusted.invalid'),403)
assert.equal(await request('/watch',{pair:'OTHER',side:'BUY'}),400)
await request('/watch',{pair:'BTC',side:'BUY'})
await check();await check()
assert.equal(notices.length,1)
boot();await check()
assert.equal(notices.length,1)
assert.equal((await request('/status')).watches.BTC.side,'BUY')
await request('/watch',{pair:'BTC',side:'STOP'})
assert.deepEqual((await request('/status')).watches,{})
assert.equal((await request('/vision',{image:'pixels',prompt:'Review'})).text,'Vision fixture')
assert.equal((await request('/image',{prompt:'Draw'})).image,'mockPNG')
assert.equal((await request('/health')).vision,'moondream:latest')
console.log('Desktop fixtures passed: origin, symbols, persistence, deduplication, stop, model routing.')

