// Tokens que necesita JavaScript (Leaflet, temporizadores de animación).
// Deben coincidir con design.md y app/globals.css. En el resto de la UI se usan
// las clases de Tailwind generadas por @theme, nunca estos valores a mano.

export const COLOR = {
  primario: "#0B6E4F",
  marca: "#0E9F6E",
  contorno: "#8B929C",
  superficie: "#FFFFFF",
} as const

/** Duraciones de M3 en milisegundos (design.md §8). */
export const DURACION = {
  corta3: 150,
  corta4: 200,
  media1: 250,
  media2: 300,
  media4: 400,
} as const

/** Curvas de M3 para animaciones hechas desde JS. */
export const CURVA = {
  standard: "cubic-bezier(0.2, 0, 0, 1)",
  emphasizedAccelerate: "cubic-bezier(0.3, 0, 0.8, 0.15)",
} as const

/** Alto de una fila del selector de rutas (lista de una línea de M3). */
export const ALTO_FILA = 56

export function prefiereMenosMovimiento(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
}
