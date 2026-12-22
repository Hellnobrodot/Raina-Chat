# Raina Studio and FXI preview

This branch changes Raina-Chat. It does not replace the model weights, install a checkpoint or change the trading engine. Preserve the local pages/api/mt5.ts and next-env.d.ts changes when updating the desktop checkout. Build with npm run build in Raina-Chat. The desktop server serves Raina-Chat/out.

## Try it

- Ask OPK for a complete HTML file. Each supported fenced block becomes an attachment. Use Preview for HTML and Download to keep the file. For split files save all siblings together. The isolated frame injects sibling CSS and JS. Modules, network access and backend processes are outside this preview.
- Attach a logo and optionally an audio track. Send /motion "Raina" #071B4D portrait for a five-second reveal. Keep Chrome visible. Omit portrait for landscape. Output is WebM or MP4 depending on encoder support. Without audio the browser synthesizes a cue.
- Optional sounds from https://github.com/Calinou/kenney-interface-sounds (Kenney, CC0). Run node scripts/raina-sounds.mjs before building. Add /sfx 1 to /motion after importing. Imported tracks are public static assets. Private audio can be attached directly instead.
- Raina Image needs a local AUTOMATIC1111 instance with a compatible checkpoint, --api and an exact local Raina origin in --cors-allow-origins (for example http://localhost:3030). Keep the image API bound to loopback on 7860. The client sends images to this local service only on localhost or 127.0.0.1. Image-to-image can change identities and details. Use /filter mono, bright, warm or vivid with an attachment for direct filters.
- FXI accepts "Check BTC now", "Watch ETH for a BUY", "Remind me in 15 minutes" and "Explain scalping". Confirm alerts in the chat. Network and Web must be enabled for Coinbase. Only BTC, ETH, SOL, ADA, XRP and DOGE against USD are supported. The 5/20 SMA crossover checks closed five-minute candles. It is an experimental indicator without validated profitability. Polling once a minute can miss events when the browser sleeps. Reminders and watches end when the chat unmounts. No server push.
- The setup button opens the existing MT5 controls. Alerts never submit orders. Test the existing integration with a demo account before considering live use.

## Verification

Use Node 24+ for node --test tests/raina-tools.mjs and run npm run typecheck. Before release test the model endpoint, actual market connectivity, authenticated demo MT5 flow, phone browser and production build.