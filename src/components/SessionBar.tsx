import Link from "next/link";
import { logoutAction } from "@/app/actions";
import { getCharacter } from "@/content/characters";
import { getViewer, type Viewer } from "@/server/session";

export function SessionBar({ viewer }: { viewer: Viewer | null }) {
  if (!viewer) {
    return <p className="text-xs uppercase tracking-[0.3em] text-dim">Pulsa tu luchador para entrar</p>;
  }
  const me = getCharacter(viewer.characterId);
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm">
      <span className="text-dim">
        Jugando como{" "}
        <strong className="font-display text-lg text-paper" style={{ color: me?.color }}>
          {me?.name}
        </strong>
      </span>
      {viewer.isAdmin && (
        <Link
          href="/admin"
          className="clip-slant-sm bg-gold px-3 py-1 text-xs font-bold uppercase tracking-wider text-ink hover:brightness-110"
        >
          Panel admin
        </Link>
      )}
      <form action={logoutAction}>
        <button type="submit" className="text-xs uppercase tracking-wider text-dim underline-offset-4 hover:text-paper hover:underline">
          Cerrar sesión
        </button>
      </form>
    </div>
  );
}

/** Barra de sesión que lee la cookie: va siempre dentro de un <Suspense>. */
export async function HeaderSession() {
  return <SessionBar viewer={await getViewer()} />;
}
