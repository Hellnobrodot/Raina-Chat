# Raina Studio · desktop preview

Use the feature/raina-studio-fxi branch in the Raina-Chat subfolder. Keep the local untracked pages/api/mt5.ts and the existing desktop server. Review local changes before switching branches. Build with npm run build using Node 24+. The desktop server serves Raina-Chat/out. Reopen the desktop app at http://localhost:3030. The hosted web app has no direct desktop access.

## Create

Open Studio next to the chat composer. A tile inserts an editable example. Send the request to render the result.

| Request | Result |
| --- | --- |
| /poster "Beyond borders" #C5F578 | 960 × 1200 PNG, four-layer PSD and Photoshop live text script. Optional background photo. |
| /motion "Raina" #071B4D /sfx 4 portrait | Five-second title or logo reveal with sound. Omit portrait for landscape. Attach custom audio to override the cue. |
| /ae "Raina" | After Effects script that builds a six-second composition with a text layer and keyframes. |
| /obj wave | Wavefront ring mesh with 3,072 quad faces. Import into Blender. |
| /lut mono or /lut cinematic | A 17-point .cube LUT for Premiere Lumetri Color or Resolve. |
| /vision Review the type and contrast | Uses the attached image with the desktop helper and a local vision model. |
| Raina Image mode | Text-to-image or image-to-image with a running image service. Offline photo filters include /filter warm, bright, mono or vivid. |

The Video tab previews local clips and exports up to 60 seconds of WebM with trim, brightness, saturation and contrast settings. Use Chrome with the panel visible. Output is limited to 1280 pixels on the long side. Browser audio support depends on the source and codec.

### Photoshop and After Effects

For live type keep Poster.psd and Live-Type.jsx in the same folder with those names. In Photoshop choose File → Scripts → Browse and select Live-Type.jsx. It hides the raster title after adding type layers. Review font fit and save a copy. The optional panel lives at adobe/photoshop/manifest.json. Load the manifest using Adobe UXP Developer Tool. Its document check and type insertion work on the active document with a button click. It does not save automatically.

In After Effects choose File → Scripts → Run Script File for Reveal.jsx. Review scripts before running. The chat never executes generated code on the PC. Premiere integration is a LUT file import. Illustrator can open downloaded SVG source files.

### Audio credits

The 16 CC0 WAV clips in public/kenney.json are from [Kenney Interface Sounds](https://github.com/Calinou/kenney-interface-sounds). In /sfx order they are back, bong, click, confirmation, drop, error, glass, maximize, minimize, pluck, scratch, scroll, select, switch, tick and toggle. Use node scripts/raina-sounds.mjs before build for the optional expanded bank. Numbers 17–24 use that bank if present.

## Local services

Run these from Raina-Chat in separate PowerShell windows. The helper and models must stay open while in use.

1. Start the loopback helper with node scripts/desktop.mjs. It accepts local Raina origins on ports 3030 and 3000 only. Use only on a trusted, single-user computer. Services on these origins can access the helper. It has no arbitrary shell or file browsing endpoint.
2. For vision, start Ollama and install a vision-capable model such as ollama pull moondream. Studio → Desktop lets you select one window or screen. The screenshot attaches to chat and may be stored in local chat history. Remove sensitive information first. Only send /vision after checking the capture.
3. For local image generation use an existing AUTOMATIC1111 API on loopback port 7860 or run .\scripts\Start-Images.ps1 with Python 3.11 or 3.12. The latter creates a separate environment in LocalAppData and downloads Python packages and the [Stable Diffusion 1.5 checkpoint](https://huggingface.co/stable-diffusion-v1-5/stable-diffusion-v1-5). Review the model license and allow several GB of disk space. CPU inference may be slow. Model outputs can change faces and details.
4. Select Studio → Desktop → Test local models and Adobe apps. This is an availability check. Confirm a real image and vision response before launch.

### Background alerts

FXI chat offers a foreground alert and an optional link to existing MT5 setup. For independent monitoring, choose Studio → Desktop, select a USD pair and BUY, SELL or BOTH and confirm. Watches poll once a minute even after chat closes while the helper runs on an awake PC with internet. Windows notifications depend on system settings. Reopen Desktop to review the last 20 events or stop a watch. Watches are shared on this PC and survive helper restart under LocalAppData/RainaStudio/signals.json. Restart the helper after reboot. Existing watches are independent of web chat settings. Timed chat reminders still need an open tab.

Signals are 5/20 SMA crossovers from closed five-minute Coinbase candles. Only BTC, ETH, SOL, ADA, XRP and DOGE against USD are supported. The indicator can miss events and has no validated profitability. It cannot place orders. Test existing MT5 functionality on a demo account separately.

## Developer tools

Ask for complete fenced files in OPK mode. HTML preview uses an isolated iframe with sibling CSS and JS. Other supported sources open as text. The Android tile prompts for Expo React Native TypeScript. It does not compile APKs. Download related files together to keep imports intact.

Run npm run typecheck, node --test tests/raina-tools.mjs, node tests/desktop.mjs and node tests/studio.cjs. The last test needs installed Chrome. Desktop fixtures simulate network calls. Run native Adobe, model, Windows notification, production-build and demo-broker acceptance tests separately.
