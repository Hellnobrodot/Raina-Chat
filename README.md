# Raina

Raina is a single-user chat workspace built with the Next.js App Router, TypeScript, React and Tailwind CSS. The web app runs on a Next.js server with a public landing page, test sign-in and session-protected chat. Inter is bundled locally from the Google Fonts distribution through Fontsource. The logo and wave artwork are original. Phosphor and Lucide supply interface icons, Figma Squircle generates smooth card edges, and Motion handles slide, spring, gesture and blur effects.

## Run locally

Sign in as `opkdeveloper` with the owner's existing password. No environment variables are required. The server checks a salted scrypt verifier and creates a private session signing key during development startup or each release build. Rebuilding signs out existing sessions by default.

This is a single-owner testing setup. The verifier in this public repository permits offline password guessing, so use a unique password and keep private data out of this deployment. For a long-lived installation, replace the test login with a managed identity provider. Optional `RAINA_TEST_PASSWORD` and `RAINA_SESSION_SECRET` overrides are available for automated tests. Web sessions last eight hours or seven days with Remember me.

Use Node.js 22 or 24 and npm. The build was verified with Node 24.

```sh
npm ci
npm run dev
```

Open the local address printed by Next.js. For a production build and local server, run the following commands.

```sh
npm run typecheck
npm run build
npm start
```

Deploy the web app to a Next.js host over HTTPS. The landing page at `/` links to `/chat`, which redirects visitors without a valid session to `/login`. The offline Android export does not include the web login.

## How the app works

- Start a chat using a suggestion or type your own prompt. Enter sends on desktop and Shift+Enter starts a new line. Use the arrow on phones. Search with Ctrl+K or Command+K. Swipe from the left edge on mobile to open the drawer.
- Local chat streams responses from built-in templates and rules. It handles the suggested prompts, arithmetic, text search and several assistant-specific tasks. It does not provide general model inference. Custom instructions are sent to a configured backend. English, French and Twi are response preferences, with localized welcome text and basic local greetings. The menus remain in English.
- Web, Browser and Research use Wikipedia's public search endpoint with a query of up to 240 characters, and link to further searches. These modes depend on host network permissions. Browser does not control other sites. If the lookup fails, Raina supplies links without claiming to have read them.
- Image mode generates deterministic blue wave covers, or applies a filter to a supplied image. Raina Motion records a six-second animated title card using Canvas and MediaRecorder. Neither service calls a generative media model. Voice uses the browser's speech recognition and speech synthesis. Browser support varies and dictation may use the browser vendor's servers.
- Select OPK Developer from the model picker, or open More and tap OPK Developer. On a phone, choose a model and tap Done. OPK keeps the same conversation and draft, with inline code blocks and copy actions. It is a coding chat profile. It has no shell or repository access. Local responses use the same built-in rules as other text profiles.
- Swipe horizontally through Home, Dot and More. Swipe from the left edge to open chat history, then drag it left to dismiss. Drag sheets down to close. Hold a tile in More to pin it or unpin it. Select Settings and Usage and limits to see local estimates.
- The connector list manages local file import sources and timestamps. Choose an exported document from your device to bring it into the library. No provider OAuth or background sync occurs. The Share action copies plain text or invokes the operating system share sheet. Reports remain local. The profile and plan are local settings. Web sign-out clears the session cookie. The local profile and chat records remain in browser storage, so use a separate browser profile on shared devices. Paid upgrades require a billing backend.
- Chat history, projects, tool settings, local profile and preferences are stored per browser origin in localStorage. Blobs are stored in IndexedDB with a 25 MB per-file limit. Clearing site storage removes these data. Export Data downloads a ZIP including the data JSON, any legacy OPK snapshots and attachments. Temporary messages and attachments stay in memory until you leave the chat. Tool preferences are global. Use one active editing tab to avoid conflicting writes.

## Optional assistant service

In Settings → General, enter an HTTPS URL you control. Clear it for local replies. Configure CORS on the service for your app origin. Keep provider credentials on the server. The client makes a JSON POST without cookies or redirects. The URL is stored in the local profile and included in exports, so never put a key in it.

```json
{
  "model": "Raina",
  "assistant": "Writing Partner",
  "tools": ["Canvas"],
  "language": "English",
  "instructions": "Keep the message concise.",
  "messages": [{"role": "user", "content": "Write an introduction."}],
  "documents": [{"name": "notes.txt", "text": "A few notes"}]
}
```

Return a successful JSON response with a nonempty `text` string. Markdown and fenced code blocks are supported. The frontend streams the returned text visually. Memory controls whether earlier chat messages and files are included. The assistant name is optional. Document text is extracted locally from up to 50,000 bytes of each supported text file. Binary files are not sent. Projects can add instructions and text files. Temporary chats also use the configured endpoint. Local image tools bypass it.

