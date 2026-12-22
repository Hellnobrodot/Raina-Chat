"""Loopback-only model adapter. Run via Start-Images.ps1 with a dedicated venv."""
import base64
import io
import json
from http.server import BaseHTTPRequestHandler, HTTPServer

import torch
from PIL import Image, ImageOps
from diffusers import StableDiffusionPipeline, StableDiffusionImg2ImgPipeline

MODEL = "stable-diffusion-v1-5/stable-diffusion-v1-5"
device = "cuda" if torch.cuda.is_available() else "cpu"
pipeline = StableDiffusionPipeline.from_pretrained(
    MODEL, torch_dtype=torch.float16 if device == "cuda" else torch.float32,
    use_safetensors=True, trust_remote_code=False,
)
pipeline.enable_attention_slicing()
pipeline.to(device)
edit = StableDiffusionImg2ImgPipeline(**pipeline.components)
Image.MAX_IMAGE_PIXELS = 24000000


def render(body, editing):
    options = dict(prompt=str(body["prompt"])[:2000], num_inference_steps=26,
                   negative_prompt="watermark, malformed hands, low resolution, plastic skin, oversharpened")
    with torch.inference_mode():
        if editing:
            raw = base64.b64decode(body["init_images"][0], validate=True)
            with Image.open(io.BytesIO(raw)) as file:
                image = ImageOps.exif_transpose(file).convert("RGB")
                image.thumbnail((768, 768))
                w, h = image.size
                if min(w, h) < 64:
                    raise ValueError("Image too small")
                image = image.resize((w // 8 * 8, h // 8 * 8))
                result = edit(image=image, strength=0.36, **options)
        else:
            result = pipeline(width=512, height=512, **options)
    if result.nsfw_content_detected and any(result.nsfw_content_detected):
        raise ValueError("Filtered")
    out = io.BytesIO()
    result.images[0].save(out, format="PNG")
    return {"images": [base64.b64encode(out.getvalue()).decode("ascii")]}


class Handler(BaseHTTPRequestHandler):
    def respond(self, data, status=200):
        content = json.dumps(data).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(content)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(content)

    def trusted(self):
        return not self.headers.get("Origin") and self.headers.get("Host") == "127.0.0.1:7860"

    def do_GET(self):
        if self.trusted() and self.path == "/sdapi/v1/sd-models":
            return self.respond([{"title": MODEL + " · " + device}])
        self.respond({}, 403)

    def do_POST(self):
        if not self.trusted() or self.headers.get_content_type() != "application/json":
            return self.respond({}, 403)
        try:
            if self.path not in ("/sdapi/v1/txt2img", "/sdapi/v1/img2img"):
                raise ValueError()
            size = int(self.headers["Content-Length"])
            if not 0 < size <= 12000000:
                raise ValueError()
            self.respond(render(json.loads(self.rfile.read(size)), self.path.endswith("img2img")))
        except Exception as exc:
            self.respond({"error": type(exc).__name__}, 400)


if __name__ == "__main__":
    print("Raina images on 127.0.0.1:7860 using", device, flush=True)
    HTTPServer(("127.0.0.1", 7860), Handler).serve_forever()

