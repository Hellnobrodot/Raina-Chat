import {
  SlidersHorizontal,
  UserRound,
  Database,
  Link2,
  Crown,
  Blocks,
  Check,
  ArchiveRestore,
} from "lucide-react";
import { useRaina } from "@/lib/store";
import Connectors, { Plugins } from "./Connectors";
import { Dialog, Switch, Icon } from "./UI";
const tabs = [
  ["General", SlidersHorizontal],
  ["Personalization", UserRound],
  ["Data Controls", Database],
  ["Connectors", Link2],
  ["Plugins", Blocks],
  ["Plan", Crown],
] as const;
export default function SettingsModal() {
  const r = useRaina(),
    { settings: s, tab, prefs, data } = r;
  return (
    <Dialog title="Settings" wide>
      <div className="settings">
        <nav>
          {tabs.map(([name, I]) => (
            <button
              className={tab === name ? "selected" : ""}
              key={name}
              onClick={() => r.setTab(name)}
            >
              <I />
              {name}
            </button>
          ))}
        </nav>
        <section key={tab}>
          <h2>{tab}</h2>
          {tab === "General" && (
            <>
              <button
                className="line w-full"
                onClick={() => r.show("Usage and limits")}
              >
                Usage and limits <span>›</span>
              </button>
              <label className="line">
                Theme
                <select
                  value={s.theme}
                  onChange={(e) => prefs({ theme: e.target.value })}
                >
                  {["White", "Dark"].map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </label>
              <label className="line">
                Response language
                <select
                  value={s.language}
                  onChange={(e) => prefs({ language: e.target.value })}
                >
                  {["English", "French", "Twi"].map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </label>
              <label className="line">
                Font size · {s.font}px
                <input
                  type="range"
                  min="13"
                  max="21"
                  value={s.font}
                  onChange={(e) => prefs({ font: +e.target.value })}
                />
              </label>
              <div className="line">
                Accent color
                <div className="flex gap-2">
                  {["#101010", "#2553cc", "#167155", "#9a4121"].map((c) => (
                    <button
                      className="swatch"
                      key={c}
                      style={{ backgroundColor: c }}
                      aria-label={"Accent " + c}
                      onClick={() => prefs({ accent: c })}
                    >
                      {s.accent === c && <Check />}
                    </button>
                  ))}
                </div>
              </div>
              <label className="stack mt-4">
                Assistant endpoint (optional)
                <small>
                  Local replies are simulated. An HTTPS endpoint receives your
                  prompts, instructions and attached text when you send. Use a
                  trusted service only.
                </small>
                <input
                  type="url"
                  placeholder="https://your-service.example/chat"
                  defaultValue={s.endpoint}
                  onBlur={(e) => {
                    const value = e.target.value.trim();
                    if (
                      !value ||
                      (/^https:\/\//.test(value) && e.target.validity.valid)
                    )
                      prefs({ endpoint: value });
                    else {
                      e.target.value = s.endpoint;
                      e.target.setCustomValidity("");
                      r.toast("Enter a valid HTTPS address");
                    }
                  }}
                />
              </label>
            </>
          )}
          {tab === "Personalization" && (
            <div className="stack">
              <label>
                Nickname
                <input
                  value={s.nickname}
                  maxLength={40}
                  onChange={(e) => prefs({ nickname: e.target.value })}
                />
              </label>
              <label>
                Profile email
                <input
                  type="email"
                  value={s.email}
                  onChange={(e) => prefs({ email: e.target.value })}
                />
              </label>
              <label>
                Custom Instructions
                <textarea
                  value={s.instructions}
                  onChange={(e) => prefs({ instructions: e.target.value })}
                />
              </label>
              <div className="line">
                <span>
                  Memory
                  <small>
                    Include earlier messages with assistant requests.
                  </small>
                </span>
                <Switch
                  label="Memory"
                  on={s.memory}
                  click={() => prefs({ memory: !s.memory })}
                />
              </div>
            </div>
          )}
          {tab === "Data Controls" && (
            <>
              <div className="line">
                Show archived chats
                <Switch
                  label="Show archived chats"
                  on={s.showArchived}
                  click={() => prefs({ showArchived: !s.showArchived })}
                />
              </div>
              {data.chats
                .filter((c) => c.archived)
                .map((c) => (
                  <div className="line" key={c.id}>
                    <span className="truncate">{c.title}</span>
                    <Icon
                      icon={ArchiveRestore}
                      label="Restore"
                      onClick={() => r.archive(c)}
                    />
                  </div>
                ))}
              <div className="line">
                Local data
                <button className="pill" onClick={r.exportData}>
                  Export Data
                </button>
              </div>
              <div className="line">
                Chat history
                <button
                  className="pill"
                  onClick={() => r.show("Delete all chats")}
                >
                  Delete All Chats
                </button>
              </div>
            </>
          )}
          {tab === "Connectors" && <Connectors />}
          {tab === "Plugins" && <Plugins />}
          {tab === "Plan" && (
            <div className="stack">
              <div className="plan stack">
                <Crown />
                <h2>Raina Plus</h2>
                <small>Current plan · Local workspace</small>
                <button className="primary" onClick={() => r.show("Raina Pro")}>
                  Upgrade to Raina Pro
                </button>
              </div>
              <button
                className="pill"
                onClick={() => r.show("Usage and limits")}
              >
                Usage and limits
              </button>
              <small>
                Local usage estimates based on 100 messages per 5 hours and 500
                per week. No billing is active.
              </small>
            </div>
          )}
        </section>
      </div>
    </Dialog>
  );
}
