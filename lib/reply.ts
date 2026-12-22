import { ticker, quote, describe, reminder } from "./rainaTools";
import { available, effortNames } from "./data";
import { research } from "./research";
import { Message, Settings, initialChats, Attachment, models } from "./data";
import { readText } from "./files";
type RequestData = {
  progress: (text: string) => void;
  messages: Message[];
  settings: Settings;
  model: number;
  assistant?: string;
  instructions: string;
  files: Attachment[];
  tools: string[];
};
export async function reply(req: RequestData, signal: AbortSignal) {
  const { model, assistant, tools, settings, files, messages } = req;
  const last = messages.at(-1)!,
    text = last.text.trim(),
    prompt = text.toLowerCase();
  if (
    !settings.web &&
    (model === 3 ||
      tools.some((t) => ["Research", "Web", "Browser"].includes(t)))
  )
    return "Web search is off in General settings.";
  if (!settings.space && tools.includes("Files"))
    return "Space search is off in General settings.";
  if (model === 5 && reminder(text))
    return "Tap the reminder below to confirm. It works while this chat stays open.";
  const pair = ticker(messages);
  if (
    model === 5 &&
    pair &&
    /\b(buy|sell|price|signal|check|watch|alert|remind|monitor|analysis|analyze|analyse|now|long|short)\b/i.test(
      text,
    )
  ) {
    if (!settings.network || !settings.web)
      return "Enable Network and Web for a current signal.";
    try {
      return (
        describe(pair, await quote(pair, signal)) +
        "\n\nWant a crossover alert? Tap Alert me below. Keep this chat open."
      );
    } catch {
      return "I couldn't verify recent Coinbase candles. No signal. You can retry or enable a watch below.";
    }
  }
  const documents = await Promise.all(
    files.map(async (f) => ({ name: f.name, text: await readText(f) })),
  );
  const hosted =
    location.hostname === "raina-chat.vercel.app" &&
    settings.network &&
    (model !== 1 || settings.cloud);
  const local =
    !settings.endpoint &&
    (hosted || ["localhost", "127.0.0.1"].includes(location.hostname)) &&
    model !== 3 &&
    !tools.some((t) => ["Research", "Web", "Browser"].includes(t));
  if (
    local ||
    (settings.network && settings.endpoint && (model !== 1 || settings.cloud))
  ) {
    try {
      const response = await fetch(local ? "/api/raina" : settings.endpoint, {
        method: "POST",
        headers: {
          ...(local ? { "X-Raina-Chat": "1" } : {}),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: models[model].name,
          effort: available(settings).includes(effortNames[settings.effort])
            ? effortNames[settings.effort]
            : available(settings)[0],
          visualAnswers: settings.visual,
          assistant,
          tools,
          language: settings.language,
          instructions: [
            "Answer naturally and directly. Use specific observations and concise next steps. For designs establish a coherent type scale, spacing, brand palette and focal point. For website work implement accessible navigation, working controls, responsive layouts, empty states and input validation. For Android use real Kotlin or Expo React Native TypeScript components and list dependencies accurately. Never claim to have seen an image without visual input or to have launched desktop software. For requested code files, use one complete fenced block per file, with language and filename after the opening fence, e.g. javascript script.js. Prefer self-contained HTML with inline CSS and JS for browser previews. Never claim a file was deployed.",
            settings.instructions,
            req.instructions,
            model === 5
              ? "You are FXI, a trading educator with no order or monitoring permissions in chat. Explain the requested strategy simply. Ask about missing experience, time horizon or limits.  Never claim to execute a trade, fetch quotes, or start automation. Live controls require a separate AETHER confirmation."
              : "",
          ].join("\n"),
          messages: (settings.memory &&
          (model !== 1 || settings.follow !== "Independent")
            ? messages
            : [last]
          )
            .slice(-16)
            .map(({ role, text }) => ({ role, content: text.slice(-12000) })),
          documents,
        }),
        signal,
        credentials: "omit",
        redirect: "error",
      });
      if (
        local &&
        response.ok &&
        response.body &&
        response.headers.get("content-type")?.startsWith("text/plain")
      ) {
        const reader = response.body
          .pipeThrough(new TextDecoderStream())
          .getReader();
        let text = "";
        try {
          while (true) {
            const chunk = await reader.read();
            if (chunk.done) break;
            text += chunk.value;
            req.progress(text);
          }
        } catch {
          if (signal.aborted) throw signal.reason;
          if (text.trim())
            return (
              text +
              "\n\nI got interrupted. Say “continue” and I’ll pick up here."
            );
        }
        if (text.trim()) return text;
      } else if (response.ok) {
        const data = await response.json();
        if (typeof data.text === "string" && data.text.trim())
          return data.text as string;
      }
    } catch {
      if (signal.aborted) throw signal.reason;
    }
  }
  if (/^(what('?s| is) your name|who are you|your name)[?!. ]*$/.test(prompt))
    return "I’m Raina. What should I call you?";
  if (/^(sup|hey|hello|hi|yo|what'?s up)[?!. ]*$/.test(prompt)) {
    const options = [
      "Hey! How’s your day going?",
      "What’s good?",
      "Hey, I’m here. What’s on your mind?",
      "Hi! How are things?",
      "Hey there. Want to chat?",
      "I’m listening. What’s up?",
    ];
    const previous = messages.slice(0, -1);
    const topic = previous.filter((m) => m.role === "user").at(-1)?.text || "";
    const recent = new Set(
      previous
        .filter((m) => m.role === "assistant")
        .slice(-20)
        .map((m) => m.text),
    );
    const specific = /website|portfolio|python|coding/i.test(topic)
      ? "Hey! Want to pick up the project where we left off?"
      : /sad|rough day|lonely/i.test(topic)
        ? "Hey, I’m here. How are you feeling now?"
        : "";
    if (specific && !recent.has(specific)) return specific;
    options.push(
      "Hey, how’s life treating you?",
      "What’s new with you?",
      "Hi again! What are you up to?",
      "All good here. How about you?",
      "Hey! What made you smile today?",
      "Yo! How’s it going?",
      "I’m here. Take your time.",
      "What’s happening in your world?",
      "Hey! How’s the day been so far?",
      "Good to hear from you. What’s new?",
      "What are we getting into today?",
      "Hey, you’ve got my attention.",
      "I’m all ears. How are you doing?",
      "Hey! What have you been working on?",
      "Just hanging out here. How about you?",
      "Hi there! Got a question or just saying hey?",
      "Hey again. We can just chat, too.",
      "Sup! What’s the mood today?",
    );
    const fresh = options.filter((t) => !recent.has(t));
    return fresh[Math.floor(Math.random() * fresh.length)];
  }
  if (/^(thanks|thank you)[!. ]*$/.test(prompt)) return "You’re welcome!";
  if (/how (can|do) i (make a decision|choose)/.test(prompt))
    return "Start with what you can’t afford to lose. Rule out options that put that at risk. For each remaining choice, ask what you could try for a week before committing. Which choice would teach you the most?";
  if (/^why (do we|does anyone) procrastinate/.test(prompt))
    return "Putting something off can bring immediate relief when the task feels uncertain or uncomfortable. That relief makes it easier to delay again. Try shrinking the first step until it feels almost too easy, like writing one rough sentence instead of finishing a whole page.";
  if (model === 5) {
    if (/monitor|watch/i.test(text))
      return "Which USD market should I watch? Choose BTC, ETH, SOL, XRP, ADA or DOGE.";
    if (/scalp/i.test(text))
      return "Scalping involves many short trades. Spreads and fees can outweigh small gains. What market and time frame would you like to practice with? No trades have started.";
    return "Let’s break it down. A trade plan starts with the market, an entry condition and a maximum loss. Would you like a walkthrough of stops and targets? I can’t see live prices right now.";
  }
  if (
    tools.includes("Files") ||
    (req.instructions && documents.length) ||
    last.files?.some((f) => !f.mime.startsWith("image/"))
  ) {
    const q = prompt.split(/\W+/).filter((s) => s.length > 3);
    const lines = documents.flatMap((d) =>
      d.text
        .split("\n")
        .filter(
          (l) =>
            l.trim() &&
            (!q.length || q.some((t) => l.toLowerCase().includes(t))),
        )
        .slice(0, 6)
        .map((l) => "• **" + d.name + "** — " + l.slice(0, 300)),
    );
    if (lines.length)
      return "Matching lines in your files\n\n" + lines.join("\n\n");
    if (documents.some((d) => d.text))
      return (
        "Here’s the beginning of the attached text. Try a word from the document to find matching lines.\n\n" +
        documents.map((d) => d.text.slice(0, 450)).join("\n")
      );
    return "Attach a plain text, Markdown, CSV, JSON or source file to search its contents locally.";
  }
  if (
    model === 3 ||
    tools.some((n) => ["Research", "Web", "Browser"].includes(n))
  )
    return !settings.network
      ? "Network access is off. Enable it in History and data."
      : research(text, model === 3 || tools.includes("Research"), signal);
  if (assistant === "Language Coach")
    return "Try saying this short exchange aloud.\n\n| English | French | Twi |\n|---|---|---|\n| Good morning | Bonjour | Maakye |\n| Thank you | Merci | Medaase |\n| How are you? | Comment ça va ? | Wo ho te sɛn? |";
  if (assistant === "Study Buddy" && !prompt.includes("internet"))
    return (
      "Try this exercise for **" +
      text.slice(0, 100) +
      "**.\n\n1. Explain it in a sentence without using technical words.\n2. Give one everyday example.\n3. See if a friend can explain it back to you.\n\nWhich part would you like to practice?"
    );
  if (
    tools.includes("Code") &&
    /console\.log|^const |^let |^function |^var /.test(text) &&
    !text.includes("```")
  )
    return (
      "Here’s your JavaScript snippet. What would you like to change?\n\n```javascript\n" +
      text +
      "\n```"
    );
  if (
    /portfolio/.test(prompt) &&
    /build|create|make|code|design/.test(prompt)
  ) {
    return [
      "Save this as **index.html** and open it in a browser. Replace the sample projects and email with your own.",
      "",
      "```html",
      '<!doctype html><html lang="en"><head><meta charset="utf-8">',
      '<meta name="viewport" content="width=device-width,initial-scale=1"><title>Alex Morgan · Portfolio</title>',
      "<style>*{box-sizing:border-box}body{margin:auto;max-width:72rem;padding:6vw;background:#f6f4ed;color:#16332d;font:1.15rem/1.6 system-ui}h1{font-size:clamp(3rem,9vw,7rem);line-height:1;letter-spacing:-.06em}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,17rem),1fr));gap:1rem}article{padding:2rem;background:#c6e8df;border-radius:1rem}article+article{background:#f5ce99}a{color:inherit}footer{margin-top:3rem}</style></head>",
      "<body><header>Alex Morgan · Web designer</header><main><h1>Simple sites for small teams.</h1><p>I design and build accessible websites that work on every screen.</p>",
      "<h2>Selected projects</h2><section><article><h3>Field Notes</h3><p>A searchable journal for a community garden.</p></article><article><h3>Studio North</h3><p>A photography portfolio with a mobile-first gallery.</p></article></section></main>",
      '<footer><a href="mailto:hello@example.com">Get in touch</a></footer></body></html>',
      "```",
    ].join("\n");
  }
  if (/portfolio|website|html|double an array/.test(prompt))
    return /javascript|function|array/.test(prompt) || tools.includes("Code")
      ? "Here’s a JavaScript example that doubles each value.\n\n```javascript\nconst numbers = [2, 4, 8];\nconsole.log(numbers.map(n => n * 2));\n```"
      : 'Here’s a responsive starting point.\n\n```html\n<main>\n  <p>DESIGN & DEVELOPMENT</p>\n  <h1>Selected work</h1>\n  <p>I build fast, accessible websites for small businesses.</p>\n  <a href="mailto:hello@example.com">Get in touch</a>\n</main>\n```\n\nAdd your strongest project first and describe the result for the client.';
  if (/birthday/.test(prompt)) return initialChats[0].messages[1].text;
  if (/whatsapp|customer/.test(prompt)) return initialChats[1].messages[1].text;
  if (/email|e-mail/.test(prompt) || assistant === "Writing Partner")
    return (
      "**Subject — " +
      (text.split(/about /i)[1] || "Next steps for our project") +
      "**\n\nHi there,\n\nI hope your week is going well. I’m writing to follow up on " +
      (text.split(/about /i)[1] || "our project") +
      ". Could you confirm whether the proposed timeline works for your team? I can share an updated schedule once I hear from you.\n\nBest,\n\n" +
      settings.nickname
    );
  if (/internet/.test(prompt))
    return "Imagine sending a letter to a library. You ask for a picture, and the librarian sends it back in a bunch of little envelopes.\n\nThe **internet** is like all the roads those envelopes travel on. Your device puts the pieces back together so you can see the picture.";
  if (/business|plan/.test(prompt) || assistant === "Business Planner")
    return (
      "Let’s start with one goal" +
      (text.split(/idea is /i)[1]
        ? " for **" + text.split(/idea is /i)[1] + "**"
        : "") +
      ".\n\n| Step | Action | Evidence |\n|---|---|---|\n| Discover | Talk to five potential customers | A repeated need |\n| Test | Offer one simple service | A paying customer |\n| Review | Compare costs and income | A sustainable price |\n\nWho would benefit most from the first version?"
    );
  if (assistant === "Story Studio")
    return "The first time the ocean whispered her name, Ama thought she had imagined it. The second time, she wrote down the coordinates.\n\nWhat should she find there?";
  if (assistant === "Task Coach") return initialChats[4].messages[1].text;
  if (assistant === "Note Maker")
    return (
      "## Key points\n" +
      text
        .split(/[.!?\n]/)
        .filter(Boolean)
        .map((l) => "- " + l.trim())
        .join("\n")
    );
  const math = prompt.match(/^(\d+)\s*([+*/-])\s*(\d+)\??$/);
  if (math) {
    const a = Number(math[1]),
      b = Number(math[3]);
    return (
      "**" +
      { "+": a + b, "-": a - b, "*": a * b, "/": b ? a / b : "Undefined" }[
        math[2]
      ] +
      "**"
    );
  }
  if (settings.language === "French")
    return "Bonjour ! Je peux vous aider à écrire un e-mail, à planifier un projet ou à créer un site web. Que souhaitez-vous faire ?";
  if (settings.language === "Twi")
    return "Akwaaba! Metumi aboa wo ma woakyerɛw krataa anaa woayɛ adwuma ho nhyehyɛe. Dɛn na wohia?";
  if (/^(hi|hello|hey|good morning)\b/.test(prompt))
    return (
      "Hello" +
      (settings.nickname ? " " + settings.nickname.split(" ")[0] : "") +
      "! What would you like to work on today?"
    );
  return "I can’t finish that right now. Please try again in a moment.";
}
