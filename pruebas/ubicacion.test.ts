import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { detectarSistema } from "@/modules/ubicacion/ajustes"
import { buscarPosicion } from "@/modules/ubicacion/buscar"
import { distanciaM, formatearDistancia, masCercano } from "@/modules/ubicacion/distancia"

const aqui = { lat: 12.13, lng: -86.29 }

describe("distancia", () => {
  it("mide en línea recta", () => {
    expect(distanciaM(aqui, aqui)).toBe(0)
    expect(distanciaM(aqui, { ...aqui, lat: 12.14 })).toBeCloseTo(1112, 0)
  })
  it("elige el bus más cercano", () => {
    const lejos = { lat: 12.2, lng: -86.2 }
    const cerca = { lat: 12.14, lng: -86.29 }
    expect(masCercano(aqui, [lejos, cerca])).toBe(cerca)
    expect(masCercano(aqui, [])).toBeNull()
  })
  it("no muestra una precisión que no tiene", () => {
    expect(formatearDistancia(3)).toBe("50 m")
    expect(formatearDistancia(730)).toBe("750 m")
    expect(formatearDistancia(980)).toBe("1.0 km")
    expect(formatearDistancia(3240)).toBe("3.2 km")
  })
})

describe("búsqueda del GPS", () => {
  beforeEach(() => { vi.useFakeTimers() })
  afterEach(() => { vi.useRealTimers() })

  it("reintenta y devuelve la posición", async () => {
    const leer = vi.fn().mockRejectedValueOnce(new Error("sin señal")).mockResolvedValue(aqui)
    const p = buscarPosicion(leer, new AbortController().signal)
    await vi.runAllTimersAsync()
    expect(await p).toEqual(aqui)
    expect(leer).toHaveBeenCalledTimes(2)
  })
  it("se rinde tras tres intentos", async () => {
    const leer = vi.fn().mockRejectedValue(new Error("sin señal"))
    const p = buscarPosicion(leer, new AbortController().signal)
    await vi.runAllTimersAsync()
    expect(await p).toBeNull()
    expect(leer).toHaveBeenCalledTimes(3)
  })
  it("al cancelar termina enseguida aunque el GPS no responda", async () => {
    const control = new AbortController()
    const p = buscarPosicion(() => new Promise(() => {}), control.signal)
    control.abort()
    expect(await p).toBeNull()
  })
  it("al cancelar en la pausa no vuelve a leer", async () => {
    const control = new AbortController()
    const leer = vi.fn().mockRejectedValue(new Error("sin señal"))
    const p = buscarPosicion(leer, control.signal)
    await vi.advanceTimersByTimeAsync(1_000)
    control.abort()
    expect(await p).toBeNull()
    expect(leer).toHaveBeenCalledTimes(1)
  })
})

describe("sistema del teléfono", () => {
  it("distingue Android, iPhone, iPad y computadora", () => {
    const mac = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)"
    expect(detectarSistema("Mozilla/5.0 (Linux; Android 14; K)", 5)).toBe("android")
    expect(detectarSistema("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)", 5)).toBe("ios")
    expect(detectarSistema(mac, 5)).toBe("ios")
    expect(detectarSistema(mac, 0)).toBe("otro")
  })
})
