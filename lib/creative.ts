// RGB, 8-bit, raw planar PSD. Keep the composite for non-Adobe viewers.
const w = 960,
  h = 1200,
  n = w * h;
type Layer = { name: string; pixels: Uint8ClampedArray };
function psd(layers: Layer[], flat: Uint8ClampedArray) {
  const header: number[] = [],
    put = (x: number) => header.push(x & 255),
    short = (x: number) => {
      put(x >>> 8);
      put(x);
    },
    long = (x: number) => {
      short(x >>> 16);
      short(x);
    },
    str = (s: string) => {
      for (const c of s) put(c.charCodeAt(0));
    };
  const patch = (at: number, v: number) => {
    for (let i = 0; i < 4; i++) header[at + i] = (v >>> (24 - i * 8)) & 255;
  };
  str("8BPS");
  short(1);
  long(0);
  short(0);
  short(3);
  long(h);
  long(w);
  short(8);
  short(3);
  long(0);
  long(0);
  const marker = header.length;
  long(0);
  long(0);
  short(layers.length);
  for (const l of layers) {
    long(0);
    long(0);
    long(h);
    long(w);
    short(4);
    for (const id of [0, 1, 2, -1]) {
      short(id);
      long(n + 2);
    }
    str("8BIMnorm");
    put(255);
    put(0);
    put(8);
    put(0);
    const extra = header.length;
    long(0);
    long(0);
    long(0);
    put(l.name.length);
    str(l.name);
    while ((header.length - extra) % 4) put(0);
    patch(extra, header.length - extra - 4);
  }
  const size = header.length - marker - 8 + layers.length * 4 * (n + 2);
  patch(marker, size + 8);
  patch(marker + 4, size);
  const bytes = new Uint8Array(
    header.length + layers.length * 4 * (n + 2) + 6 + 3 * n,
  );
  bytes.set(header);
  let k = header.length;
  function plane(p: Uint8ClampedArray, c: number) {
    for (let i = c; i < p.length; i += 4) bytes[k++] = p[i];
  }
  for (const l of layers)
    for (let i = 0; i < 4; i++) {
      k += 2;
      plane(l.pixels, i);
    }
  k += 6;
  for (let i = 0; i < 3; i++) plane(flat, i);
  return new File([bytes], "Poster.psd", { type: "image/vnd.adobe.photoshop" });
}
export function heading(prompt: string) {
  return (
    prompt.match(/["“]([^"”]+)["”]/)?.[1] ||
    prompt
      .replace(/^\/\w+\s*/, "")
      .replace(/#[\da-f]{6}/gi, "")
      .trim() ||
    "Raina Studio"
  ).slice(0, 52);
}
export async function poster(prompt: string, photo?: Blob) {
  const flat = document.createElement("canvas"),
    stage = document.createElement("canvas");
  for (const c of [flat, stage]) {
    c.width = w;
    c.height = h;
  }
  const x = stage.getContext("2d", { willReadFrequently: true })!,
    out = flat.getContext("2d")!,
    layers: Layer[] = [];
  const title = heading(prompt),
    accent = prompt.match(/#[a-f0-9]{6}/i)?.[0] || "#C5F578";
  function add(name: string) {
    layers.push({ name, pixels: x.getImageData(0, 0, w, h).data });
    out.drawImage(stage, 0, 0);
    x.clearRect(0, 0, w, h);
  }
  x.fillStyle = "#101820";
  x.fillRect(0, 0, w, h);
  if (photo) {
    const b = await createImageBitmap(photo);
    const s = Math.max(w / b.width, h / b.height);
    x.drawImage(
      b,
      (w - s * b.width) / 2,
      (h - s * b.height) / 2,
      b.width * s,
      b.height * s,
    );
    b.close();
  }
  add("01  Background");
  if (!photo) {
    x.translate(550, 398);
    x.rotate(-0.51);
    for (let i = 0; i < 64; i++) {
      x.strokeStyle = accent;
      x.globalAlpha = 0.2 + (0.8 * i) / 64;
      x.lineWidth = 3;
      x.beginPath();
      x.ellipse(
        3 * i - 100,
        0,
        330 - i * 2,
        95 + i * 3,
        i * 0.018,
        0,
        Math.PI * 2,
      );
      x.stroke();
    }
    x.resetTransform();
    x.globalAlpha = 1;
  }
  const g = x.createLinearGradient(0, 390, 0, h);
  g.addColorStop(0, "#07101800");
  g.addColorStop(1, "#071018f7");
  x.fillStyle = g;
  x.fillRect(0, 0, w, h);
  add("02  Atmosphere");
  x.fillStyle = accent;
  x.fillRect(60, 830, 96, 9);
  x.fillRect(60, 1128, 840, 2);
  add("03  Accent rules");
  x.fillStyle = "white";
  x.font = "bold 108px Arial";
  x.textBaseline = "alphabetic";
  const words = title.split(" "),
    lines = [title];
  if (x.measureText(title).width > 840 && words.length > 1) {
    let i = 1;
    while (
      i < words.length - 1 &&
      words.slice(0, i).join(" ").length < title.length / 2 - 3
    )
      i++;
    lines.splice(0, 1, words.slice(0, i).join(" "), words.slice(i).join(" "));
  }
  lines.forEach((line, i) =>
    x.fillText(line, 56, 1080 - (lines.length - 1 - i) * 110, 840),
  );
  add("04  Title");
  const png = await new Promise<Blob>((ok, fail) =>
    flat.toBlob((b) => (b ? ok(b) : fail())),
  );
  const jsx = `#target photoshop
(function(){
var folder=File($.fileName).parent, file=File(folder.fsName+"/Poster.psd");
if(!file.exists){alert("Save Poster.psd beside this script.");return;}
var d=app.open(file), old=d.artLayers.getByName("04  Title");
var lines=${JSON.stringify(lines)},white=new SolidColor();white.rgb.hexValue="FFFFFF";
for(var i=0;i<lines.length;i++){
var l=d.artLayers.add();l.kind=LayerKind.TEXT;l.name="Headline "+(i+1);
var t=l.textItem;t.contents=lines[i];t.size=UnitValue(108,"px");t.color=white;
try{t.font="Arial-BoldMT"}catch(e){}
t.position=[UnitValue(56,"px"),UnitValue(1080-(lines.length-1-i)*110,"px")];
var width=l.bounds[2].as("px")-l.bounds[0].as("px");if(width>840)t.horizontalScale=100*840/width;
}
old.visible=false;
})();`;
  return [
    new File([png], "Poster.png", { type: "image/png" }),
    psd(layers, out.getImageData(0, 0, w, h).data),
    new File([jsx], "Live-Type.jsx", { type: "text/plain" }),
  ];
}
export function afterEffects(prompt: string) {
  const title = JSON.stringify(heading(prompt));
  return new File(
    [
      `#target aftereffects
app.beginUndoGroup("Raina reveal");
try{
if(!app.project)app.newProject();
var c=app.project.items.addComp("Raina reveal",1920,1080,1,6,30);
c.layers.addSolid([0.027,0.106,0.302],"Midnight",1920,1080,1,6);
var t=c.layers.addText(${title}),p=t.property("ADBE Text Properties").property("ADBE Text Document"),v=p.value;
v.fontSize=120;v.applyFill=true;v.fillColor=[1,1,1];v.justification=ParagraphJustification.CENTER_JUSTIFY;p.setValue(v);
var r=t.sourceRectAtTime(0,false),z=Math.min(100,148000/Math.max(r.width,1));
t.anchorPoint.setValue([r.left+r.width/2,r.top+r.height/2]);t.position.setValue([960,540]);
t.scale.setValuesAtTimes([0,1.6,2.1,6],[[420,420],[z*.94,z*.94],[z,z],[z*1.04,z*1.04]]);
t.opacity.setValuesAtTimes([0,.45,5.5,6],[0,100,100,0]);c.motionBlur=true;t.motionBlur=true;c.openInViewer();
}finally{app.endUndoGroup();}`,
    ],
    "Reveal.jsx",
    { type: "text/plain" },
  );
}
export function mesh(prompt: string) {
  const lines = ["o Raina"],
    n = 96,
    m = 32,
    id = (i: number, j: number) => 1 + (i % n) * m + (j % m);
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const a = (i * 2 * Math.PI) / n,
        b = (j * 2 * Math.PI) / m,
        r = 1 + 0.32 * Math.cos(b);
      lines.push(
        "v " +
          [
            r * Math.cos(a),
            r * Math.sin(a),
            0.32 * Math.sin(b) +
              (/wave/i.test(prompt) ? 0.24 * Math.sin(3 * a) : 0),
          ]
            .map((x) => x.toFixed(6))
            .join(" "),
      );
    }
  lines.push("s 1");
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++)
      lines.push(
        "f " +
          [id(i, j), id(i + 1, j), id(i + 1, j + 1), id(i, j + 1)].join(" "),
      );
  return new File([lines.join("\n")], "Ring.obj", { type: "text/plain" });
}
export function lut(prompt: string) {
  const lines = ['TITLE "Raina Tone"', "LUT_3D_SIZE 17"];
  for (let b = 0; b <= 16; b++)
    for (let g = 0; g <= 16; g++)
      for (let r = 0; r <= 16; r++) {
        const a = [r / 16, g / 16, b / 16],
          y = 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
        lines.push(
          a
            .map((v, i) =>
              Math.max(
                0,
                Math.min(
                  1,
                  /mono/i.test(prompt)
                    ? y
                    : (v - 0.5) * 1.065 +
                        0.5 +
                        [0.045 * y, 0, 0.05 - 0.09 * y][i],
                ),
              ).toFixed(6),
            )
            .join(" "),
        );
      }
  return new File([lines.join("\n") + "\n"], "Raina.cube", {
    type: "text/plain",
  });
}
