import {
  MessageCircle,
  CodeXml,
  Image,
  Globe,
  Brain,
  PanelsTopLeft,
  SquareTerminal,
  Images,
  Telescope,
  Compass,
  FileSearch,
  Mail,
  Lightbulb,
  ChartNoAxesCombined,
  PenLine,
  BookOpen,
  Presentation,
  ListChecks,
  GraduationCap,
  FileCode,
  Languages,
  Braces,
  NotebookText,
} from "lucide-react";
import { ChartLineIcon } from "@phosphor-icons/react/ChartLine";
export const models = [
  { name: "Raina", desc: "Fast, smart for everyday chat", icon: MessageCircle },
  {
    name: "OPK Developer",
    desc: "Ask about code, debug errors or plan a build",
    icon: CodeXml,
  },
  { name: "Raina Image", desc: "Generate and edit images", icon: Image },
  {
    name: "Raina Research",
    desc: "Deep research with sources",
    icon: Telescope,
  },
  {
    name: "Raina Pro Reasoning",
    desc: "Thinks longer for hard tasks",
    icon: Brain,
  },
  {
    name: "FXI",
    desc: "Explore trading, plan a session or monitor a market",
    icon: ChartLineIcon,
  },
];
export const plugins = [
  { name: "Web Search", chip: "Web", icon: Globe },
  { name: "Canvas", chip: "Canvas", icon: PanelsTopLeft },
  { name: "Image Generation", chip: "Image", icon: Image },
  { name: "Deep Research", chip: "Research", icon: Telescope },
  { name: "Code Interpreter", chip: "Code", icon: SquareTerminal },
  { name: "Illustration Studio", chip: "Illustrate", icon: Images },
  { name: "Browser", chip: "Browser", icon: Compass },
  { name: "File Search", chip: "Files", icon: FileSearch },
];
export const suggestions = [
  {
    title: "Write an email",
    desc: "Draft a professional email",
    icon: Mail,
    text: "Write a professional email to a client about ",
  },
  {
    title: "Explain like I’m 5",
    desc: "Simplify a complex topic",
    icon: Lightbulb,
    text: "Explain how the internet works like I’m 5.",
  },
  {
    title: "Code a website",
    desc: "Build a site from scratch",
    icon: CodeXml,
    text: "Build a portfolio website with a clean, responsive layout.",
  },
  {
    title: "Plan my business",
    desc: "Turn an idea into a plan",
    icon: ChartNoAxesCombined,
    text: "Help me plan my business. My idea is ",
  },
];
export const assistants = [
  {
    name: "Writing Partner",
    cat: "Writing",
    icon: PenLine,
    desc: "Draft emails, polish copy and find the right tone.",
  },
  {
    name: "Study Buddy",
    cat: "Education",
    icon: GraduationCap,
    desc: "Break a tricky topic down into simple examples.",
  },
  {
    name: "Frontend Builder",
    cat: "Coding",
    icon: FileCode,
    desc: "Talk through responsive layouts and code with OPK.",
  },
  {
    name: "Business Planner",
    cat: "Productivity",
    icon: Presentation,
    desc: "Turn business ideas into a practical launch plan.",
  },
  {
    name: "Task Coach",
    cat: "Productivity",
    icon: ListChecks,
    desc: "Organize a big goal into smaller tasks.",
  },
  {
    name: "Code Tutor",
    cat: "Coding",
    icon: Braces,
    desc: "Learn programming with short code examples.",
  },
  {
    name: "Story Studio",
    cat: "Writing",
    icon: BookOpen,
    desc: "Explore characters, openings and story ideas.",
  },
  {
    name: "Language Coach",
    cat: "Education",
    icon: Languages,
    desc: "Practice speaking and writing in a new language.",
  },
  {
    name: "Note Maker",
    cat: "Writing",
    icon: NotebookText,
    desc: "Organize text into clear, scannable notes.",
  },
];
export type Attachment = {
  id: string;
  name: string;
  mime: string;
  size: number;
  source?: string;
  date: number;
};
export type Message = {
  sentAt?: number;
  id: string;
  role: "user" | "assistant";
  text: string;
  files?: Attachment[];
  vote?: number;
};
export type Chat = {
  id: string;
  title: string;
  messages: Message[];
  model: number;
  updated: number;
  archived?: boolean;
  pinned?: boolean;
  project?: string;
  assistant?: string;
};
export type Project = {
  id: string;
  title: string;
  description: string;
  instructions: string;
  files: Attachment[];
  updated: number;
};
export const initialChats: Chat[] = [
  [
    "Help me plan my birthday on Dec 24",
    "Let’s plan a relaxed birthday with your favorite people.\n\n| Time | Plan |\n| --- | --- |\n| 5 pm | Welcome drinks and photos |\n| 6 pm | Dinner and a birthday toast |\n| 7 pm | Cake, music and games |\n\nBook the venue early because December 24 gets busy. How many people are coming?",
  ],
  [
    "Write a WhatsApp message for my customers",
    "Hi there! Thanks for choosing us this year. We appreciate your support and wish you a wonderful holiday season. We’re here if you need anything before the break!",
  ],
  [
    "Build a portfolio website",
    "Start with a short introduction, three selected projects and a contact link. Here’s a starting point.\n\n```html\n<main>\n  <h1>Selected work</h1>\n  <p>I design products for growing businesses.</p>\n</main>\n```",
  ],
  [
    "Social media content ideas",
    "1. Show how a product is made.\n2. Share a customer story with permission.\n3. Answer a frequently asked question.",
  ],
  [
    "Weekly productivity plan",
    "**Monday** — Pick three goals.\n\n**Tuesday to Thursday** — Block your mornings for focused work.\n\n**Friday** — Review progress and prepare for next week.",
  ],
].map(([title, text], i) => ({
  id: "start-" + i,
  title,
  messages: [
    { id: "u" + i, role: "user", text: title },
    { id: "a" + i, role: "assistant", text },
  ],
  model: 0,
  updated: Date.now() - 86400000 * i,
}));
export const defaultSettings = {
  theme: "White",
  language: "English",
  compactReplies: true,
  font: 14,
  accent: "#0466C8",
  effort: 2,
  start: "Home",
  homeLaunch: true,
  visual: "Default",
  predictions: true,
  suggestions: true,
  web: true,
  higher: true,
  space: true,
  efforts: [] as string[],
  nickname: "Alex",
  email: "",
  instructions: "",
  memory: true,
  showArchived: false,
  endpoint: "",
  network: true,
  cloud: true,
  threads: "Show all",
  follow: "Steer",
  readAloud: false,
  alerts: false,
  training: false,
  audio: false,
  video: false,
};
export type Settings = typeof defaultSettings;
export type Data = {
  chats: Chat[];
  settings: Settings;
  projects: Project[];
  tools: string[];
  uses: Record<string, number>;
  connections: Record<string, number>;
  reports: string[];
  usage: number[];
  imports: Attachment[];
  loggedOut: boolean;
};
export const initial: Data = {
  chats: initialChats,
  projects: [],
  settings: defaultSettings,
  tools: [],
  uses: {},
  connections: {},
  reports: [],
  usage: [],
  imports: [],
  loggedOut: false,
};
export const uid = () => crypto.randomUUID();
export function date(t: number) {
  return new Date(t).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
export function download(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}

export const effortNames = [
  "Instant",
  "Light",
  "Medium",
  "High",
  "Ultra",
  "Low",
  "Extra high",
  "Max",
  "Persistent",
];
export function available(s: Settings) {
  return !s.higher
    ? ["Instant"]
    : s.efforts.length
      ? s.efforts
      : effortNames.slice(0, 5);
}
