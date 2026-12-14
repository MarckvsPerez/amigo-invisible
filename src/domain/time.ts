export type Countdown = {
  totalMs: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  done: boolean;
};

export function getCountdown(target: Date, now: Date): Countdown {
  const totalMs = Math.max(0, target.getTime() - now.getTime());
  const totalSeconds = Math.floor(totalMs / 1000);
  return {
    totalMs,
    days: Math.floor(totalSeconds / 86_400),
    hours: Math.floor((totalSeconds % 86_400) / 3_600),
    minutes: Math.floor((totalSeconds % 3_600) / 60),
    seconds: totalSeconds % 60,
    done: totalMs === 0,
  };
}

/** Fecha civil (YYYY-MM-DD) de un instante en una zona horaria. */
export function calendarDate(instant: Date, timeZone: string): string {
  // en-CA formatea como YYYY-MM-DD
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(instant);
}

/** True a partir de las 00:00 del día del evento en su zona horaria. */
export function isDeliveryOpen(deliveryAt: Date, now: Date, timeZone: string): boolean {
  return calendarDate(now, timeZone) >= calendarDate(deliveryAt, timeZone);
}

/** Día del evento sin hora, en minúsculas: «domingo 3 de enero». */
export function formatEventDay(instant: Date, timeZone: string): string {
  const part = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("es-ES", { timeZone, ...options }).format(instant);
  return `${part({ weekday: "long" })} ${part({ day: "numeric" })} de ${part({ month: "long" })}`;
}

/** Texto de la fecha para mostrar: «Comida · domingo 3 de enero» (o solo el día si no hay ocasión). */
export function describeEventDate(occasion: string, instant: Date, timeZone: string): string {
  return [occasion, formatEventDay(instant, timeZone)].filter(Boolean).join(" · ");
}
