import { describe, expect, it } from "vitest"
import { aplicarAccion, calcularVencimiento, redondear, type Reporte } from "@/modules/reportes/dominio"

const MIN = 60_000
const posicion = { lat: 12.123456, lng: -86.254321 }
const base: Reporte = {
  id: "x", tipo: "en_bus", rutaId: "101", lat: 12.1, lng: -86.2,
  creadoEn: 0, actualizadoEn: 0, venceEn: 20 * MIN,
}

describe("vencimiento", () => {
  it("da 20 minutos desde la última señal", () => {
    expect(calcularVencimiento(0, 10 * MIN)).toBe(30 * MIN)
  })
  it("nunca pasa de 2 horas desde la creación", () => {
    expect(calcularVencimiento(0, 115 * MIN)).toBe(120 * MIN)
  })
})

describe("acciones", () => {
  it("redondea la posición a 4 decimales", () => {
    expect(redondear(posicion)).toEqual({ lat: 12.1235, lng: -86.2543 })
  })
  it("quien espera no puede publicar posición", () => {
    expect(aplicarAccion({ ...base, tipo: "esperando" }, { accion: "posicion", posicion }, 1)).toBeNull()
  })
  it("subir convierte la espera en viaje, una sola vez", () => {
    const accion = { accion: "subir", posicion } as const
    expect(aplicarAccion({ ...base, tipo: "esperando" }, accion, MIN)).toMatchObject({ tipo: "en_bus", lat: 12.1235 })
    expect(aplicarAccion(base, accion, MIN)).toBeNull()
  })
  it("renovar no finge una posición nueva", () => {
    expect(aplicarAccion(base, { accion: "renovar" }, MIN)).toEqual({ venceEn: 21 * MIN })
  })
})
