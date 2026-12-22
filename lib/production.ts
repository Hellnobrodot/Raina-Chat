import { desktop } from "./desktop";
export async function generate(
  prompt: string,
  photo: Blob | undefined,
  signal: AbortSignal,
) {
  if (!["localhost", "127.0.0.1"].includes(location.hostname))
    throw Error("Open Raina on the desktop to use the local image model.");
  const image = photo
    ? await new Promise<string>((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(String(r.result).split(",")[1]);
        r.onerror = reject;
        r.readAsDataURL(photo);
      })
    : undefined;
  let data: string | undefined;
  try {
    data = (
      await desktop<{ image: string }>("image", { prompt, image }, signal)
    ).image;
  } catch {
    signal.throwIfAborted();
    const response = await fetch(
      "http://127.0.0.1:7860/sdapi/v1/" + (photo ? "img2img" : "txt2img"),
      {
        method: "POST",
        credentials: "omit",
        signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          steps: 24,
          width: 768,
          height: 768,
          ...(image
            ? { init_images: [image], denoising_strength: 0.36, resize_mode: 2 }
            : {}),
        }),
      },
    );
    if (!response.ok) throw Error("Local image model unavailable");
    data = (await response.json()).images?.[0];
  }
  if (!data) throw Error("No output");
  const blob = await (
    await fetch("data:image/png;base64," + data, { signal })
  ).blob();
  const bitmap = await createImageBitmap(blob);
  bitmap.close();
  return new File([blob], "raina.png", { type: "image/png" });
}
export async function motion(
  prompt: string,
  photo: Blob | undefined,
  audio: Blob | undefined,
  signal: AbortSignal,
) {
  const canvas = document.createElement("canvas"),
    portrait = /portrait|vertical|9:16|reel/i.test(prompt);
  canvas.width = portrait ? 720 : 1280;
  canvas.height = portrait ? 1280 : 720;
  const ctx = canvas.getContext("2d")!,
    w = canvas.width,
    h = canvas.height;
  const title =
    prompt.match(/["“]([^"”]{1,75})["”]/)?.[1] ||
    (photo ? "" : prompt.replace(/^\/motion\s*/i, "").slice(0, 55) || "Raina");
  const color = prompt.match(/#[0-9a-f]{6}\b/i)?.[0] || "#071B4D";
  const music = new AudioContext(),
    stream = canvas.captureStream(30);
  let img: ImageBitmap | undefined;
  try {
    if (music.state === "suspended")
      await Promise.race([
        music.resume(),
        new Promise((_, fail) =>
          setTimeout(() => fail(Error("Audio blocked")), 3000),
        ),
      ]);
    img = photo ? await createImageBitmap(photo) : undefined;
    const out = music.createMediaStreamDestination();
    stream.addTrack(out.stream.getAudioTracks()[0]);
    const cue = prompt.match(/\/sfx\s+([1-9]|1\d|2[0-4])\b/i);
    if (!audio && cue) {
      const index = Number(cue[1]) - 1;
      if (index < 16) {
        const bank = await (await fetch("/kenney.json", { signal })).json();
        audio = await (
          await fetch("data:audio/wav;base64," + bank.sounds[index].wav, {
            signal,
          })
        ).blob();
      } else {
        const track = await fetch("/raina-sounds/" + cue[1] + ".wav", {
          signal,
        });
        if (!track.ok) throw Error("Missing sound");
        audio = await track.blob();
      }
    }
    const clip = audio
      ? await music.decodeAudioData(await audio.arrayBuffer())
      : null;
    signal.throwIfAborted();
    const mime = [
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8,opus",
      "video/mp4",
    ].find((t) => MediaRecorder.isTypeSupported(t));
    if (!mime) throw Error("Recorder unavailable");
    const recorder = new MediaRecorder(stream, {
        mimeType: mime,
        videoBitsPerSecond: 4500000,
      }),
      chunks: Blob[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    await new Promise<void>((resolve, reject) => {
      let frame = 0;
      const stop = () => {
        cancelAnimationFrame(frame);
        if (recorder.state !== "inactive") recorder.stop();
      };
      signal.addEventListener("abort", stop, { once: true });
      recorder.onerror = () => {
        stop();
        reject(Error("Recording failed"));
      };
      recorder.onstop = () => {
        signal.removeEventListener("abort", stop);
        cancelAnimationFrame(frame);
        resolve();
      };
      recorder.start();
      const now = music.currentTime;
      if (clip) {
        const sound = music.createBufferSource();
        sound.buffer = clip;
        sound.connect(out);
        sound.start(now);
      } else
        for (const [delay, hz, end, duration] of [
          [0, 110, 850, 1.55],
          [1.52, 140, 42, 1],
          [1.54, 659, 659, 1.8],
          [1.66, 988, 988, 1.65],
        ]) {
          const osc = music.createOscillator(),
            gain = music.createGain(),
            at = now + delay;
          osc.frequency.setValueAtTime(hz, at);
          osc.frequency.exponentialRampToValueAtTime(end, at + duration);
          gain.gain.setValueAtTime(0, at);
          gain.gain.linearRampToValueAtTime(
            hz > 300 ? 0.065 : 0.19,
            at + (delay ? 0.018 : 1.25),
          );
          gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
          osc.connect(gain).connect(out);
          osc.start(at);
          osc.stop(at + duration);
        }
      const draw = () => {
        const t = music.currentTime - now,
          u = Math.min(1, t / 1.6),
          ease = 1 - (1 - u) ** 4;
        const g = ctx.createRadialGradient(
          w * (0.3 + 0.1 * t),
          h * 0.4,
          0,
          w / 2,
          h / 2,
          w,
        );
        g.addColorStop(0, "#3569ba");
        g.addColorStop(0.46, color);
        g.addColorStop(1, "#030615");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        ctx.save();
        ctx.translate(w / 2, h / 2);
        ctx.strokeStyle = "rgba(255,255,255,.16)";
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.arc(0, 0, 210 + i * 61 + t * 24, 0, Math.PI * 2);
          ctx.stroke();
        }
        const zoom = 1 + 5 * (1 - ease) - 0.025 * Math.max(0, t - 1.6);
        ctx.scale(zoom, zoom);
        ctx.globalAlpha = Math.min(1, t * 3);
        if (img) {
          const s = Math.min((w * 0.62) / img.width, (h * 0.43) / img.height);
          ctx.drawImage(
            img,
            (-img.width * s) / 2,
            (-img.height * s) / 2 - (title ? 48 : 0),
            img.width * s,
            img.height * s,
          );
        }
        ctx.font = "bold " + Math.round(w * 0.079) + "px Arial";
        ctx.fillStyle = "white";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(title, 0, img ? h * 0.23 : 0, w * 0.84);
        ctx.restore();
        if (t >= 5) stop();
        else frame = requestAnimationFrame(draw);
      };
      draw();
    });
    signal.throwIfAborted();
    if (!chunks.length) throw Error("Empty video");
    return new File(
      chunks,
      mime.includes("mp4") ? "reveal.mp4" : "reveal.webm",
      { type: mime.split(";")[0] },
    );
  } finally {
    img?.close();
    stream.getTracks().forEach((t) => t.stop());
    void music.close();
  }
}
