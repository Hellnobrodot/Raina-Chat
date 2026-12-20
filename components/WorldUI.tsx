import { useRaina } from "@/lib/store";
import { useState, useEffect } from "react";
import { ArrowUpRight, Rotate3d, type LucideIcon } from "lucide-react";
export function Tile({
  icon: Icon,
  title,
  value,
}: {
  icon: LucideIcon;
  title: string;
  value: string;
}) {
  const { setWorldPage } = useRaina();
  return (
    <button
      className="world-tile"
      aria-label={title}
      onClick={() => setWorldPage(title)}
    >
      <span>
        <Icon />
        <ArrowUpRight size={17} />
      </span>
      <strong>{title}</strong>
      <small>{value}</small>
    </button>
  );
}
export function Switch({
  label,
  on,
  disabled,
  change,
  icon: Icon,
}: {
  label: string;
  on: boolean;
  disabled?: boolean;
  change: () => void;
  icon: LucideIcon;
}) {
  return (
    <button
      className="world-switch"
      role="switch"
      aria-checked={on}
      disabled={disabled}
      onClick={change}
    >
      <Icon size={20} />
      {label}
      <span />
    </button>
  );
}
export function Activity({
  rows,
  label,
  cash = false,
}: {
  rows: { time: number; pnl: number }[];
  label: string;
  cash?: boolean;
}) {
  const [range, select] = useState(1),
    [focus, pick] = useState<number>();
  const n = [6, 7, 30][range],
    now = new Date();
  const bins = Array.from({ length: n }, (_, i) => {
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    if (range) start.setDate(start.getDate() + i - n + 1);
    else start.setHours(i * 4);
    const end = new Date(start);
    if (range) end.setDate(end.getDate() + 1);
    else end.setHours(end.getHours() + 4);
    const events = rows.filter((r) => r.time >= +start && r.time < +end);
    return {
      name: range
        ? start.toLocaleDateString("en", { month: "short", day: "numeric" })
        : i * 4 + ":00",
      short:
        range === 1
          ? start.toLocaleDateString("en", { weekday: "short" })
          : range
            ? start.getDate()
            : i * 4 + "h",
      amount: events.reduce((a, r) => a + r.pnl, 0),
      count: events.length,
    };
  });
  const format = (v: number) =>
    cash
      ? v.toLocaleString("en-US", { style: "currency", currency: "USD" })
      : String(v);
  const max = Math.max(...bins.map((b) => Math.abs(b.amount))) || 1,
    negative = bins.some((b) => b.amount < 0);
  return (
    <section className="glass">
      <div className="period">
        {["Today", "7 days", "30 days"].map((s, i) => (
          <button
            key={s}
            aria-pressed={range === i}
            onClick={() => {
              select(i);
              pick(undefined);
            }}
          >
            {s}
          </button>
        ))}
      </div>
      <small>{label}</small>
      <strong className="text-3xl">
        {format(bins.reduce((v, b) => v + b.amount, 0))}
      </strong>
      <div className="bars">
        {bins.map((b, i) => (
          <button
            key={i}
            aria-pressed={focus === i}
            aria-label={b.name + " " + format(b.amount)}
            onClick={() => pick(i)}
          >
            <span
              style={{
                height: (Math.abs(b.amount) / max) * (negative ? 47 : 96) + "%",
                bottom: (negative ? 50 : 0) + "%",
                transform: b.amount < 0 ? "translateY(100%)" : "",
              }}
            />
            <small>{range !== 2 || i % 6 === 0 ? b.short : ""}</small>
          </button>
        ))}
      </div>
      <small aria-live="polite">
        {focus === undefined
          ? "Tap a bar for details"
          : bins[focus].name +
            " · " +
            format(bins[focus].amount) +
            (cash ? " · " + bins[focus].count + " trades" : "")}
      </small>
    </section>
  );
}
export function Turntable() {
  const [angle, turn] = useState(10);
  const [origin, start] = useState([0, 0]);
  const frame = ((Math.round(angle) % 72) + 72) % 72;
  useEffect(() => {
    const images = Array.from({ length: 6 }, (_, i) => {
      const img = new Image();
      img.src = "/scenes/spin" + i + ".webp";
      return img;
    });
    return () => images.forEach((img) => img.remove());
  }, []);
  const pos = Math.min(frame, 72 - frame);
  return (
    <div
      className="studio"
      data-swipe
      role="slider"
      tabIndex={0}
      aria-label="Vehicle rotation"
      aria-valuemin={0}
      aria-valuemax={355}
      aria-valuenow={frame * 5}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          turn(Math.round(angle) + (e.key === "ArrowLeft" ? -1 : 1));
        }
      }}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        start([e.clientX, angle]);
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId))
          turn(origin[1] + (e.clientX - origin[0]) / 5);
      }}
    >
      <div
        style={{
          backgroundImage: "url(/scenes/spin" + Math.floor(pos / 7) + ".webp)",
          backgroundPosition: "center " + ((pos % 7) * 100) / 6 + "%",
          transform: frame > 36 ? "scaleX(-1)" : "",
        }}
      />
      <small>
        <Rotate3d size={17} /> Drag to rotate · {frame * 5}°
      </small>
    </div>
  );
}
