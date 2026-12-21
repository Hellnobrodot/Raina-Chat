"use client";
import { useState } from "react";
import { motion, MotionConfig } from "motion/react";
import {
  ArrowUpRight,
  ChevronRight,
  Menu,
  X,
  Check,
  ShieldCheck,
  Braces,
  ScanLine,
  Server,
  PenTool,
  MessageSquare,
  Layers,
  Plus,
  LockKeyhole,
} from "lucide-react";
import "./home.css";

const folders = [
  ["Ethical hacking", "Assess systems with permission", ShieldCheck, "#0068ff"],
  [
    "Security research",
    "Study how systems can be compromised",
    ScanLine,
    "#7154ff",
  ],
  [
    "Code analysis",
    "Identify and understand vulnerabilities",
    Braces,
    "#ff721b",
  ],
  [
    "Security testing",
    "Evaluate controls in authorized environments",
    Server,
    "#05b96c",
  ],
] as const;
const products = [
  [
    Braces,
    "Programming",
    "Write, explain, and improve code for your next project.",
  ],
  [
    PenTool,
    "Design and editing",
    "Sketch a new layout, refine an image or rewrite a draft for your audience.",
  ],
  [Layers, "Build apps", "Turn a small idea into working software."],
  [
    LockKeyhole,
    "Secure systems",
    "Explore architecture and defensive practices.",
  ],
  [ScanLine, "Websites", "Plan, build, and refine your next website."],
  [
    MessageSquare,
    "Raina AI",
    "Ask questions, explore ideas, and learn by building.",
  ],
] as const;
const plans = [
  [
    "Free",
    "0",
    "Test workspace",
    [
      "Single test account",
      "Chat and project library",
      "Local response previews",
    ],
  ],
  [
    "Enterprise",
    "5,000",
    "50 million tokens / month",
    [
      "Up to 25 team members",
      "Shared token pool",
      "Security review reports",
      "Monthly onboarding clinic",
    ],
  ],
  [
    "Institution",
    "10,000",
    "120 million tokens / month",
    [
      "Up to 75 team members",
      "24/7 monitoring and alerts",
      "Audit exports and access controls",
      "Dedicated support contact",
    ],
  ],
] as const;
const faq = [
  [
    "What can I try today?",
    "Sign in with your test account to explore the chat, projects and library. Local replies are simulated. Model responses require a connected service.",
  ],
  [
    "How are tokens counted?",
    "Tokens are pieces of text. The proposed monthly pool covers both prompts and replies across your team and resets each month.",
  ],
  [
    "Can I connect a bank’s systems?",
    "This preview uses test data only. Monitoring, team controls and institutional integrations are planned features. Keep customer records and credentials out of the demo.",
  ],
  [
    "What does more open AI mean?",
    "Raina gives you room to explore sensitive technical questions while keeping clear boundaries around safety and responsible use. Only test systems you own or have permission to assess.",
  ],
];
const contact = process.env.NEXT_PUBLIC_RAINA_CONTACT_EMAIL;
function Brand() {
  return (
    <a href="#home" aria-label="Raina home">
      <img className="brandIcon" src="/icon.svg" alt="" />
    </a>
  );
}
function Intro({
  label,
  title,
  body,
}: {
  label: string;
  title: string;
  body: string;
}) {
  return (
    <motion.header
      initial={{ opacity: 0, y: 26 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.65 }}
    >
      <small>{label}</small>
      <h2>{title}</h2>
      <p>{body}</p>
    </motion.header>
  );
}
function Orbit() {
  return (
    <div className="orbit" aria-hidden>
      {["OhDe", "FuiF", "8cgS", "T1nW", "HnNv", "fiEk", "eFft"].map(
        (name, i) => (
          <motion.div
            key={name}
            drag
            dragSnapToOrigin
            dragElastic={0.25}
            whileTap={{ cursor: "grabbing", scale: 1.1 }}
            initial={{ y: -600 }}
            animate={{ y: 0 }}
            transition={{
              type: "spring",
              damping: 14,
              stiffness: 105,
              delay: i * 0.07,
            }}
          >
            <span style={{ animationDelay: -i * 0.7 + "s" }}>
              <img src={"/landing/" + name + ".svg"} draggable={false} alt="" />
            </span>
          </motion.div>
        ),
      )}
    </div>
  );
}
export default function Home() {
  const [menu, toggle] = useState(false);
  return (
    <MotionConfig reducedMotion="user">
      <main className="rHome">
        <nav
          onClick={(e) => {
            if ((e.target as Element).closest("a")) toggle(false);
          }}
        >
          <Brand />
          <div className={menu ? "open" : ""}>
            {["Product", "Solutions", "About", "Pricing", "FAQ", "Contact"].map(
              (t) => (
                <a key={t} href={"#" + t.toLowerCase()}>
                  {t}
                </a>
              ),
            )}
          </div>
          <a className="rButton" href="/chat">
            Get started <ChevronRight size={17} />
          </a>
          <button
            aria-label="Toggle menu"
            aria-expanded={menu}
            onClick={() => toggle(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </nav>
        <div id="home" className="rHero">
          <Orbit />
          <a className="news" href="#about">
            <b>
              New <i>✸</i>
            </b>
            <span>A more open AI is live</span>
          </a>
          <h1>
            {["AI", "Without", "The", "Usual", "Filters"].map((word, i) => (
              <span key={word}>
                {i === 2 ? <br /> : i > 0 ? " " : null}
                <strong style={{ animationDelay: i * 0.08 + "s" }}>
                  {word}
                </strong>
              </span>
            ))}
          </h1>
          <p>
            Raina gives you more room to ask, explore, and create while keeping
            clear boundaries around safety and responsible use.
          </p>
          <div className="rActions">
            <a className="rButton" href="/chat">
              Start for free
            </a>
            <a className="rButton pale" href="#contact">
              Contact <ChevronRight size={18} />
            </a>
          </div>
        </div>
        <div className="folders">
          {folders.map(([title, desc, Icon, color], i) => (
            <a key={title} href="#solutions" style={{ color }}>
              {[0, 1, 2].map((j) => (
                <i
                  key={j}
                  style={{
                    backgroundPosition:
                      (i % 2 ? "100%" : "0") + " " + (i > 1 ? "100%" : "0"),
                  }}
                />
              ))}
              <div>
                <span>
                  <b />
                  <Icon />
                </span>
                <h3>{title}</h3>
                <p>{desc}</p>
              </div>
            </a>
          ))}
        </div>
        <section id="about">
          <Intro
            label="01   Workspace"
            title="Every Question, More Room to Explore"
            body="Explore ideas, research questions, create, and build with more open AI, all in one workspace."
          />
          <div className="sample">
            <div>Help me review the security of my own application.</div>
            <article>
              <img className="brandIcon" src="/icon.svg" alt="Raina" />
              Three areas to review
            </article>
            {[
              "Validate incoming data",
              "Check access permissions",
              "Test recovery procedures",
            ].map((t, i) => (
              <motion.article
                key={t}
                initial={{ y: 12, opacity: 0 }}
                whileInView={{ y: 0, opacity: 1 }}
                transition={{ delay: i * 0.18 }}
              >
                <Check size={18} />
                {t}
              </motion.article>
            ))}
          </div>
        </section>
        <section id="product">
          <Intro
            label="02   Products"
            title="One AI workspace. More ways to build."
            body="Learn cybersecurity, write better code, and turn ideas into apps, websites, and systems with Raina AI."
          />
          <div className="rGrid">
            {products.map(([Icon, title, desc]) => (
              <article key={title}>
                <Icon />
                <h3>{title}</h3>
                <p>{desc}</p>
              </article>
            ))}
          </div>
        </section>
        <section id="solutions">
          <div className="rSplit">
            <div
              className="servers"
              role="img"
              aria-label="Data centre server racks"
            />
            <div>
              <Intro
                label="03   Financial institutions"
                title="Understand attacks. Build better defenses."
                body="For banks and financial institutions, Raina’s enterprise roadmap brings authorized assessments, code review and 24/7 monitoring into one workspace."
              />
              <p>
                Trace a finding to the affected service, assign a fix and record
                the follow-up review for your audit team.
              </p>
              <a className="rButton" href="#pricing">
                Compare plans <ChevronRight size={18} />
              </a>
            </div>
          </div>
        </section>
        <section id="pricing">
          <Intro
            label="04   Pricing"
            title="From one idea to an institution."
            body="Start free today. Enterprise plans are proposed monthly packages in Ghana cedis. Billing is disabled during testing."
          />
          <div className="rGrid plans">
            {plans.map(([name, price, tokens, features], i) => (
              <article key={name}>
                <h3>{name}</h3>
                <h4>GH₵ {price}</h4>
                <p>per month</p>
                <b>{tokens}</b>
                {features.map((f) => (
                  <div key={f}>
                    <Check size={17} />
                    {f}
                  </div>
                ))}
                <a className="rButton" href={i ? "#contact" : "/chat"}>
                  {i ? "Discuss " + name : "Start for free"}
                  <ArrowUpRight size={17} />
                </a>
              </article>
            ))}
          </div>
        </section>
        <section id="faq">
          <Intro
            label="05   FAQ"
            title="Questions, answered."
            body="How Raina AI works, what each plan includes, and how to use it responsibly."
          />
          {faq.map(([q, a]) => (
            <details key={q}>
              <summary>
                {q}
                <Plus size={20} />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </section>
        <section id="contact">
          <Intro
            label="06   Contact"
            title="Talk to a real person."
            body="Tell us what you want to learn or build. For larger organizations, contact us to discuss your Raina AI needs."
          />
          <a
            className="rButton"
            href={
              contact
                ? "mailto:" + contact
                : "https://github.com/Hellnobrodot/Raina-Chat/issues/new?title=Enterprise%20plan%20enquiry"
            }
          >
            {contact ? "Contact the team" : "Ask on GitHub"}{" "}
            <ArrowUpRight size={18} />
          </a>
          {!contact && (
            <p>GitHub issues are public. Leave out private details.</p>
          )}
        </section>
        <footer>
          <Brand />© 2026 Raina AI <a href="#home">Back to top ↑</a>
        </footer>
      </main>
    </MotionConfig>
  );
}
