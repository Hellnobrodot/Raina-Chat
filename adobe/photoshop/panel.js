const {app,core}=require("photoshop")
const get=id=>document.getElementById(id)
const report=text=>{get('report').textContent=text}
get('inspect').onclick=()=>{
 const d=app.activeDocument
 if(!d)return report("Open a document first.")
 report(d.name+" · "+d.width+" × "+d.height+" px · "+d.layers.length+" top-level layers · "+Math.round(d.resolution)+" ppi")
}
get('insert').onclick=async()=>{
 const title=get('headline').value.trim(),sub=get('sub').value.trim()
 if(!title)return report("Enter a headline.")
 if(!app.activeDocument)return report("Open a document first.")
 try{
 await core.executeAsModal(async()=>{
 const d=app.activeDocument,w=d.width,h=d.height
 const color=new app.SolidColor()
 color.rgb.red=255;color.rgb.green=255;color.rgb.blue=255
 const x=Math.round(w*.063),size=Math.round(Math.min(w*.107,h*.15,w*1.30/Math.max(1,title.length)))
 await d.createTextLayer({name:'Raina · Headline',contents:title,fontSize:Math.max(1,size),position:{x,y:Math.round(h*.865)},textColor:color})
 if(sub)await d.createTextLayer({name:'Raina · Supporting line',contents:sub,fontSize:Math.max(1,Math.round(Math.min(w*.032,w*1.45/sub.length))),position:{x,y:Math.round(h*.92)},textColor:color})
 },{commandName:'Raina live typography'})
 report('Added white type layers. Hide any old headline before saving a copy.')
 }catch(e){report(e.message||'Unable to add type.')}
}
