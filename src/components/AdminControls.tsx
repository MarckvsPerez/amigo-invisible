"use client";

import { useActionState, useState } from "react";
import { drawAction, rotateCodeAction, type AdminState, type RotateState } from "@/app/actions";

export function DrawButton({ enabled }: { enabled: boolean }) {
  const [state, action, pending] = useActionState<AdminState>(drawAction, { status: "idle" });
  const [armed, setArmed] = useState(false);

  return (
    <div className="grid gap-3">
      {!armed ? (
        <button
          type="button"
          disabled={!enabled}
          onClick={() => setArmed(true)}
          className="clip-slant font-display bg-blood px-8 py-4 text-2xl text-paper transition hover:brightness-110 disabled:cursor-not-allowed disabled:bg-ink-3 disabled:text-dim"
        >
          Generar sorteo
        </button>
      ) : (
        <form action={action} className="flex flex-wrap items-center gap-3">
          <p className="text-sm text-gold">El sorteo no se puede deshacer. ¿Seguro?</p>
          <button
            type="submit"
            disabled={pending}
            className="clip-slant-sm font-display bg-blood px-6 py-3 text-xl text-paper hover:brightness-110 disabled:opacity-60"
          >
            {pending ? "Sorteando…" : "Sí, ¡que empiece!"}
          </button>
          <button
            type="button"
            onClick={() => setArmed(false)}
            className="text-xs uppercase tracking-wider text-dim hover:text-paper"
          >
            Cancelar
          </button>
        </form>
      )}
      {state.status !== "idle" && (
        <p role={state.status === "error" ? "alert" : "status"} className={state.status === "error" ? "text-blood" : "text-ok"}>
          {state.message}
        </p>
      )}
    </div>
  );
}

export function RotateCodeButton({ characterId, name, hasCode }: { characterId: string; name: string; hasCode: boolean }) {
  const [state, action, pending] = useActionState<RotateState, FormData>(rotateCodeAction, { status: "idle" });
  const [armed, setArmed] = useState(false);

  if (state.status === "ok") {
    return (
      <div className="grid gap-1" role="status">
        <span className="text-[0.65rem] uppercase tracking-wider text-gold">Nuevo código de {name} (solo se muestra ahora):</span>
        <code className="select-all bg-ink px-3 py-2 font-mono text-base tracking-[0.15em] text-paper" data-testid={`code-${characterId}`}>
          {state.code}
        </code>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="characterId" value={characterId} />
      {hasCode && !armed ? (
        <button
          type="button"
          onClick={() => setArmed(true)}
          className="text-xs uppercase tracking-wider text-dim underline-offset-4 hover:text-paper hover:underline"
        >
          Regenerar código
        </button>
      ) : (
        <>
          {hasCode && <span className="text-xs text-gold">El código actual y sus sesiones dejarán de funcionar.</span>}
          <button
            type="submit"
            disabled={pending}
            className="clip-slant-sm bg-gold px-3 py-1 text-xs font-bold uppercase tracking-wider text-ink disabled:opacity-60"
          >
            {pending ? "Generando…" : hasCode ? "Confirmar" : "Generar código"}
          </button>
          {hasCode && (
            <button type="button" onClick={() => setArmed(false)} className="text-xs text-dim hover:text-paper">
              Cancelar
            </button>
          )}
        </>
      )}
      {state.status === "error" && (
        <span role="alert" className="text-xs text-blood">
          {state.message}
        </span>
      )}
    </form>
  );
}
