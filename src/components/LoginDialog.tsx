"use client";

import { useActionState, useEffect, useRef } from "react";
import { loginAction, type LoginState } from "@/app/actions";
import type { PublicCharacter } from "@/content/characters";

export function LoginDialog({
  character,
  open,
  onClose,
}: {
  character: PublicCharacter;
  open: boolean;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [state, action, pending] = useActionState<LoginState, FormData>(loginAction, { status: "idle" });

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    if (state.status === "ok") onClose();
  }, [state, onClose]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="login-title"
      className="m-auto w-[min(92vw,26rem)] bg-transparent p-0 text-paper backdrop:bg-ink/80 backdrop:backdrop-blur-sm"
      style={{ ["--accent" as string]: character.color }}
    >
      <form action={action} className="clip-panel relative border-l-4 border-[var(--accent)] bg-ink-3 p-6 sm:p-8">
        <div className="stripes absolute inset-0 opacity-40" aria-hidden />
        <div className="relative">
          <p className="text-xs uppercase tracking-[0.35em] text-dim">Entra con tu código</p>
          <h2 id="login-title" className="font-display mt-1 text-4xl leading-none">
            {character.name}
          </h2>
          {character.nickname && <p className="mt-1 text-sm text-[var(--accent)]">{character.nickname}</p>}

          <input type="hidden" name="characterId" value={character.id} />
          <label htmlFor="code" className="mt-6 block text-xs uppercase tracking-[0.25em] text-dim">
            Tu código personal
          </label>
          <input
            id="code"
            name="code"
            required
            autoFocus
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            placeholder="XXXX-XXXX-XXXX-XXXX"
            className="mt-2 w-full border-2 border-ink bg-ink px-4 py-3 font-mono text-lg tracking-[0.15em] uppercase text-paper placeholder:text-dim/50 focus:border-[var(--accent)] focus:outline-none"
            aria-invalid={state.status === "error"}
            aria-describedby="code-help"
          />
          <p id="code-help" className="mt-2 text-xs text-dim">
            Te lo ha mandado el organizador por privado. Sirve en cualquier dispositivo.
          </p>

          {state.status === "error" && (
            <p role="alert" className="mt-3 border-l-2 border-blood bg-blood/10 px-3 py-2 text-sm text-blood">
              {state.message}
            </p>
          )}

          <div className="mt-6 flex gap-3">
            <button
              type="submit"
              disabled={pending}
              className="clip-slant-sm font-display flex-1 bg-[var(--accent)] px-5 py-3 text-xl text-ink transition hover:brightness-110 disabled:opacity-60"
            >
              {pending ? "Comprobando…" : "¡Entrar!"}
            </button>
            <button
              type="button"
              onClick={() => ref.current?.close()}
              className="clip-slant-sm px-4 py-3 text-sm uppercase tracking-widest text-dim hover:text-paper"
            >
              Cancelar
            </button>
          </div>
        </div>
      </form>
    </dialog>
  );
}
