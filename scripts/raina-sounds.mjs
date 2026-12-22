// Optional CC0 WAV import. Run from the repository root with Node 22+.
import { mkdir, writeFile } from "node:fs/promises";
const repo = "Calinou/kenney-interface-sounds";
const metadata = await fetch(
  "https://api.github.com/repos/" + repo + "/git/trees/master?recursive=1",
);
if (!metadata.ok) throw Error("Sound index unavailable: " + metadata.status);
const { tree, sha } = await metadata.json();
const tracks = tree.filter(
  (e) =>
    e.type === "blob" &&
    e.size < 2000000 &&
    /^addons\/kenney_interface_sounds\/[a-z0-9_ /-]+\.wav$/i.test(e.path),
);
if (!tracks.length) throw Error("No supported tracks found");
await mkdir("public/raina-sounds", { recursive: true });
let count = 0;
for (const { path } of tracks.slice(0, 24)) {
  const res = await fetch(
    "https://raw.githubusercontent.com/" +
      repo +
      "/" +
      sha +
      "/" +
      encodeURI(path),
  );
  if (!res.ok) throw Error("Download failed " + res.status);
  const wav = Buffer.from(await res.arrayBuffer());
  if (
    wav.length > 2000000 ||
    wav.toString("ascii", 0, 4) !== "RIFF" ||
    wav.toString("ascii", 8, 12) !== "WAVE"
  )
    throw Error("Invalid WAV");
  await writeFile("public/raina-sounds/" + ++count + ".wav", wav);
}
console.log(count + " Kenney sounds installed (CC0), revision " + sha);
