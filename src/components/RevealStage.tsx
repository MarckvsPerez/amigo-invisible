"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CharacterPhoto } from "./CharacterPhoto";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { revealAction } from "@/app/actions";
import type { PublicCharacter } from "@/content/characters";

type Phase = "idle" | "spinning" | "done" | "error";

/** Retardos crecientes: la ruleta arranca rápida y frena hasta pararse. */
function spinDelays(): number[] {
  const delays: number[] = [];
  let d = 45;
  while (d < 420) {
    delays.push(d);
    d *= d < 120 ? 1.06 : 1.14;
  }
  return delays;
}

export function RevealStage({
  me,
  pool,
  alreadyRevealedId,
}: {
  me: PublicCharacter;
  /** Todos menos quien mira: solo caras públicas para la animación. */
  pool: PublicCharacter[];
  alreadyRevealedId: string | null;
}) {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<Phase>(alreadyRevealedId ? "done" : "idle");
  const [shownId, setShownId] = useState<string | null>(alreadyRevealedId);
  const [targetId, setTargetId] = useState<string | null>(alreadyRevealedId);
  const [error, setError] = useState<string | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const play = async () => {
    setError(null);
    setPhase("spinning");
    timers.current.forEach(clearTimeout);
    timers.current = [];

    // La ruleta empieza ya; el resultado (guardado en el servidor) llega en paralelo.
    const resultPromise = targetId ? Promise.resolve({ ok: true as const, receiverId: targetId }) : revealAction();
    const delays = reduce ? [] : spinDelays();
    let elapsed = 0;
    delays.forEach((delay, i) => {
      elapsed += delay;
      timers.current.push(setTimeout(() => setShownId(pool[i % pool.length].id), elapsed));
    });

    const [result] = await Promise.all([resultPromise, new Promise((r) => setTimeout(r, elapsed + 80))]);
    if (!result.ok) {
      setPhase("error");
      setShownId(null);
      setError(result.message);
      return;
    }
    setTargetId(result.receiverId);
    setShownId(result.receiverId);
    setPhase("done");
  };

  const shown = pool.find((c) => c.id === shownId) ?? null;
  const target = phase === "done" ? (pool.find((c) => c.id === targetId) ?? null) : null;

  return (
    <div className="grid gap-8">
      <div
        className="relative grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-6"
        style={{ ["--accent" as string]: target?.color ?? "var(--color-gold)" }}
      >
        <FighterCard character={me} label="Tú" side="left" />

        <div className="relative z-10 flex flex-col items-center">
          <motion.span
            className="block text-blood drop-shadow-[0_0_24px_rgb(255_42_61/0.6)]"
            animate={phase === "spinning" && !reduce ? { scale: [1, 1.15, 1], rotate: [-4, 4, -4] } : { scale: 1 }}
            transition={{
              duration: 0.5,
              repeat: phase === "spinning" ? Infinity : 0,
            }}
            aria-hidden
          >
            <svg
              viewBox="0 0 24 24"
              className="size-16 sm:size-24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinejoin="round"
            >
              <rect x="3" y="8" width="18" height="4" />
              <path d="M5 12v9h14v-9M12 8v13" />
              <path d="M12 8C10.5 4.5 7 4 7 6.2 7 7.6 9 8 12 8Zm0 0c1.5-3.5 5-4 5-1.8C17 7.6 15 8 12 8Z" />
            </svg>
          </motion.span>
        </div>

        <div className="relative">
          {shown ? (
            <FighterCard
              character={shown}
              label={phase === "done" ? "🎁 Te ha tocado" : "???"}
              side="right"
              highlight={phase === "done"}
              flicker={phase === "spinning"}
            />
          ) : (
            <MysteryCard />
          )}
          <AnimatePresence>
            {phase === "done" && !reduce && (
              <motion.span
                key="flash"
                className="pointer-events-none absolute inset-0 bg-paper mix-blend-overlay"
                initial={{ opacity: 0.95 }}
                animate={{ opacity: 0 }}
                transition={{ duration: 0.7 }}
              />
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="flex flex-col items-center gap-4 text-center" aria-live="polite">
        {phase === "idle" && (
          <button
            type="button"
            onClick={play}
            className="clip-slant font-display bg-blood px-10 py-5 text-3xl text-paper shadow-[0_0_50px_rgb(255_42_61/0.5)] transition hover:scale-[1.03] hover:brightness-110"
          >
            Descubrir a quién regalo
          </button>
        )}
        {phase === "spinning" && <p className="font-display animate-blink text-2xl text-gold">Barajando…</p>}
        {phase === "error" && (
          <>
            <p role="alert" className="text-blood">
              {error}
            </p>
            <Link href="/" className="text-sm uppercase tracking-wider text-dim hover:text-paper">
              Volver al selector
            </Link>
          </>
        )}
        {phase === "done" && target && (
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="grid w-full max-w-3xl gap-6"
          >
            <div>
              <p className="text-xs uppercase tracking-[0.35em] text-dim">Regalas a</p>
              <p className="font-display text-6xl leading-none sm:text-8xl" style={{ color: target.color }}>
                {target.name}
              </p>
              {(target.nickname || target.tagline) && (
                <p className="mt-1 text-paper/80">{[target.nickname, target.tagline].filter(Boolean).join(" · ")}</p>
              )}
            </div>

            <p className="text-sm text-dim">Es secreto: nadie más puede verlo. Ni siquiera el organizador.</p>

            <div className="flex flex-wrap justify-center gap-4">
              <Link
                href="/"
                className="clip-slant-sm font-display bg-paper px-6 py-3 text-xl text-ink transition hover:brightness-90"
              >
                Volver al selector
              </Link>
              <button
                type="button"
                onClick={play}
                className="clip-slant-sm px-6 py-3 text-sm uppercase tracking-wider text-dim hover:text-paper"
              >
                Repetir animación
              </button>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}

function FighterCard({
  character,
  label,
  side,
  highlight = false,
  flicker = false,
}: {
  character: PublicCharacter;
  label: string;
  side: "left" | "right";
  highlight?: boolean;
  flicker?: boolean;
}) {
  return (
    <figure
      className={`relative aspect-[3/4] w-full overflow-hidden bg-ink-3 ${side === "left" ? "-skew-x-3" : "skew-x-3"}`}
      style={{
        boxShadow: highlight ? `0 0 60px ${character.color}` : undefined,
      }}
    >
      <CharacterPhoto
        character={character}
        alt={flicker ? "" : `Retrato de ${character.name}`}
        zoomed
        sizes="(min-width: 640px) 40vw, 60vw"
        className={flicker ? "brightness-75 contrast-125" : ""}
      />
      <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink to-transparent p-3 pt-10">
        <span className="block text-[0.65rem] uppercase tracking-[0.3em]" style={{ color: character.color }}>
          {label}
        </span>
        <span className="font-display block text-3xl leading-none sm:text-5xl">{flicker ? "???" : character.name}</span>
      </figcaption>
      <span aria-hidden className="absolute inset-0 border-4" style={{ borderColor: character.color }} />
    </figure>
  );
}

function MysteryCard() {
  return (
    <div className="stripes relative flex aspect-[3/4] w-full skew-x-3 items-center justify-center bg-ink-3">
      <span className="font-display text-8xl text-dim sm:text-9xl" aria-label="Por descubrir">
        ?
      </span>
      <span aria-hidden className="absolute inset-0 border-4 border-dashed border-dim/40" />
    </div>
  );
}
