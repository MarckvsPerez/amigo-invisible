/**
 * Datos de la celebración. Contenido de EJEMPLO: ajústalo.
 */
export const event = {
  name: "Amigo Invisible 2026",
  /** Fecha y hora de la entrega, con desplazamiento horario explícito. */
  deliveryAt: "2026-12-24T21:00:00+01:00",
  /** Zona horaria del evento: decide qué día se habilita /entrega. */
  timeZone: "Europe/Madrid",
  /** Texto libre; deja "" para ocultarlo. */
  budget: "20 €",
  place: "Casa de Marc",
  /**
   * Parejas que no pueden tocarse entre sí (en ningún sentido), por ejemplo parejas.
   * Usa los `id` de `characters.ts`.
   */
  exclusions: [] as Array<[string, string]>,
} as const;
