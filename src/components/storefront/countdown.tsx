"use client";

import { useEffect, useState } from "react";

const split = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { days: Math.floor(s / 86400), hrs: Math.floor((s % 86400) / 3600), min: Math.floor((s % 3600) / 60) };
};

/** Live countdown to a real date set in the admin. Renders nothing once the date has passed. */
export function Countdown({ to }: { to: string }) {
  const target = Date.parse(to);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 30_000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);

  if (!Number.isFinite(target) || now === null || target <= now) return null;
  const t = split(target - now);
  return (
    <div className="flex items-center gap-3" aria-label="Countdown">
      {[
        { value: t.days, label: "days" },
        { value: t.hrs, label: "hrs" },
        { value: t.min, label: "min" },
      ].map((u) => (
        <div key={u.label} className="flex flex-col items-center gap-1 rounded-2xl bg-white/10 px-4 py-3 text-white">
          <span className="text-xl font-medium tabular-nums">{String(u.value).padStart(2, "0")}</span>
          <span className="text-xs text-white/70">{u.label}</span>
        </div>
      ))}
    </div>
  );
}
