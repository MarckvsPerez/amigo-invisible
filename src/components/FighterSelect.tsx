"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import { useCallback, useRef, useState } from "react";
import type { PublicCharacter } from "@/content/characters";
import { LoginDialog } from "./LoginDialog";

export type FighterSelectProps = {
  characters: PublicCharacter[];
  linked: Record<string, boolean>;
  viewerId: string | null;
  /** Solo llega si quien mira ya ha revelado su asignación. */
  giftTargetId: string | null;
};

export function FighterSelect({ characters, linked, viewerId, giftTargetId }: FighterSelectProps) {
  const [selectedId, setSelectedId] = useState<string>(viewerId ?? characters[0]?.id);
  const [loginFor, setLoginFor] = useState<string | null>(null);
  const reduce = useReducedMotion();
  const selected = characters.find((c) => c.id === selectedId) ?? characters[0];
  const loginCharacter = characters.find((c) => c.id === loginFor);
  const closeLogin = useCallback(() => setLoginFor(null), []);
  const previewRef = useRef<HTMLDivElement>(null);

  const choose = (id: string) => {
    setSelectedId(id);
    // En móvil la ficha queda debajo de la rejilla: la acercamos.
    if (window.matchMedia("(max-width: 1023px)").matches) {
      requestAnimationFrame(() =>
        previewRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }),
      );
    }
  };

  if (!selected) return null;

  return (
    <section
      className="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-10"
      style={{ ["--accent" as string]: selected.color }}
      aria-label="Selector de luchadores"
    >
      {/* Rejilla de miniaturas */}
      <div className="order-1 lg:order-2">
        <p className="mb-3 text-xs uppercase tracking-[0.35em] text-dim">
          <span className="animate-blink text-gold">▶</span> Elige luchador
        </p>
        <ul className="grid grid-cols-3 gap-2 sm:gap-3 md:grid-cols-4 lg:grid-cols-3">
          {characters.map((c, i) => {
            const isSelected = c.id === selected.id;
            const isMine = c.id === viewerId;
            const isTarget = c.id === giftTargetId;
            return (
              <li key={c.id} className="animate-rise" style={{ animationDelay: `${i * 45}ms` }}>
                <button
                  type="button"
                  onClick={() => choose(c.id)}
                  aria-pressed={isSelected}
                  aria-label={`${c.name}, ${c.nickname}${linked[c.id] ? ", listo" : ", pendiente"}${isMine ? ", tu personaje" : ""}${isTarget ? ", te ha tocado" : ""}`}
                  className="group relative block aspect-[3/4] w-full overflow-hidden bg-ink-3 outline-none"
                  style={{ ["--tile" as string]: c.color }}
                >
                  <Image
                    src={c.image}
                    alt=""
                    fill
                    unoptimized={c.image.endsWith(".svg")}
                    sizes="(min-width: 1280px) 12vw, (min-width: 768px) 20vw, 30vw"
                    className={`object-cover transition duration-300 ${isSelected ? "scale-105" : "grayscale-[0.6] group-hover:grayscale-0"}`}
                  />
                  <span
                    aria-hidden
                    className={`absolute inset-0 border-[3px] transition ${isSelected ? "border-[var(--tile)] shadow-[inset_0_0_30px_var(--tile)]" : "border-transparent"}`}
                  />
                  <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink via-ink/70 to-transparent px-2 pb-1.5 pt-6 text-left">
                    <span className="font-display block truncate text-lg leading-none sm:text-xl">{c.name}</span>
                  </span>
                  <span
                    className={`absolute right-1.5 top-1.5 size-2.5 rounded-full ${linked[c.id] ? "bg-ok shadow-[0_0_8px_var(--color-ok)]" : "bg-dim/50"}`}
                    aria-hidden
                  />
                  {isMine && (
                    <span className="clip-slant-sm absolute left-0 top-1.5 bg-gold px-2.5 py-0.5 text-[0.6rem] font-bold uppercase tracking-wider text-ink">
                      Tú
                    </span>
                  )}
                  {isTarget && (
                    <span className="absolute inset-x-0 top-1/3 -rotate-6 bg-blood py-0.5 text-center text-[0.65rem] font-bold uppercase tracking-wider text-paper shadow-lg">
                      🎁 Te ha tocado
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
        <p className="mt-3 flex items-center gap-4 text-xs text-dim">
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-ok" aria-hidden /> Listo
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-dim/50" aria-hidden /> Pendiente
          </span>
        </p>
      </div>

      {/* Ficha ampliada */}
      <div ref={previewRef} className="order-2 scroll-mt-4 lg:order-1" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          <motion.article
            key={selected.id}
            initial={reduce ? false : { opacity: 0, x: -30, skewX: -4 }}
            animate={{ opacity: 1, x: 0, skewX: 0 }}
            exit={reduce ? undefined : { opacity: 0, x: 30 }}
            transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
            className="clip-panel relative overflow-hidden bg-ink-2"
            aria-labelledby={`name-${selected.id}`}
          >
            <div className="grid sm:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
              <div className="relative aspect-[3/4] sm:aspect-auto sm:min-h-[26rem]">
                <Image src={selected.image} alt={`Retrato de ${selected.name}`} fill priority unoptimized={selected.image.endsWith(".svg")} sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw" className="object-cover object-top" />
                <div className="absolute inset-0 bg-gradient-to-t from-ink-2 via-transparent to-transparent sm:bg-gradient-to-r sm:from-transparent sm:via-transparent sm:to-ink-2" />
                <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
                  {selected.id === viewerId && (
                    <span className="clip-slant-sm bg-gold px-3 py-1 text-xs font-bold uppercase tracking-wider text-ink">
                      Tu personaje
                    </span>
                  )}
                  {selected.id === giftTargetId && (
                    <span className="clip-slant-sm bg-blood px-3 py-1 text-xs font-bold uppercase tracking-wider">
                      🎁 Te ha tocado
                    </span>
                  )}
                </div>
              </div>

              <div className="relative flex flex-col gap-5 p-5 sm:p-7">
                <header>
                  <p className="text-xs uppercase tracking-[0.35em] text-[var(--accent)]">{selected.nickname}</p>
                  <h2 id={`name-${selected.id}`} className="font-display text-6xl leading-[0.85] sm:text-7xl">
                    {selected.name}
                  </h2>
                  <p className="mt-2 italic text-paper/80">{selected.tagline}</p>
                </header>

                <p className="text-sm leading-relaxed text-paper/75">{selected.description}</p>

                <dl className="grid gap-2">
                  {selected.stats.map((s) => (
                    <div key={s.label} className="grid grid-cols-[7.5rem_1fr_1.5rem] items-center gap-3 text-xs">
                      <dt className="uppercase tracking-wider text-dim">{s.label}</dt>
                      <dd className="h-2.5 bg-ink-3" aria-label={`${s.value} de 10`}>
                        <motion.div
                          key={`${selected.id}-${s.label}`}
                          className="clip-slant-sm h-full bg-[var(--accent)]"
                          initial={reduce ? false : { width: 0 }}
                          animate={{ width: `${s.value * 10}%` }}
                          transition={{ duration: 0.6, ease: "easeOut", delay: 0.1 }}
                        />
                      </dd>
                      <span aria-hidden className="font-display text-base tabular-nums">
                        {s.value}
                      </span>
                    </div>
                  ))}
                </dl>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <h3 className="font-display text-xl text-gold">Golpes especiales</h3>
                    <ul className="mt-1 space-y-1 text-sm text-paper/80">
                      {selected.jokes.map((j) => (
                        <li key={j} className="flex gap-2">
                          <span className="text-[var(--accent)]" aria-hidden>
                            ✦
                          </span>
                          {j}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h3 className="font-display text-xl text-gold">Ideas de regalo</h3>
                    <ul className="mt-1 space-y-1 text-sm text-paper/80">
                      {selected.giftIdeas.map((g) => (
                        <li key={g} className="flex gap-2">
                          <span aria-hidden>🎁</span>
                          {g}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <footer className="mt-auto flex flex-wrap items-center gap-3 pt-2">
                  <span
                    className={`clip-slant-sm px-3 py-1 text-xs font-bold uppercase tracking-wider ${linked[selected.id] ? "bg-ok/15 text-ok" : "bg-ink-3 text-dim"}`}
                  >
                    {linked[selected.id] ? "● Listo para luchar" : "○ Pendiente"}
                  </span>
                  {!viewerId && (
                    <button
                      type="button"
                      onClick={() => setLoginFor(selected.id)}
                      className="clip-slant-sm font-display ml-auto bg-[var(--accent)] px-6 py-2.5 text-xl text-ink transition hover:brightness-110"
                    >
                      Iniciar sesión
                    </button>
                  )}
                </footer>
              </div>
            </div>
          </motion.article>
        </AnimatePresence>
      </div>

      {loginCharacter && <LoginDialog character={loginCharacter} open onClose={closeLogin} />}
    </section>
  );
}
