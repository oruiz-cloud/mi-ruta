import { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { Cambios, Reporte } from "@/modules/reportes/dominio"

// Se simula solo la base: rutas, sesión, validación, límites y servicio son reales.
const { filas, usos } = vi.hoisted(() => ({
  filas: new Map<string, unknown>(),
  usos: new Map<string, number>(),
}))
const tabla = filas as Map<string, Reporte>

vi.mock("@/modules/reportes/servidor/repositorio", () => ({
  listarVigentes: async (ahora: number) => [...tabla.values()].filter((r) => r.venceEn > ahora),
  buscarPorSesion: async (h: string, ahora: number) => {
    const r = tabla.get(h)
    return r && r.venceEn > ahora ? r : null
  },
  reemplazar: async (h: string, r: Reporte) => void tabla.set(h, r),
  actualizar: async (h: string, previo: Reporte, c: Cambios) => {
    tabla.set(h, { ...previo, ...c })
    return true
  },
  borrar: async (h: string) => void tabla.delete(h),
}))
vi.mock("@/servidor/db", () => ({
  db: () => ({
    rpc: async (_: string, p: { p_clave: string; p_maximo: number }) => {
      const n = (usos.get(p.p_clave) ?? 0) + 1
      usos.set(p.p_clave, n)
      return { data: n <= p.p_maximo, error: null }
    },
  }),
}))

import * as api from "@/app/api/reportes/route"
import * as mio from "@/app/api/reportes/mio/route"

const URL_API = "http://localhost:3000/api/reportes"
const posicion = { lat: 12.13, lng: -86.25 }
const enBus = { tipo: "en_bus", rutaId: "101", posicion }

function pedir(metodo: string, cuerpo?: unknown, { cookie = "", ...cabeceras }: Record<string, string> = {}) {
  return new NextRequest(URL_API, {
    method: metodo,
    headers: {
      host: "localhost:3000", origin: "http://localhost:3000", "content-type": "application/json",
      ...(cookie && { cookie }), ...cabeceras,
    },
    body: cuerpo === undefined ? undefined : typeof cuerpo === "string" ? cuerpo : JSON.stringify(cuerpo),
  })
}

async function crear(cuerpo: unknown = enBus) {
  const res = await api.POST(pedir("POST", cuerpo))
  return { res, cookie: res.headers.get("set-cookie")?.split(";")[0] ?? "" }
}

beforeEach(() => {
  filas.clear()
  usos.clear()
  vi.useRealTimers()
})

describe("crear", () => {
  it("crea la sesión con una cookie protegida y no expone el hash", async () => {
    const { res } = await crear()
    expect(res.status).toBe(201)
    expect(res.headers.get("set-cookie")).toMatch(/HttpOnly/i)
    expect(res.headers.get("set-cookie")).toMatch(/SameSite=strict/i)
    expect(res.headers.get("cache-control")).toContain("no-store")
    expect(Object.keys((await res.json()).reporte).sort()).toEqual(["id", "restanteMs", "rutaId", "tipo"])
  })

  it.each([
    ["ruta fuera del catálogo", { ...enBus, rutaId: "999" }],
    ["posición fuera de Managua", { ...enBus, posicion: { lat: 9.9, lng: -84.1 } }],
    ["en el bus sin posición", { tipo: "en_bus", rutaId: "101" }],
    ["esperando con posición", { ...enBus, tipo: "esperando" }],
    ["campo extra", { ...enBus, id: "otro" }],
    ["JSON roto", "{"],
  ])("rechaza %s", async (_, cuerpo) => {
    expect((await crear(cuerpo)).res.status).toBe(400)
    expect(filas.size).toBe(0)
  })

  it("rechaza origen ajeno o ausente, cuerpo grande y otro content-type", async () => {
    expect((await api.POST(pedir("POST", enBus, { origin: "https://malo.com" }))).status).toBe(403)
    const sinOrigen = pedir("POST", enBus)
    sinOrigen.headers.delete("origin")
    expect((await api.POST(sinOrigen)).status).toBe(403)
    expect((await api.POST(pedir("POST", "x".repeat(3000)))).status).toBe(413)
    expect((await api.POST(pedir("POST", enBus, { "content-type": "text/plain" }))).status).toBe(415)
  })

  it("limita por sesión, y por IP aunque se descarte la cookie", async () => {
    const { cookie } = await crear()
    const estados = []
    for (let i = 0; i < 8; i++) estados.push((await api.POST(pedir("POST", enBus, { cookie }))).status)
    expect(estados.filter((s) => s === 429)).toHaveLength(1)

    let ultimo = 0
    for (let i = 0; i < 150; i++) ultimo = (await crear()).res.status
    expect(ultimo).toBe(429)
    expect((await api.POST(pedir("POST", enBus, { "x-real-ip": "9.9.9.9" }))).status).toBe(201)
  })
})

describe("reporte propio", () => {
  it("se recupera con la cookie, y otra sesión no puede tocarlo", async () => {
    const a = await crear()
    const b = await crear({ tipo: "esperando", rutaId: "102" })
    expect((await (await mio.GET(pedir("GET", undefined, { cookie: a.cookie }))).json()).reporte.rutaId).toBe("101")

    await mio.PATCH(pedir("PATCH", { accion: "cambiar_ruta", rutaId: "110" }, { cookie: b.cookie }))
    await mio.DELETE(pedir("DELETE", undefined, { cookie: b.cookie }))
    expect([...tabla.values()].map((r) => r.rutaId)).toEqual(["101"])
  })

  it("no acepta un id en la modificación", async () => {
    const { cookie } = await crear()
    const res = await mio.PATCH(pedir("PATCH", { accion: "renovar", id: "otro" }, { cookie }))
    expect(res.status).toBe(400)
  })

  it("responde 404 sin sesión o con el reporte vencido", async () => {
    expect((await mio.PATCH(pedir("PATCH", { accion: "renovar" }))).status).toBe(404)
    vi.useFakeTimers({ toFake: ["Date"] })
    const { cookie } = await crear()
    vi.setSystemTime(Date.now() + 21 * 60_000)
    expect((await mio.PATCH(pedir("PATCH", { accion: "renovar" }, { cookie }))).status).toBe(404)
  })

  it("las escrituras exigen el mismo origen", async () => {
    const { cookie } = await crear()
    const malo = { cookie, origin: "https://malo.com" }
    expect((await mio.PATCH(pedir("PATCH", { accion: "renovar" }, malo))).status).toBe(403)
    expect((await mio.DELETE(pedir("DELETE", undefined, malo))).status).toBe(403)
    expect(filas.size).toBe(1)
  })
})

describe("actividad pública", () => {
  it("cuenta a quien espera sin revelar dónde está", async () => {
    await crear()
    await crear({ tipo: "esperando", rutaId: "101" })
    const res = await api.GET(pedir("GET"))
    const datos = await res.json()
    expect(res.headers.get("cache-control")).toContain("s-maxage=5")
    expect(res.headers.get("set-cookie")).toBeNull()
    expect(datos.conteos).toEqual({ "101": 2 })
    expect(datos.buses).toHaveLength(1)
    expect(Object.keys(datos.buses[0]).sort()).toEqual(["actualizadoEn", "id", "lat", "lng", "rutaId"])
  })

  it("rechaza parámetros que saltarían la caché", async () => {
    expect((await api.GET(new NextRequest(`${URL_API}?x=1`))).status).toBe(400)
  })
})
