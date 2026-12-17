import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";

const geist = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Mi Ruta",
  description: "Sabé dónde está tu bus, en tiempo real.",
};

// viewport-fit=cover deja que la app use toda la pantalla; los bordes seguros se
// respetan con env(safe-area-inset-*) en cada pantalla (design.md §2).
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0B6E4F", // color primary de design.md
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={`${geist.variable} h-full antialiased`}>
      <head>
        <link rel="manifest" href="/manifest.json" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="Mi Ruta" />
        <link rel="apple-touch-icon" href="/icono-solid.svg" />
      </head>
      <body className="h-full">{children}</body>
    </html>
  );
}