import Link from "next/link";
import { Suspense } from "react";
import { characters, getCharacter, toPublicCharacter } from "@/content/characters";
import { event } from "@/content/event";
import { formatEventDate } from "@/domain/time";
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
    <>
      <SiteHeader>
        <Suspense fallback={null}>
          <HeaderSession />
        </Suspense>
      </SiteHeader>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-16 pt-6 sm:px-6">
        <Suspense fallback={<SelectFallback />}>
          <HomeContent />
        </Suspense>
        <EventStrip />
      </main>
    </>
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
    <div className="grid gap-8">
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
      className="clip-panel relative grid gap-4 overflow-hidden bg-ink-2 p-5 sm:grid-cols-[1fr_auto] sm:items-center sm:p-6"
    >
      <div className="stripes absolute inset-0 opacity-30" aria-hidden />
      <div className="relative">
        <p className="font-display text-3xl leading-none sm:text-4xl">
          <span className="text-gold tabular-nums">{readyCount}</span> de {total} luchadores preparados
        </p>
        <div className="mt-3 h-3 max-w-xl bg-ink-3" role="progressbar" aria-valuenow={readyCount} aria-valuemin={0} aria-valuemax={total} aria-label="Luchadores preparados">
          <div className="clip-slant-sm h-full bg-gradient-to-r from-blood to-gold transition-[width] duration-700" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-2 text-sm text-dim">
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
          className="clip-slant font-display relative bg-blood px-8 py-4 text-center text-2xl text-paper shadow-[0_0_40px_rgb(255_42_61/0.45)] transition hover:brightness-110"
        >
          {hasRevealed ? `Tu objetivo: ${targetName}` : "Descubrir a quién regalo"}
        </Link>
      )}
    </section>
  );
}

function EventStrip() {
  const date = new Date(event.deliveryAt);
  return (
    <section
      aria-label="Cuenta atrás para la entrega"
      className="mt-10 grid gap-6 border-t border-ink-3 pt-8 md:grid-cols-[auto_1fr] md:items-end"
    >
      <div>
        <p className="text-xs uppercase tracking-[0.35em] text-dim">Round final · Entrega de regalos</p>
        <p className="font-display mt-1 text-2xl first-letter:uppercase">{formatEventDate(date, event.timeZone)}</p>
        <p className="mt-1 text-sm text-dim">
          {[event.place, event.budget && `Presupuesto: ${event.budget}`].filter(Boolean).join(" · ")}
        </p>
      </div>
      <div className="flex flex-wrap items-end gap-6 md:justify-end">
        <Countdown targetIso={event.deliveryAt} />
        <Link href="/entrega" className="text-xs uppercase tracking-[0.25em] text-gold underline-offset-4 hover:underline">
          Pantalla de entrega →
        </Link>
      </div>
    </section>
  );
}

function SelectFallback() {
  return (
    <div className="grid gap-8" aria-busy="true" aria-label="Cargando luchadores">
      <div className="clip-panel h-32 animate-pulse bg-ink-2" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div className="clip-panel h-[28rem] animate-pulse bg-ink-2" />
        <ul className="grid grid-cols-3 gap-3 md:grid-cols-4 lg:grid-cols-3">
          {characters.map((c) => (
            <li key={c.id} className="aspect-[3/4] animate-pulse bg-ink-2" />
          ))}
        </ul>
      </div>
    </div>
  );
}
