import Link from "next/link";
import { logoutAction } from "@/app/actions";
import { getCharacter } from "@/content/characters";
import { getViewer, type Viewer } from "@/server/session";

export function SessionBar({ viewer }: { viewer: Viewer | null }) {
  if (!viewer) {
    // En móvil ocuparía una línea entera bajo el título: la ficha ya tiene el botón de entrar.
    return <p className="hidden text-xs uppercase tracking-[0.3em] text-dim sm:block">Pulsa tu foto para entrar</p>;
  }
  const me = getCharacter(viewer.characterId);
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm">
      <span className="text-dim">
        {/* En móvil basta el nombre; el texto sigue ahí para lectores de pantalla. */}
        <span className="sr-only sm:not-sr-only">Has entrado como </span>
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
        <button
          type="submit"
          className="text-xs uppercase tracking-wider text-dim underline-offset-4 hover:text-paper hover:underline"
        >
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
