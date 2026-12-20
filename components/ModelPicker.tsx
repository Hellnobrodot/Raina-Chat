import { Check, ChevronDown } from "lucide-react";
import { useState } from "react";
import { useRaina } from "@/lib/store";
import { models } from "@/lib/data";
import { Popup } from "./UI";
export function ModelRows({ mobile = false }: { mobile?: boolean }) {
  const r = useRaina(),
    [choice, setChoice] = useState(r.model);
  return (
    <>
      <h2 className="text-center p-3 md:text-left md:text-[13px] md:font-medium md:text-[var(--sub)]">
        Select model
      </h2>
      <div className="flex-1 overflow-y-auto">
        {models.map(({ name }, i) => (
          <button
            key={name}
            aria-pressed={i === choice}
            onClick={() => {
              setChoice(i);
              if (!mobile) r.selectModel(i);
            }}
            className="flex w-full items-center justify-between rounded-xl px-3 min-h-14 md:min-h-11 text-[17px] md:text-sm text-left hover:bg-[var(--soft)]"
          >
            {i === 0 ? "Default" : name}
            {choice === i && <Check size={19} />}
          </button>
        ))}
      </div>
      {mobile && (
        <button
          className="mt-5 mx-2 flex items-center justify-center rounded-full min-h-14 font-semibold bg-[var(--ink)] text-[var(--paper)] text-base"
          onClick={() => r.selectModel(choice)}
        >
          Done
        </button>
      )}
    </>
  );
}
export default function ModelPicker() {
  const r = useRaina();
  return (
    <>
      <button
        className="inline-flex max-w-full items-center gap-1.5 rounded-full py-2 px-2.5 text-[16px] md:text-[18px] font-semibold tracking-[-0.03em] hover:bg-[var(--soft)]"
        data-pop
        aria-label={"Select model, " + models[r.model].name}
        onClick={(e) => r.toggle("models", e)}
        aria-expanded={r.pop?.name === "models"}
      >
        <span className="truncate">
          <span className="hidden md:inline">{models[r.model].name}</span>
          <span className="md:hidden">
            {["Raina", "OPK", "Image", "Research", "Reasoning"][r.model]}
          </span>
        </span>
        <ChevronDown className="shrink-0 text-[var(--sub)]" size={16} />
      </button>
      {r.pop?.name === "models" && (
        <Popup width={280}>
          <ModelRows mobile={window.innerWidth < 768} />
        </Popup>
      )}
    </>
  );
}
