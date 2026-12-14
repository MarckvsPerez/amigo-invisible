import Link from "next/link";
import { Suspense } from "react";
import { characters, getCharacter, toPublicCharacter } from "@/content/characters";
import { event } from "@/content/event";
import { describeEventDate } from "@/domain/time";
import { AutoRefresh } from "@/components/AutoRefresh";
import { Countdown } from "@/components/Countdown";
import { FighterSelect } from "@/components/FighterSelect";
import { HeaderSession } from "@/components/SessionBar";
import { SiteHeader } from "@/components/SiteHeader";
import { getLinkStatuses } from "@/server/services/auth";
import { getEventStatus, getMyAssignment } from "@/server/services/draw";
import { getAppDb, getViewer } from "@/server/session";

const publicCharacters = characters.map(toPublicCharacter);

export default function HomePage() {
  return (
    // En escritorio (lg) la portada ocupa exactamente una pantalla: el selector
    // absorbe el alto disponible y nada provoca scroll de página.
    // En móvil ocupa al menos una pantalla visible (svh) y la ficha absorbe el alto que sobre.
    <div className="flex flex-1 flex-col max-sm:min-h-svh lg:h-dvh lg:flex-none">
      <SiteHeader>
        <Suspense fallback={null}>
          <HeaderSession />
        </Suspense>
      </SiteHeader>

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 pb-4 pt-3 sm:px-6 sm:pb-16 sm:pt-6 lg:min-h-0 lg:pb-5 lg:pt-4">
        <Suspense fallback={<SelectFallback />}>
          <HomeContent />
        </Suspense>
        <EventStrip />
      </main>
    </div>
  );
}

async function HomeContent() {
  const viewer = await getViewer();
  const db = await getAppDb();
  const [statuses, eventStatus, mine] = await Promise.all([
    getLinkStatuses(db),
    getEventStatus(db),
    viewer ? getMyAssignment(db, viewer.characterId) : Promise.resolve(null),
  ]);

  const linked = Object.fromEntries(characters.map((c) => [c.id, statuses.some((s) => s.id === c.id && s.linked)]));
  const readyCount = Object.values(linked).filter(Boolean).length;
  const pending = characters.filter((c) => !linked[c.id]);
  const drawDone = eventStatus.drawStatus === "done";
  const giftTargetId = mine?.revealedAt ? mine.receiverId : null;

  return (
    <div className="grid gap-4 max-sm:flex max-sm:flex-1 max-sm:flex-col sm:gap-8 lg:flex lg:min-h-0 lg:flex-1 lg:flex-col lg:gap-5">
      <AutoRefresh seconds={30} />
      <StatusBanner
        readyCount={readyCount}
        total={characters.length}
        pendingNames={pending.map((c) => c.name)}
        drawDone={drawDone}
        loggedIn={!!viewer}
        hasRevealed={!!mine?.revealedAt}
        targetName={giftTargetId ? getCharacter(giftTargetId)?.name : undefined}
      />
      <FighterSelect
        characters={publicCharacters}
        linked={linked}
        viewerId={viewer?.characterId ?? null}
        giftTargetId={giftTargetId}
      />
    </div>
  );
}

