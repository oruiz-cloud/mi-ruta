import type { ModificarReporte, TipoReporte } from "./contrato"

const MINUTO = 60_000
export const VIGENCIA_MS = 20 * MINUTO
export const VIGENCIA_MAXIMA_MS = 120 * MINUTO

export type Reporte = {
  id: string
  tipo: TipoReporte
  rutaId: string
  lat: number | null
  lng: number | null
  creadoEn: number
  actualizadoEn: number
  venceEn: number
}

export type Cambios = Partial<Omit<Reporte, "id" | "creadoEn">>

// Cada señal de vida da 20 min más, sin pasar de 2 h desde la creación.
export function calcularVencimiento(creadoEn: number, ahora: number): number {
  return Math.min(ahora + VIGENCIA_MS, creadoEn + VIGENCIA_MAXIMA_MS)
}

// 4 decimales ≈ 11 m: alcanza para ubicar un bus sin precisar a la persona.
export function redondear({ lat, lng }: { lat: number; lng: number }) {
  const r = (n: number) => Math.round(n * 1e4) / 1e4
  return { lat: r(lat), lng: r(lng) }
}

// Devuelve null si la acción no corresponde al estado actual.
export function aplicarAccion(actual: Reporte, accion: ModificarReporte, ahora: number): Cambios | null {
  const venceEn = calcularVencimiento(actual.creadoEn, ahora)
  switch (accion.accion) {
    case "posicion":
      if (actual.tipo !== "en_bus") return null
      return { ...redondear(accion.posicion), actualizadoEn: ahora, venceEn }
    case "subir":
      if (actual.tipo !== "esperando") return null
      return { tipo: "en_bus", ...redondear(accion.posicion), actualizadoEn: ahora, venceEn }
    case "cambiar_ruta":
      return { rutaId: accion.rutaId, venceEn }
    case "renovar":
      return { venceEn }
  }
}
