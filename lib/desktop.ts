export async function desktop<T>(
  op: string,
  data: object = {},
  signal?: AbortSignal,
): Promise<T> {
  if (!["localhost", "127.0.0.1"].includes(location.hostname))
    throw Error("Open Raina locally");
  const res = await fetch("http://127.0.0.1:43817/" + op, {
    method: "POST",
    headers: { "X-Raina-Studio": "1", "Content-Type": "application/json" },
    body: JSON.stringify(data),
    credentials: "omit",
    signal: signal || AbortSignal.timeout(op === "vision" ? 185000 : 10000),
  });
  if (!res.ok) throw Error("Desktop unavailable");
  return res.json();
}
export async function vision(file: Blob, prompt: string, signal: AbortSignal) {
  const img = await createImageBitmap(file),
    c = document.createElement("canvas"),
    s = Math.min(1, 1440 / Math.max(img.width, img.height));
  c.width = img.width * s;
  c.height = img.height * s;
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  img.close();
  const result = await desktop<{ text: string }>(
    "vision",
    { image: c.toDataURL("image/jpeg", 0.93).split(",")[1], prompt },
    signal,
  );
  return result.text;
}
