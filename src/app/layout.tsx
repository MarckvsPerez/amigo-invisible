import type { Metadata, Viewport } from "next";
import { Big_Shoulders, Chakra_Petch } from "next/font/google";
import { event } from "@/content/event";
import "./globals.css";

const display = Big_Shoulders({
  variable: "--font-display-face",
  subsets: ["latin"],
  weight: ["700", "800", "900"],
  fallback: ["Impact", "Arial Narrow", "sans-serif"],
  adjustFontFallback: false,
});

const ui = Chakra_Petch({
  variable: "--font-ui-face",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: event.name,
  description: "Busca tu nombre, descubre a quién regalas y prepárate para el reparto.",
  // Web privada del grupo con fotos de personas reales: que no la indexe ningún buscador.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#07070c",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${display.variable} ${ui.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
