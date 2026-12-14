import Link from "next/link";
import { event } from "@/content/event";

/** Cabecera estática (forma parte del shell prerenderizado). */
export function SiteHeader({ children }: { children?: React.ReactNode }) {
  return (
    <header className="mx-auto flex w-full max-w-7xl flex-wrap items-center gap-x-6 gap-y-3 px-4 pt-5 sm:px-6">
      <Link href="/" className="group flex items-baseline gap-2" aria-label={`${event.name}, inicio`}>
        <span className="font-display text-3xl leading-none sm:text-4xl">
          Amigo <span className="text-blood">Invisible</span>
        </span>
        <span className="font-display text-outline text-2xl leading-none text-gold sm:text-3xl">
          {event.name.match(/\d{4}/)?.[0] ?? ""}
        </span>
      </Link>
      <div className="ml-auto flex min-h-10 items-center">{children}</div>
    </header>
  );
}
