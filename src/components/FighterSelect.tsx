"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCallback, useRef, useState } from "react";
import type { PublicCharacter } from "@/content/characters";
import { CharacterPhoto } from "./CharacterPhoto";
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
    // En móvil la ficha va encima de la plantilla y suelen verse las dos a la vez; solo si
    // la ficha se ha quedado fuera de la vista (por arriba) la volvemos a traer.
    const preview = previewRef.current;
    if (preview && window.matchMedia("(max-width: 1023px)").matches && preview.getBoundingClientRect().top < 0) {
      preview.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    }
  };

  if (!selected) return null;

  // En escritorio, más columnas cuanta más gente, para que la plantilla siga cabiendo en una pantalla.
  const lgCols = characters.length > 12 ? 5 : characters.length > 9 ? 4 : 3;
  const lgRows = Math.ceil(characters.length / lgCols);
  // En móvil, 7 columnas a partir de 13 personas: la plantilla sigue en dos filas y la portada cabe.
  const smallCols = characters.length > 12 ? 7 : 6;

  return (
    <section
      className="grid gap-4 max-sm:flex max-sm:flex-1 max-sm:flex-col sm:gap-6 lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:grid-rows-[minmax(0,1fr)] lg:gap-10"
      style={{
        ["--accent" as string]: selected.color,
        ["--cols" as string]: lgCols,
        ["--rows" as string]: lgRows,
        ["--mcols" as string]: smallCols,
      }}
      aria-label="Participantes"
    >
      {/* Plantilla de miniaturas: en móvil va debajo de la ficha, como en una pantalla de selección. */}
      <div className="order-2 lg:flex lg:min-h-0 lg:flex-col">
        <div className="mb-3 flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <p className="text-xs uppercase tracking-[0.35em] text-dim">
            <span className="animate-blink text-gold">▶</span> Participantes
          </p>
          <p className="flex items-center gap-4 text-xs text-dim">
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-ok" aria-hidden /> Listo
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-dim/50" aria-hidden /> Pendiente
            </span>
          </p>
        </div>
        {/* En lg el ancho de la rejilla se deriva del alto disponible (cqh) para que
            las miniaturas mantengan 3:4 y quepan todas sin scroll. */}
        <div className="lg:min-h-0 lg:flex-1 lg:[container-type:size]">
          <ul className="grid grid-cols-[repeat(var(--mcols),minmax(0,1fr))] gap-1.5 sm:gap-3 lg:grid-cols-[repeat(var(--cols),minmax(0,1fr))] lg:max-w-[calc((100cqh-0.75rem*(var(--rows)-1))/var(--rows)*0.75*var(--cols)+0.75rem*(var(--cols)-1))]">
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
                    aria-label={`${c.name}${c.nickname ? `, ${c.nickname}` : ""}${linked[c.id] ? ", listo" : ", pendiente"}${isMine ? ", eres tú" : ""}${isTarget ? ", te ha tocado" : ""}`}
                    className="group relative block aspect-[3/4] w-full overflow-hidden bg-ink-3 outline-none"
                    style={{ ["--tile" as string]: c.color }}
                  >
                    <CharacterPhoto
                      character={c}
                      zoomed
                      sizes="(min-width: 1024px) 20vw, (min-width: 640px) 30vw, 40vw"
                      className={`transition duration-300 ${isSelected ? "scale-105" : "grayscale-[0.6] group-hover:grayscale-0"}`}
                    />
                    <span
                      aria-hidden
                      className={`absolute inset-0 border-[3px] transition ${isSelected ? "border-[var(--tile)] shadow-[inset_0_0_30px_var(--tile)]" : "border-transparent"}`}
                    />
                    {/* En móvil las miniaturas son pequeñas: el nombre se lee en la ficha de arriba. */}
                    <span className="absolute inset-x-0 bottom-0 hidden bg-gradient-to-t from-ink via-ink/70 to-transparent px-2 pb-1.5 pt-6 text-left sm:block">
                      <span className="font-display line-clamp-2 block text-lg leading-[1.1] sm:text-xl lg:text-base">
                        {c.name}
                      </span>
                    </span>
                    <span
                      className={`absolute right-1 top-1 size-2 rounded-full sm:right-1.5 sm:top-1.5 sm:size-2.5 ${linked[c.id] ? "bg-ok shadow-[0_0_8px_var(--color-ok)]" : "bg-dim/50"}`}
                      aria-hidden
                    />
                    {isMine && (
                      <span className="clip-slant-sm absolute left-0 top-1 bg-gold px-2 py-0.5 text-[0.55rem] font-bold uppercase tracking-wider text-ink sm:top-1.5 sm:px-2.5 sm:text-[0.6rem]">
                        Tú
                      </span>
                    )}
                    {isTarget && (
                      <span className="absolute inset-x-0 top-1/3 -rotate-6 bg-blood py-0.5 text-center text-[0.65rem] font-bold uppercase tracking-wider text-paper shadow-lg">
                        <span className="sm:hidden">🎁</span>
                        <span className="hidden sm:inline">🎁 Te ha tocado</span>
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {/* Ficha ampliada */}
      <div
        ref={previewRef}
        className="order-1 scroll-mt-4 max-sm:flex max-sm:flex-1 max-sm:flex-col lg:min-h-0"
        aria-live="polite"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.article
            key={selected.id}
            initial={reduce ? false : { opacity: 0, x: -30, skewX: -4 }}
            animate={{ opacity: 1, x: 0, skewX: 0 }}
            exit={reduce ? undefined : { opacity: 0, x: 30 }}
            transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
            className="clip-panel relative overflow-hidden bg-ink-2 max-sm:flex max-sm:flex-1 max-sm:flex-col lg:h-full"
            aria-labelledby={`name-${selected.id}`}
          >
            {/* En móvil la foto ocupa toda la ficha y el nombre y el botón van encima, abajo. La ficha
                crece con el alto que deja libre el resto de la portada (mínimo 12rem). */}
            <div className="grid min-h-48 max-sm:flex-1 sm:min-h-0 sm:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:h-full lg:grid-rows-[minmax(0,1fr)]">
              <div className="absolute inset-0 sm:relative sm:inset-auto sm:min-h-[26rem] lg:min-h-0">
                <CharacterPhoto
                  character={selected}
                  alt={`Retrato de ${selected.name}`}
                  priority
                  sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ink-2 from-15% via-ink-2/80 via-60% to-transparent sm:bg-gradient-to-r sm:from-transparent sm:via-transparent sm:to-ink-2" />
                <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
                  {selected.id === viewerId && (
                    <span className="clip-slant-sm bg-gold px-3 py-1 text-xs font-bold uppercase tracking-wider text-ink">
                      Eres tú
                    </span>
                  )}
                  {selected.id === giftTargetId && (
                    <span className="clip-slant-sm bg-blood px-3 py-1 text-xs font-bold uppercase tracking-wider">
                      🎁 Te ha tocado
                    </span>
                  )}
                </div>
              </div>

              {/* Apodo, nombre y frase, con el estado y el botón de entrar debajo: en móvil van encima
                  de la foto; desde sm, abajo en su columna. */}
              <div className="relative flex flex-col justify-end lg:min-h-0">
                <header className="min-w-0 p-5 pb-3 sm:p-7 sm:pb-4 lg:p-6 lg:pb-3">
                  {selected.nickname && (
                    <p className="mb-1.5 text-xs font-bold uppercase tracking-[0.35em] text-[var(--accent)] [text-shadow:0_1px_6px_rgb(7_7_12/0.95)]">
                      {selected.nickname}
                    </p>
                  )}
                  <h2
                    id={`name-${selected.id}`}
                    className="font-display text-5xl leading-[0.85] sm:text-7xl short:text-6xl"
                  >
                    {selected.name}
                  </h2>
                  {selected.tagline && (
                    <p className="mt-2 line-clamp-2 text-sm italic text-paper/80 sm:text-base">{selected.tagline}</p>
                  )}
                </header>

                <footer className="flex shrink-0 flex-wrap items-center gap-3 px-5 pb-5 sm:px-7 sm:pb-7 lg:px-6 lg:pb-6 lg:pt-3 short:pb-4">
                  <span
                    className={`clip-slant-sm px-3 py-1 text-xs font-bold uppercase tracking-wider ${linked[selected.id] ? "bg-ok/15 text-ok" : "bg-ink-3 text-dim"}`}
                  >
                    {linked[selected.id] ? "● Listo" : "○ Pendiente"}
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
