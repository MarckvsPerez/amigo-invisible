import Link from "next/link";
import { Suspense } from "react";
import { characters, getCharacter, toPublicCharacter } from "@/content/characters";
import { RevealStage } from "@/components/RevealStage";
import { HeaderSession } from "@/components/SessionBar";
import { SiteHeader } from "@/components/SiteHeader";
import { getEventStatus, getMyAssignment } from "@/server/services/draw";
import { getAppDb, getViewer } from "@/server/session";

export const metadata = { title: "Descubre a quién regalas" };

export default function RevealPage() {
  return (
    <>
      <SiteHeader>
        <Suspense fallback={null}>
          <HeaderSession />
        </Suspense>
      </SiteHeader>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-16 pt-8 sm:px-6">
        <h1 className="font-display mb-6 text-center text-4xl sm:text-5xl">
          Here comes a new <span className="text-blood">rival</span>
        </h1>
        <Suspense fallback={<p className="text-center text-dim">Cargando…</p>}>
          <RevealContent />
        </Suspense>
      </main>
    </>
  );
}

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <div className="clip-panel mx-auto max-w-xl bg-ink-2 p-8 text-center">
      <p className="text-lg">{children}</p>
      <Link href="/" className="mt-6 inline-block text-sm uppercase tracking-wider text-gold hover:underline">
        Volver al selector
      </Link>
    </div>
  );
}

async function RevealContent() {
  const viewer = await getViewer();
  if (!viewer) return <Notice>Inicia sesión con tu luchador para descubrir a quién regalas.</Notice>;

  const db = await getAppDb();
  const status = await getEventStatus(db);
  if (status.drawStatus !== "done") {
    return <Notice>El sorteo todavía no se ha hecho. ¡Calienta mientras tanto!</Notice>;
  }

  const mine = await getMyAssignment(db, viewer.characterId);
  const me = getCharacter(viewer.characterId);
  if (!mine || !me) return <Notice>No encontramos tu asignación. Habla con el organizador.</Notice>;

  return (
    <RevealStage
      me={toPublicCharacter(me)}
      pool={characters.filter((c) => c.id !== viewer.characterId).map(toPublicCharacter)}
      alreadyRevealedId={mine.revealedAt ? mine.receiverId : null}
    />
  );
}
