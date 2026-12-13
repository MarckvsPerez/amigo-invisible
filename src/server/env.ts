const DEV_PEPPER = "dev-only-pepper-do-not-use-in-production";

/**
 * Secreto con el que se protegen los códigos. Debe ser el mismo al generar los códigos
 * (`pnpm codes`) y en el servidor; cambiarlo invalida todos los códigos.
 */
export function getCodePepper(): string {
  const pepper = process.env.CODE_PEPPER;
  if (pepper) return pepper;
  if (process.env.NODE_ENV === "production" && process.env.DATABASE_URL) {
    throw new Error("CODE_PEPPER es obligatorio en producción");
  }
  return DEV_PEPPER;
}

/**
 * Hora actual del servidor. `EVENT_NOW_OVERRIDE` (ISO) solo existe para pruebas de la entrega
 * y se ignora si hay `DATABASE_URL` (producción).
 */
export function serverNow(): Date {
  const override = process.env.EVENT_NOW_OVERRIDE;
  if (override && !process.env.DATABASE_URL) {
    const date = new Date(override);
    if (!Number.isNaN(date.getTime())) return date;
  }
  return new Date();
}
