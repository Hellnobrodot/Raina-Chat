import { available, effortNames } from "./data";
import { research } from "./research";
import { Message, Settings, initialChats, Attachment, models } from "./data";
import { readText } from "./files";
type RequestData = {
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
  const documents = await Promise.all(
    files.map(async (f) => ({ name: f.name, text: await readText(f) })),
  );
  if (
    settings.network &&
    settings.endpoint &&
    (model !== 1 || settings.cloud)
  ) {
    const response = await fetch(settings.endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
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
          settings.instructions,
          req.instructions,
          model === 5
            ? "You are FXI, a trading educator with no order or monitoring permissions in chat. Explain the requested strategy simply. Ask about missing experience, time horizon or limits. Offer a paper practice example. Never claim to execute a trade, fetch quotes, or start automation. Live controls require a separate AETHER confirmation."
            : "",
        ].join("\n"),
        messages: (settings.memory &&
        (model !== 1 || settings.follow !== "Independent")
          ? messages
          : [last]
        ).map(({ role, text }) => ({ role, content: text })),
        documents,
      }),
      signal,
      credentials: "omit",
      redirect: "error",
    });
    if (!response.ok)
      throw Error(
        "The assistant service returned " +
          response.status +
          ". Check Settings → General.",
      );
    const data = await response.json();
    if (typeof data.text !== "string" || !data.text.trim())
      throw Error("The assistant service returned no text.");
    return data.text as string;
  }
  if (model === 5) {
    if (/monitor|watch/i.test(text))
      return "Open Market watch in AETHER → FXI and choose a time window. It follows connected quotes while the screen is open. What price movement would you like to understand?";
    if (/scalp/i.test(text))
      return "Scalping involves many short trades. Spreads and fees can outweigh small gains. Try paper mode first. What market and time frame would you like to practice with? No trades have started.";
    return "Let’s break it down. A trade plan starts with the market, an entry condition and a maximum loss. Would you like a paper example or a walkthrough of stops and targets? Connect an assistant in Settings for custom analysis.";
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
    model === 1 ||
    /portfolio|website|html|code/.test(prompt) ||
    assistant === "Code Tutor" ||
    tools.includes("Code")
  )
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
  if (
    /business|plan/.test(prompt) ||
    assistant === "Business Planner" ||
    model === 4
  )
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
  return (
    "What outcome would you like for “" +
    text.slice(0, 120) +
    "”? I can help with an email, business plan, birthday schedule or website in local mode. You can also connect an assistant service in Settings for open-ended questions."
  );
}
