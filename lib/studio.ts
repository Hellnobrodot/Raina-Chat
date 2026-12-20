export function paint(ctx: CanvasRenderingContext2D, title: string, t = 0) {
  const w = ctx.canvas.width,
    h = ctx.canvas.height,
    seed = Array.from(title).reduce((n, c) => n + c.charCodeAt(0), 0);
  ctx.fillStyle = "#eff6ff";
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = [
      "#dbeafe",
      "#bfdbfe",
      "#93c5fd",
      "#60a5fa",
      "#3b82f6",
      "#2563eb",
      "#1d4ed8",
      "#1e40af",
      "#1e3a8a",
    ][i];
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let j = 0; j <= w; j += 3) {
      const x = j / w;
      ctx.lineTo(
        j,
        h *
          (0.27 +
            i * 0.073 +
            0.11 * Math.sin(x * 5 + i * 0.42 + t + seed) +
            0.07 * Math.cos(x * 3 + seed - t)),
      );
    }
    ctx.lineTo(w, h);
    ctx.fill();
  }
  ctx.font = "600 " + Math.round(w * 0.044) + 'px "Inter Variable",sans-serif';
  ctx.fillStyle = "#1e3a8a";
  ctx.textAlign = "center";
  ctx.fillText(title, w * 0.5, h * 0.16, w * 0.86);
}
export async function artwork(
  title: string,
  photo?: Blob,
  filter = "contrast(1.15) saturate(1.2)",
) {
  const c = document.createElement("canvas"),
    ctx = c.getContext("2d")!;
  if (photo) {
    const img = await createImageBitmap(photo),
      ratio = Math.min(1, 2400 / Math.max(img.width, img.height));
    c.width = img.width * ratio;
    c.height = img.height * ratio;
    ctx.filter = filter;
    ctx.drawImage(img, 0, 0, c.width, c.height);
    img.close();
  } else {
    c.width = 1440;
    c.height = 1080;
    paint(ctx, title);
  }
  return new Promise<File>((resolve, reject) =>
    c.toBlob((b) =>
      b
        ? resolve(
            new File(
              [b],
              (photo
                ? "Edited photo"
                : title.replace(/[^\w -]/g, "").slice(0, 46) || "Blue waves") +
                ".png",
              { type: "image/png" },
            ),
          )
        : reject(Error("Unable to save image")),
    ),
  );
}
