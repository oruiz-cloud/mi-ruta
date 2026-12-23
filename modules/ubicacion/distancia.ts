import type { Posicion } from "./limites"

const RADIO_TIERRA_M = 6_371_000
const rad = (g: number) => (g * Math.PI) / 180

// Distancia en línea recta (haversine), no por calle.
export function distanciaM(a: Posicion, b: Posicion): number {
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2
    + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2
  return 2 * RADIO_TIERRA_M * Math.asin(Math.sqrt(h))
}

export function masCercano<T extends Posicion>(desde: Posicion, puntos: T[]): T | null {
  let mejor: T | null = null
  let menor = Infinity
  for (const p of puntos) {
    const d = distanciaM(desde, p)
    if (d < menor) [mejor, menor] = [p, d]
  }
  return mejor
}

export function formatearDistancia(metros: number): string {
  const redondeado = Math.round(metros / 50) * 50
  return redondeado < 1000 ? `${Math.max(50, redondeado)} m` : `${(metros / 1000).toFixed(1)} km`
}
