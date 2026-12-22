import "server-only"
import { NextResponse, type NextRequest } from "next/server"
import type { z } from "zod"

const MAX_CUERPO = 2048

const ESTADOS = {
  solicitud_invalida: 400,
  origen_no_permitido: 403,
  sin_reporte: 404,
  accion_no_permitida: 409,
  cuerpo_muy_grande: 413,
  tipo_no_soportado: 415,
  demasiadas_solicitudes: 429,
} as const

export type CodigoError = keyof typeof ESTADOS

export class ErrorApi extends Error {
  constructor(readonly codigo: CodigoError) {
    super(codigo)
  }
}

export function responder(datos: unknown, status = 200) {
  return NextResponse.json(datos, { status, headers: { "Cache-Control": "private, no-store" } })
}

// Traduce errores a respuestas sin filtrar detalles internos.
export async function manejar(accion: () => Promise<NextResponse>): Promise<NextResponse> {
  try {
    return await accion()
  } catch (e) {
    if (e instanceof ErrorApi) return responder({ error: e.codigo }, ESTADOS[e.codigo])
    // Solo el mensaje: nunca cuerpo, cookies ni coordenadas.
    console.error("[api]", e instanceof Error ? e.message : "error desconocido")
    return responder({ error: "error_interno" }, 500)
  }
}

// Defensa CSRF: toda escritura debe venir de nuestra propia página.
export function verificarOrigen(req: NextRequest) {
  const origen = req.headers.get("origin")
  const host = req.headers.get("host")
  if (!origen || !host || !URL.canParse(origen) || new URL(origen).host !== host) {
    throw new ErrorApi("origen_no_permitido")
  }
}

export async function leerJson<T extends z.ZodType>(req: NextRequest, esquema: T): Promise<z.infer<T>> {
  const tipo = req.headers.get("content-type")?.split(";")[0].trim().toLowerCase()
  if (tipo !== "application/json") throw new ErrorApi("tipo_no_soportado")

  // Se cuenta lo leído: Content-Length puede faltar o mentir.
  const partes: Uint8Array[] = []
  let total = 0
  const lector = req.body?.getReader()
  while (lector) {
    const { done, value } = await lector.read()
    if (done) break
    total += value.byteLength
    if (total > MAX_CUERPO) {
      await lector.cancel()
      throw new ErrorApi("cuerpo_muy_grande")
    }
    partes.push(value)
  }

  let json: unknown
  try {
    json = JSON.parse(Buffer.concat(partes).toString("utf8"))
  } catch {
    throw new ErrorApi("solicitud_invalida")
  }
  const r = esquema.safeParse(json)
  if (!r.success) throw new ErrorApi("solicitud_invalida")
  return r.data
}
