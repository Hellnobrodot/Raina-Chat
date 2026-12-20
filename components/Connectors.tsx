import { useState } from "react";
import {
  Triangle,
  FolderGit2,
  Notebook,
  Hash,
  Mail,
  Inbox,
  Youtube,
  PackageOpen,
  Cloud,
  Shapes,
} from "lucide-react";
import { useRaina } from "@/lib/store";
import { plugins } from "@/lib/data";
import { Switch } from "./UI";
const providers = [
  ["Google Drive", "Access your docs", Triangle],
  ["GitHub", "Access repos & code", FolderGit2],
  ["Notion", "Access notes", Notebook],
  ["Slack", "Search messages", Hash],
  ["Gmail", "Search emails", Mail],
  ["Outlook", "Search emails", Inbox],
  ["YouTube", "Summarize videos", Youtube],
  ["Dropbox", "Access files", PackageOpen],
  ["OneDrive", "Access your files", Cloud],
  ["Figma", "Access designs", Shapes],
] as const;
function ago(time: number) {
  const minutes = (Date.now() - time) / 60000;
  return minutes < 1
    ? "just now"
    : minutes < 60
      ? Math.floor(minutes) + "m ago"
      : minutes < 1440
        ? Math.floor(minutes / 60) + "h ago"
        : Math.floor(minutes / 1440) + "d ago";
}
export default function Connectors() {
  const { data, patch, saveImport } = useRaina(),
    [manage, setManage] = useState("");
  return (
    <>
      <p>
        Local imports only. Connect a source to organize exported files in your
        library. This does not sign in or sync your account.
      </p>
      {providers.map(([name, desc, I]) => {
        const time = data.connections[name];
        return (
          <div key={name}>
            <div className="line">
              <div className="tile">
                <I />
              </div>
              <span className="grow">
                <b>{name}</b>
                <small className={time ? "connected" : ""}>
                  {time ? "Connected locally • " + ago(time) : desc}
                </small>
              </span>
              <button
                className="pill"
                onClick={() => {
                  if (!time)
                    patch({
                      connections: { ...data.connections, [name]: Date.now() },
                    });
                  setManage(manage === name ? "" : name);
                }}
              >
                {time ? "Manage" : "Connect"}
              </button>
            </div>
            {manage === name && (
              <div className="spread pb-3">
                <label className="primary">
                  Import files
                  <input
                    hidden
                    multiple
                    type="file"
                    onChange={(e) => {
                      if (e.target.files) saveImport(e.target.files, name);
                      e.target.value = "";
                    }}
                  />
                </label>
                <button
                  className="pill"
                  onClick={() => {
                    const next = { ...data.connections };
                    delete next[name];
                    patch({ connections: next });
                    setManage("");
                  }}
                >
                  Disconnect
                </button>
              </div>
            )}
          </div>
        );
      })}
    </>
  );
}
export function Plugins() {
  const { tool, data } = useRaina();
  return (
    <>
      {plugins.map(({ name, chip, icon: I }) => (
        <div className="line" key={chip}>
          <I />
          <b className="grow">{name}</b>
          <Switch
            label={name}
            on={data.tools.includes(chip)}
            click={() => tool(chip)}
          />
        </div>
      ))}
    </>
  );
}
