import Link from "next/link";
import { Suspense } from "react";
import { characters } from "@/content/characters";
import { event } from "@/content/event";
import { describeEventDate, isDeliveryOpen } from "@/domain/time";
import { Countdown } from "@/components/Countdown";
import { DeliveryStage } from "@/components/DeliveryStage";
import { HeaderSession } from "@/components/SessionBar";
import { SiteHeader } from "@/components/SiteHeader";
import { serverNow } from "@/server/env";
import { getViewer } from "@/server/session";

export const metadata = { title: "¡A repartir regalos!" };

export default function DeliveryPage() {
  return (
    <>
      <SiteHeader>
        <Suspense fallback={null}>
          <HeaderSession />
        </Suspense>
      </SiteHeader>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-10 sm:px-6">
        <Suspense fallback={<p className="pt-20 text-center text-dim">Cargando…</p>}>
          <DeliveryContent />
        </Suspense>
      </main>
    </>
  );
}

async function DeliveryContent() {
  // Leer la sesión primero hace la ruta dinámica antes de consultar la hora.
  const viewer = await getViewer();
  const deliveryAt = new Date(event.deliveryAt);
  const open = isDeliveryOpen(deliveryAt, serverNow(), event.timeZone);

  if (!open) {
    return (
      <section className="flex min-h-[70vh] flex-col items-center justify-center gap-8 text-center">
        <p className="text-xs uppercase tracking-[0.5em] text-dim">Entrega de regalos · aún cerrada</p>
        <h1 className="font-display text-5xl sm:text-7xl">
          Aún no es <span className="text-gold">el día</span>
        </h1>
        <p className="text-paper/80 first-letter:uppercase">{describeEventDate(event.occasion, deliveryAt, event.timeZone)}</p>
        <Countdown targetIso={event.deliveryAt} size="xl" />
        <Link href="/" className="text-sm uppercase tracking-wider text-gold hover:underline">
          Volver al selector
        </Link>
      </section>
    );
  }

  return (
    <DeliveryStage
      isAdmin={!!viewer?.isAdmin}
      guests={characters.map((c) => ({ name: c.name, color: c.color }))}
    />
  );
}
