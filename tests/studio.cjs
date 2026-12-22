const {chromium}=require('playwright'),ts=require('typescript'),fs=require('fs'),assert=require('node:assert/strict')
;(async()=>{
const browser=await chromium.launch({channel:'chrome',args:['--autoplay-policy=no-user-gesture-required']})
try{
const page=await browser.newPage()
await page.route('http://localhost:3030/**',r=>r.request().url().endsWith('kenney.json')?r.fulfill({path:'public/kenney.json',contentType:'application/json'}):r.fulfill({contentType:'text/html',body:'<main></main>'}))
await page.goto('http://localhost:3030/')
for(const f of ['creative','production']){
const js=ts.transpile(fs.readFileSync('lib/'+f+'.ts','utf8'),{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS})
await page.addScriptTag({content:'(function(exports,require){'+js+'\n})(window.'+f+'={},()=>({}))'})
}
const result=await page.evaluate(async()=>{
const [png,psd,jsx]=await creative.poster('/poster "Creative Direction" #F2AE24')
const buf=await psd.arrayBuffer(),v=new DataView(buf),u=new Uint8Array(buf)
let at=44,channels=0;const names=[]
for(let l=0;l<v.getInt16(42);l++){
at+=16;const count=v.getUint16(at);at+=2
for(let i=0;i<count;i++){channels+=v.getUint32(at+2);at+=6}
at+=12;const len=v.getUint32(at);at+=4
names.push(new TextDecoder().decode(u.slice(at+9,at+9+u[at+8])));at+=len
}
const width=v.getUint32(18),height=v.getUint32(14)
const offset=at+channels+6
if(offset!==40+v.getUint32(34)||offset+3*width*height!==u.length)throw Error('Bad offset')
const p=await createImageBitmap(png),c=document.createElement('canvas');c.width=width;c.height=height
const x=c.getContext('2d');x.drawImage(p,0,0)
const data=x.getImageData(0,0,width,height).data
for(let i=0;i<width*height;i+=257)for(let j=0;j<3;j++)if(data[4*i+j]!==u[offset+j*width*height+i])throw Error('Bad composite')
const sounds=await (await fetch('/kenney.json')).json(),ac=new AudioContext()
for(const s of sounds.sounds)await ac.decodeAudioData(await (await fetch('data:audio/wav;base64,'+s.wav)).arrayBuffer())
await ac.close()
const movie=await production.motion('/motion "Demo" /sfx 4',png,undefined,new AbortController().signal)
return {width,height,names,sounds:sounds.sounds.length,video:movie.size,lut:(await creative.lut('').text()).trim().split('\n').length,faces:(await creative.mesh('wave').text()).match(/^f /gm).length,type:(await jsx.text()).includes('LayerKind.TEXT')}
})
console.log(result)
assert.equal(result.names.length,4);assert.equal(result.width,960);assert.equal(result.height,1200);assert.ok(result.type&&result.video>10000);assert.equal(result.sounds,16);assert.equal(result.faces,3072);assert.equal(result.lut,4915)
}finally{await browser.close()}
})()
