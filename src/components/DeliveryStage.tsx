"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { startDeliveryAction } from "@/app/actions";

type Step = "ready" | 3 | 2 | 1 | "go";

const CONFETTI_COLORS = ["#ff2a3d", "#ffc531", "#3ef08a", "#64d2ff", "#bf5af2", "#f4f1ea"];

export function DeliveryStage({ isAdmin, guests }: { isAdmin: boolean; guests: { name: string; color: string }[] }) {
  const reduce = useReducedMotion();
  const [step, setStep] = useState<Step>("ready");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const start = async () => {
    setError(null);
    setPending(true);
    const result = await startDeliveryAction();
    setPending(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    const sequence: Step[] = [3, 2, 1, "go"];
    sequence.forEach((s, i) => timers.current.push(setTimeout(() => setStep(s), i * 1000)));
  };

  const confetti = useMemo(
    () =>
      Array.from({ length: 90 }, (_, i) => ({
        id: i,
        left: (i * 37) % 100,
        delay: (i % 15) * 0.08,
        duration: 2.4 + ((i * 13) % 10) / 6,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        rotate: (i * 47) % 360,
        drift: ((i * 29) % 60) - 30,
      })),
    [],
  );

  return (
    <div className="relative flex min-h-[70vh] flex-col items-center justify-center overflow-hidden text-center">
      <AnimatePresence mode="wait">
        {step === "ready" && (
          <motion.div key="ready" exit={{ opacity: 0, scale: 1.4 }} className="grid justify-items-center gap-8">
            <p className="text-xs uppercase tracking-[0.5em] text-dim">Entrega de regalos</p>
            <h1 className="font-display text-6xl leading-[0.9] sm:text-8xl lg:text-9xl">
              ¿Todos <span className="text-gold">listos</span>?
            </h1>
            <ul className="flex max-w-3xl flex-wrap justify-center gap-2" aria-label="Participantes">
              {guests.map((g) => (
                <li key={g.name} className="clip-slant-sm font-display bg-ink-2 px-4 py-1 text-xl" style={{ color: g.color }}>
                  {g.name}
                </li>
              ))}
            </ul>
            {isAdmin ? (
              <button
                type="button"
                onClick={start}
                disabled={pending}
                className="clip-slant font-display bg-blood px-12 py-6 text-4xl text-paper shadow-[0_0_80px_rgb(255_42_61/0.55)] transition hover:scale-105 disabled:opacity-60 sm:text-5xl"
              >
                ¡A repartir!
              </button>
            ) : (
              <p className="font-display animate-blink text-2xl text-dim">Esperando la señal del organizador…</p>
            )}
            {error && (
              <p role="alert" className="text-blood">
                {error}
              </p>
            )}
          </motion.div>
        )}

        {typeof step === "number" && (
          <motion.div
            key={step}
            role="status"
            aria-live="assertive"
            initial={reduce ? { opacity: 0 } : { scale: 3, opacity: 0, rotate: -8 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            exit={reduce ? { opacity: 0 } : { scale: 0.4, opacity: 0 }}
            transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}
            className="relative"
          >
            {!reduce && (
              <motion.span
                aria-hidden
                className="absolute left-1/2 top-1/2 size-[60vmin] -translate-x-1/2 -translate-y-1/2 rounded-full border-8 border-gold"
                initial={{ scale: 0.2, opacity: 0.9 }}
                animate={{ scale: 1.6, opacity: 0 }}
                transition={{ duration: 0.9, ease: "easeOut" }}
              />
            )}
            <span className="font-display block text-[45vmin] leading-none text-paper drop-shadow-[0_0_60px_rgb(255_197_49/0.6)]">
              {step}
            </span>
          </motion.div>
        )}

        {step === "go" && (
          <motion.div
            key="go"
            role="status"
            aria-live="assertive"
            initial={reduce ? { opacity: 0 } : { scale: 0.3, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 14 }}
            className="relative z-10 grid gap-6"
          >
            <h2 className="font-display text-7xl leading-[0.85] sm:text-9xl">
              ¡A repartir
              <br />
              <span className="text-blood">regalos!</span>
            </h2>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setStep("ready")}
                className="text-xs uppercase tracking-wider text-dim hover:text-paper"
              >
                Volver a empezar
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {step === "go" && !reduce && (
        <div aria-hidden className="pointer-events-none absolute inset-0">
          {confetti.map((c) => (
            <motion.span
              key={c.id}
              className="absolute top-0 block h-4 w-2"
              style={{ left: `${c.left}%`, background: c.color }}
              initial={{ y: "-10vh", rotate: c.rotate, x: 0 }}
              animate={{ y: "110vh", rotate: c.rotate + 540, x: c.drift }}
              transition={{ duration: c.duration, delay: c.delay, ease: "easeIn", repeat: Infinity, repeatDelay: 0.4 }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