## Verification and launch limits

The production build and strict type checking were verified. Browser checks used Chromium at desktop, tablet and phone dimensions. To run the included Playwright regression suite on a machine with browser installation access, build first, then run the following commands.

```sh
npx playwright install chromium
npx playwright test
```

Before opening a shared commercial service, replace the default local profile with authenticated accounts, add tenant-isolated storage, enforce server-side usage limits, configure the assistant and media services, add consent-based provider connections and billing, and test these flows under the destination host's security policies. Replace the sample chats and local profile in lib/data.ts if distributing to other people.

## Android gestures

Run npm ci and npm run build:offline at the repository root. Open android/ in Android Studio with JDK 17, SDK 35 and Gradle 8.9, or run gradle -p android assembleDebug. Rebuild the web export before each Android build. The app packages out/ and has separate device storage. Android GestureDetector provides scroll and fling events. Swipe right just inside the left edge to reveal chats and swipe left to dismiss. The system edge remains available for Back. Browsers use Motion pan events. The Android wrapper needs additional platform integrations for direct camera capture, downloads and voice. No signing keys are included.

Settings includes local privacy preferences. No training service, identity server, passkey registration, remote pairing or multi-account service is configured.

Provider marks are bundled from Iconify Logos (CC0) and vscode-icons (Outlook, CC BY 4.0, https://github.com/vscode-icons/vscode-icons). Trademarks belong to their owners. The 6.3 names are Raina profile labels. The optional assistant API receives the selected effort as Instant, Light, Medium, High or Ultra. Local replies use the same template engine at all levels.

## AETHER gateway contract

Use a separate trusted HTTPS base URL per world. Configure credentials and provider secrets on the gateway. The UI saves URLs, device identifiers, the broker login and preferences in this browser, never the MT5 password. Use a dedicated device profile. The gateway must authorize every request, support credentialed CORS for the exact app origin, and handle sessions, revocation and rate limits. Only enter a password for a gateway you control.

All actions are POST requests with JSON bodies. See lib/worlds/api.ts for the response fields. The connect action receives the connection form, status returns a fresh snapshot, and disconnect ends the session. Return status Connected, Disconnected or VPS Offline. Status polling runs every 15 seconds while the world is open. Commands must return ok true on acknowledgement. Supply timestamps as Unix milliseconds, money in USD and distance in km.

- FXI expects balance, equity, margin, dayPnl including open exposure, count and trades with unique ids. quote receives pair and returns quote and contract (USD per unit of price movement per lot). order receives a parsed order, lot, limits and unique id. auto receives pair, lot, limits and a unique id after explicit confirmation. Reject unsupported instruments or sizes. stop must disarm automation immediately and close positions if close is true. Implement idempotency, reject stale commands after a stop and enforce all risk rules continuously on the broker side. Do not rely on a browser to supervise live trades. Remote activity can continue after closing the app. Use a sandbox for integration tests.
- ocr and chart receive image as a data URL. Return text for OCR or trend, breakout, support, resistance, verdict and reason for chart analysis.
- Car returns lat, lng, speed, fuel, engine, parked and trips. Map display requests OpenStreetMap tiles for the vehicle location. House returns gate, lights, plug and an HTTPS camera URL. command receives command, rules and id. Implement vehicle safety interlocks, geofences, device authorization and background notifications in the gateway. Do not enable physical actions until tested with the device provider.
- Selecting FXI opens trading setup outside chat. The gateway supplies balances and activity. Account connection alone never dispatches an order.

Plan prices are illustrative. No payment service or provider gateways are bundled.

FXI only submits live requests when status includes riskEnforced true. Return autoActive to report whether the gateway is running. The stop endpoint must be independent of the web client and take precedence over outstanding starts. Status must reflect manual intervention by the broker. The stored mode is a local selection and is never sufficient evidence of live execution.

## Framer landing pages

The Next.js rewrites in `next.config.ts` serve standalone Framer documents. The site uses the published build matching the supplied ZIP (`script_main.B4DMWhyq.mjs`). The ZIP omitted the JS modules. The recovered runtime, fonts and poster assets are under `public/framer`. Keep the HTML and matching runtime modules in sync when updating text. Framer uses the same logo component for the page loader and navigation. The original loader timing and motion settings remain in the template.

`public/framer/links.js` routes chat entry buttons to the protected workspace. The remaining marketing routes use Framer's own router and templates. Raina-specific copy, article examples and screenshot placement live in `public/framer/content.js`. The screenshots in `public/workspace` use the actual interface with authored example conversations. Select a screenshot to browse the desktop and phone views. The contact form copies an inquiry locally. Twitter and Instagram are placeholders pending account links.
