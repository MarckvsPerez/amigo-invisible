/**
 * Datos de la celebración.
 */
export const event = {
  name: "Amigo Invisible 2026",
  /**
   * Fecha y hora de la entrega, con desplazamiento horario explícito. La hora (14:00) solo
   * se usa para la cuenta atrás; en la web se muestra el día, no la hora.
   */
  deliveryAt: "2027-01-10T14:00:00+01:00",
  /** Qué es la quedada; precede a la fecha: «Comida · domingo 10 de enero». Deja "" para ocultarlo. */
  occasion: "Comida",
  /** Zona horaria del evento: decide qué día se habilita /entrega. */
  timeZone: "Europe/Madrid",
  /** Texto libre; deja "" para ocultarlo. */
  budget: "20 €",
  place: "Callejón",
  /**
   * Parejas que no pueden tocarse entre sí (en ningún sentido), por ejemplo parejas.
   * Usa los `id` de `characters.ts`.
   */
  exclusions: [] as Array<[string, string]>,
} as const;
