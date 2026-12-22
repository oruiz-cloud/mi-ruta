import type { NextConfig } from "next";
import withSerwistInit from "@serwist/next";

const withSerwist = withSerwistInit({
  swSrc: "app/sw.ts",
  swDest: "public/sw.js",
  cacheOnNavigation: true,
  // Recargar al volver la señal cortaba el seguimiento del bus en pleno viaje.
  reloadOnOnline: false,
  disable: process.env.NODE_ENV === "development",
});

const esDev = process.env.NODE_ENV === "development";
const TILES = "https://*.tile.openstreetmap.org";

// 'unsafe-inline' en scripts: usar nonces obligaría a renderizar cada visita en
// el servidor y rompería el funcionamiento sin conexión de la PWA.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${esDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${TILES}`,
  "font-src 'self'",
  // El service worker descarga los mapas con fetch: también cuenta como conexión.
  `connect-src 'self' ${TILES}${esDev ? " ws:" : ""}`,
  "worker-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const cabeceras = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  // OpenStreetMap exige recibir el origen: no usar "no-referrer".
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "geolocation=(self), camera=(), microphone=(), payment=()" },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  headers: async () => [{ source: "/:path*", headers: cabeceras }],
};

export default withSerwist(nextConfig);