function StatusBanner(props: {
  readyCount: number;
  total: number;
  pendingNames: string[];
  drawDone: boolean;
  loggedIn: boolean;
  hasRevealed: boolean;
  targetName?: string;
}) {
  const { readyCount, total, pendingNames, drawDone, loggedIn, hasRevealed, targetName } = props;
  const pct = total ? Math.round((readyCount / total) * 100) : 0;

  return (
    <section
      aria-label="Estado del sorteo"
      className="clip-panel relative grid shrink-0 gap-3 overflow-hidden bg-ink-2 p-4 sm:grid-cols-[1fr_auto] sm:gap-4 sm:items-center sm:p-6 lg:py-4 short:py-3"
    >
      <div className="stripes absolute inset-0 opacity-30" aria-hidden />
      <div className="relative">
        <p className="font-display text-2xl leading-none sm:text-4xl short:text-3xl">
          <span className="text-gold tabular-nums">{readyCount}</span> de {total} participantes listos
        </p>
        <div
          className="mt-2 h-2 max-w-xl bg-ink-3 sm:mt-3 sm:h-3"
          role="progressbar"
          aria-valuenow={readyCount}
          aria-valuemin={0}
          aria-valuemax={total}
          aria-label="Participantes listos"
        >
          <div
            className="clip-slant-sm h-full bg-gradient-to-r from-blood to-gold transition-[width] duration-700"
            style={{ width: `${pct}%` }}
          />
        </div>
        {/* En móvil la lista de quién falta sobra: los puntos de la plantilla ya lo dicen. */}
        <p className={`mt-2 text-sm text-dim ${drawDone || !pendingNames.length ? "" : "hidden sm:block"}`}>
          {drawDone
            ? "¡El sorteo está hecho! Cada uno descubre a quién regala desde su sesión."
            : pendingNames.length
              ? `Faltan: ${pendingNames.join(", ")}.`
              : "¡Todos listos! El organizador puede lanzar el sorteo."}
        </p>
      </div>

      {drawDone && loggedIn && (
        <Link
          href="/revelar"
          className="clip-slant font-display relative bg-blood px-6 py-3 text-center text-xl sm:px-8 sm:py-4 sm:text-2xl text-paper shadow-[0_0_40px_rgb(255_42_61/0.45)] transition hover:brightness-110"
        >
          {hasRevealed ? `Regalas a ${targetName}` : "Descubrir a quién regalo"}
        </Link>
      )}
    </section>
  );
}

function EventStrip() {
  const date = new Date(event.deliveryAt);
  const when = describeEventDate(event.occasion, date, event.timeZone);
  const where = [event.place, event.budget && `Presupuesto: ${event.budget}`].filter(Boolean).join(" · ");
  return (
    <section
      aria-label="Cuenta atrás para la entrega"
      className="mt-5 shrink-0 border-t border-ink-3 pt-4 sm:mt-10 sm:pt-8 lg:mt-5 lg:pt-4"
    >
      {/* Móvil: dos líneas, fecha y cuenta atrás arriba; sitio y enlace a la tele abajo. */}
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 gap-y-1.5 sm:hidden">
        <p className="font-display text-lg leading-tight first-letter:uppercase">{when}</p>
        <Countdown targetIso={event.deliveryAt} size="sm" />
        <p className="truncate text-xs text-dim">{where}</p>
        <Link href="/entrega" className="text-[0.65rem] uppercase tracking-[0.2em] text-gold">
          Pantalla →
        </Link>
      </div>

      <div className="hidden gap-6 sm:grid md:grid-cols-[auto_1fr] md:items-end">
        <div>
          <p className="text-xs uppercase tracking-[0.35em] text-dim">Entrega de regalos</p>
          <p className="font-display mt-1 text-2xl first-letter:uppercase">{when}</p>
          <p className="mt-1 text-sm text-dim">{where}</p>
        </div>
        <div className="flex flex-wrap items-end gap-6 md:justify-end">
          <Countdown targetIso={event.deliveryAt} />
          <Link
            href="/entrega"
            className="text-xs uppercase tracking-[0.25em] text-gold underline-offset-4 hover:underline"
          >
            Pantalla de entrega →
          </Link>
        </div>
      </div>
    </section>
  );
}

function SelectFallback() {
  return (
    <div
      className="grid gap-4 sm:gap-8 lg:flex lg:min-h-0 lg:flex-1 lg:flex-col lg:gap-5"
      aria-busy="true"
      aria-label="Cargando participantes"
    >
      <div className="clip-panel h-20 shrink-0 animate-pulse bg-ink-2 sm:h-32 lg:h-28" />
      <div className="grid gap-4 sm:gap-6 lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-10">
        <div className="clip-panel h-[clamp(17rem,46svh,26rem)] animate-pulse bg-ink-2 sm:h-[28rem] lg:h-auto" />
        <ul
          className={`grid ${characters.length > 12 ? "grid-cols-7" : "grid-cols-6"} gap-1.5 sm:gap-3 lg:content-start lg:overflow-hidden lg:grid-cols-4`}
        >
          {characters.map((c) => (
            <li key={c.id} className="aspect-[3/4] animate-pulse bg-ink-2" />
          ))}
        </ul>
      </div>
    </div>
  );
}
