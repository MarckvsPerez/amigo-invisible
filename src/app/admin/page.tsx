import Link from "next/link";
import { Suspense } from "react";
import { characters } from "@/content/characters";
import { event } from "@/content/event";
import { DrawButton, RotateCodeButton } from "@/components/AdminControls";
import { HeaderSession } from "@/components/SessionBar";
import { SiteHeader } from "@/components/SiteHeader";
import { getLinkStatuses } from "@/server/services/auth";
import { getEventStatus, getRevealProgress } from "@/server/services/draw";
import { getAppDb, getViewer } from "@/server/session";

export const metadata = { title: "Panel del organizador" };

export default function AdminPage() {
  return (
    <>
      <SiteHeader>
        <Suspense fallback={null}>
          <HeaderSession />
        </Suspense>
      </SiteHeader>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-16 pt-8 sm:px-6">
        <h1 className="font-display text-5xl">
          Panel del <span className="text-gold">organizador</span>
        </h1>
        <Suspense fallback={<p className="mt-6 text-dim">Cargando…</p>}>
          <AdminContent />
        </Suspense>
      </main>
    </>
  );
}

const dateTime = (d: Date) =>
  new Intl.DateTimeFormat("es-ES", { dateStyle: "medium", timeStyle: "short", timeZone: event.timeZone }).format(d);

async function AdminContent() {
  const viewer = await getViewer();
  if (!viewer?.isAdmin) {
    return (
      <div className="clip-panel mt-8 bg-ink-2 p-8">
        <p className="text-lg">Esta zona es solo para el organizador. Inicia sesión con su luchador.</p>
        <Link href="/" className="mt-4 inline-block text-sm uppercase tracking-wider text-gold hover:underline">
          Volver al selector
        </Link>
      </div>
    );
  }

  const db = await getAppDb();
  const [statuses, status, progress] = await Promise.all([getLinkStatuses(db), getEventStatus(db), getRevealProgress(db)]);
  const byId = new Map(statuses.map((s) => [s.id, s]));
  const readyCount = characters.filter((c) => byId.get(c.id)?.linked).length;
  const allLinked = readyCount === characters.length;
  const drawDone = status.drawStatus === "done";

  return (
    <div className="mt-8 grid gap-8">
      <section aria-labelledby="draw-title" className="clip-panel grid gap-4 bg-ink-2 p-6 sm:p-8">
        <h2 id="draw-title" className="font-display text-3xl">
          Sorteo
        </h2>
        {drawDone ? (
          <div className="grid gap-1">
            <p className="text-ok">✔ Sorteo hecho {status.drawnAt ? `el ${dateTime(status.drawnAt)}` : ""}.</p>
            <p className="text-paper/80">
              {progress.revealed} de {progress.total} han descubierto a quién regalan.
            </p>
          </div>
        ) : (
          <>
            <p className="text-paper/80">
              {allLinked
                ? "Todos los luchadores están vinculados. Puedes lanzar el sorteo."
                : `Faltan ${characters.length - readyCount} por vincularse. El sorteo se habilita cuando estén todos.`}
              {event.exclusions.length > 0 && ` Se respetarán ${event.exclusions.length} exclusiones.`}
            </p>
            <DrawButton enabled={allLinked} />
          </>
        )}
        <p className="text-xs text-dim">
          Este panel nunca muestra quién regala a quién. Cada persona solo ve su propia asignación.
        </p>
      </section>

      <section aria-labelledby="fighters-title" className="clip-panel bg-ink-2 p-6 sm:p-8">
        <h2 id="fighters-title" className="font-display text-3xl">
          Luchadores <span className="text-gold tabular-nums">{readyCount}/{characters.length}</span>
        </h2>
        <ul className="mt-4 divide-y divide-ink-3">
          {characters.map((c) => {
            const s = byId.get(c.id);
            return (
              <li key={c.id} className="grid gap-2 py-3 sm:grid-cols-[1fr_auto] sm:items-center" data-testid={`row-${c.id}`}>
                <div className="flex items-center gap-3">
                  <span className="size-3 rounded-full" style={{ background: c.color }} aria-hidden />
                  <span className="font-display text-2xl">{c.name}</span>
                  <span className={`text-xs uppercase tracking-wider ${s?.linked ? "text-ok" : "text-dim"}`}>
                    {s?.linked ? "Vinculado" : "Pendiente"}
                  </span>
                  {!s?.hasCode && <span className="text-xs uppercase tracking-wider text-blood">Sin código</span>}
                </div>
                <RotateCodeButton characterId={c.id} name={c.name} hasCode={!!s?.hasCode} />
              </li>
            );
          })}
        </ul>
        <p className="mt-4 text-xs text-dim">
          Envía cada código por privado. Compartir un código es compartir el acceso a ese luchador.
        </p>
      </section>

      <section aria-labelledby="delivery-title" className="clip-panel grid gap-3 bg-ink-2 p-6 sm:p-8">
        <h2 id="delivery-title" className="font-display text-3xl">
          Entrega
        </h2>
        <p className="text-paper/80">
          El día del evento, abre la pantalla de entrega en la tele, inicia sesión allí con tu luchador y pulsa «¡A
          repartir!».
          {status.deliveryStartedAt && ` Última señal: ${dateTime(status.deliveryStartedAt)}.`}
        </p>
        <Link href="/entrega" className="text-sm uppercase tracking-wider text-gold hover:underline">
          Abrir pantalla de entrega →
        </Link>
      </section>
    </div>
  );
}
