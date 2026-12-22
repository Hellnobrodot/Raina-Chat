import { sources } from "./rainaTools";
export const sampleIntro =
  "The model is offline. Here’s a sample portfolio you can preview and download. The project names and contact address are examples.";
export function sampleSite() {
  return (
    sampleIntro +
    "\n\n```html\n" +
    `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Forma Studio — Selected work</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f7f6f0;color:#21231f;font:16px/1.5 Arial,sans-serif}main,header,footer{max-width:1440px;width:92%;margin:auto}a{color:inherit;text-decoration:none}header,footer,nav,.row{display:flex;align-items:center;justify-content:space-between;gap:20px}header{padding:22px 0;border-bottom:1px solid #c6c8be}.mark{letter-spacing:-.065em;font:bold 28px Arial}.mark i{color:#e04b22}nav{font-size:14px}h1{font:500 clamp(50px,8.5vw,127px)/.98 Arial;letter-spacing:-.075em;margin:6vw 0 3vw}h1 em{font-family:Georgia;font-weight:400;color:#63695b}p{margin:0}.hero{position:relative;border-radius:18px;overflow:hidden;color:white;background:#202421;margin:30px 0 60px}.hero img{width:100%;display:block;height:clamp(290px,46vw,640px);object-fit:cover}.label{position:absolute;inset:auto 0 0;padding:50px 4% 4%;background:linear-gradient(transparent,#101117c9)}h2{font-size:clamp(25px,4vw,50px);letter-spacing:-.05em;margin:0;font-weight:500}button{border:0;cursor:pointer;border-radius:100px;background:#efff8c;color:#202421;padding:14px 20px;font:inherit}button:hover{background:white}section{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;margin-top:20px}article img{width:100%;aspect-ratio:1.3;object-fit:cover;border-radius:14px}h3{margin:8px 0 0;letter-spacing:-.04em;font-size:22px}small{color:#63695b}footer{border-top:1px solid #ccc;margin-top:55px;padding:28px 0 50px}footer a{text-decoration:underline}@media(max-width:600px){section{grid-template-columns:1fr}header{padding:14px 0}nav{gap:13px}.hero{margin:20px 0 34px}.label{gap:5px}button{font-size:14px;padding:12px}footer{flex-wrap:wrap}h1{margin:36px 0 20px}}
</style></head>
<body><header><a class="mark" href="#">Forma<i>.</i></a><nav><a href="#work">Work</a><a href="#contact">Contact ↗</a></nav></header>
<main><h1>Design for places<br>and <em>objects in motion.</em></h1>
<p>Independent creative studio · Accra, Ghana</p>
<div class="hero"><img id="cover" src="/scenes/world2.webp" alt="Modern villa at dusk"><div class="row label"><div aria-live="polite"><span id="number">01 / 03</span><h2 id="project">Casa Sol</h2></div><button id="next">Next project →</button></div></div>
<h2 id="work">Selected work</h2><section>
<article><img src="/scenes/world2.webp" alt="Modern villa at dusk"><h3>Casa Sol</h3><small>Architecture · Art direction</small></article>
<article><img src="/scenes/world1.webp" alt="Sports car at sunset"><h3>Grand Tour</h3><small>Automotive · Campaign</small></article>
<article><img src="/scenes/world3.webp" alt="Open journal and pen"><h3>Paper Days</h3><small>Editorial · Identity</small></article>
</section></main><footer id="contact"><strong>Have a project in mind?</strong><a href="mailto:hello@example.com">hello@example.com ↗</a></footer>
<script>
const items=document.querySelectorAll('article');let index=0;
document.querySelector('#next').onclick=()=>{index=(index+1)%items.length;const item=items[index],img=item.querySelector('img'),cover=document.querySelector('#cover');cover.src=img.src;cover.alt=img.alt;document.querySelector('#project').textContent=item.querySelector('h3').textContent;document.querySelector('#number').textContent='0'+(index+1)+' / 03'}
</script></body></html>` +
    "\n```"
  );
}
export function legacy(text: string) {
  return (
    text.includes("Here’s a responsive starting point.") &&
    text.includes("I build fast, accessible websites for small businesses.")
  );
}
export async function bundle(answer: string, original = false) {
  const files = sources(!original && legacy(answer) ? sampleSite() : answer);
  const file = files.find((f) => f.type === "text/html");
  if (!file) throw Error("No HTML");
  let code = await file.text();
  if (!/<html[\s>]/i.test(code))
    code =
      '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Website</title></head><body>' +
      code +
      "</body></html>";
  const urls = new Set(code.match(/\/scenes\/world[123]\.webp/g) || []);
  for (const path of urls) {
    const res = await fetch(path);
    if (!res.ok || !res.headers.get("content-type")?.startsWith("image/"))
      throw Error("Image unavailable");
    const data = await asData(await res.blob());
    code = code.replaceAll('"' + path + '"', '"' + data + '"');
  }
  for (const f of files) {
    if (!["text/css", "text/javascript"].includes(f.type)) continue;
    const uri = await asData(f);
    let matched = false;
    code = code.replace(
      /\b(src|href)\s*=\s*(["'])(?:\.\/)?([^"']+)\2/gi,
      (full, key, q, url) => {
        if (url !== f.name) return full;
        matched = true;
        return key + "=" + q + uri + q;
      },
    );
    if (!matched && f.type === "text/css")
      code = code.replace(
        /<\/head>/i,
        '<link rel="stylesheet" href="' + uri + '"></head>',
      );
    if (!matched && f.type === "text/javascript")
      code = code.replace(
        /<\/body>/i,
        '<script src="' + uri + '"></script></body>',
      );
  }
  return new File([code], file.name, { type: "text/html" });
}
function asData(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = reject;
    r.readAsDataURL(blob);
  });
}
