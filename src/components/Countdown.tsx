"use client";

import { useEffect, useState } from "react";
import { getCountdown } from "@/domain/time";

const pad = (n: number) => String(n).padStart(2, "0");

export function Countdown({ targetIso, size = "md" }: { targetIso: string; size?: "sm" | "md" | "xl" }) {
  // La hora solo se calcula en el cliente para evitar desajustes de hidratación.
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  const target = new Date(targetIso);
  const c = now ? getCountdown(target, now) : null;
  const units = [
    { label: "días", value: c ? String(c.days) : "--" },
    { label: "horas", value: c ? pad(c.hours) : "--" },
    { label: "min", value: c ? pad(c.minutes) : "--" },
    { label: "seg", value: c ? pad(c.seconds) : "--" },
  ];

  const big = size === "xl";

  if (c?.done) {
    return (
      <p
        className={`font-display text-gold ${big ? "text-6xl" : size === "sm" ? "text-xl" : "text-3xl"}`}
        role="status"
      >
        ¡Es la hora!
      </p>
    );
  }

  // Compacta, en una línea y sin segundos: para el pie en móvil.
  if (size === "sm") {
    const unit = "font-ui text-xs normal-case text-dim";
    return (
      <p
        className="font-display whitespace-nowrap text-2xl leading-none tabular-nums"
        role="timer"
        aria-label={c ? `Faltan ${c.days} días, ${c.hours} horas y ${c.minutes} minutos` : "Cargando cuenta atrás"}
      >
        {units[0].value}
        <span className={unit}>d</span> {units[1].value}
        <span className={unit}>h</span> {units[2].value}
        <span className={unit}>m</span>
      </p>
    );
  }

  return (
    <div
      className="flex items-end gap-2 sm:gap-3"
      role="timer"
      aria-label={c ? `Faltan ${c.days} días, ${c.hours} horas y ${c.minutes} minutos` : "Cargando cuenta atrás"}
    >
      {units.map((u, i) => (
        <div key={u.label} className="flex items-end gap-2 sm:gap-3">
          {i > 0 && (
            <span aria-hidden className={`font-display text-blood ${big ? "text-6xl pb-6" : "text-3xl pb-4"}`}>
              :
            </span>
          )}
          <div className="flex flex-col items-center">
            <span
              className={`font-display tabular-nums leading-none ${big ? "text-7xl sm:text-9xl" : "text-4xl sm:text-5xl"}`}
            >
              {u.value}
            </span>
            <span className="text-[0.65rem] uppercase tracking-[0.3em] text-dim">{u.label}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
