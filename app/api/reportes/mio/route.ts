import type { NextRequest } from "next/server"
import { cancelarMiReporte, esquemaModificar, modificarMiReporte, obtenerMiReporte } from "@/modules/reportes/server"
import { ErrorApi, leerJson, manejar, responder, verificarOrigen } from "@/servidor/http"
import { limitar } from "@/servidor/limites"
import { leerSesion } from "@/servidor/sesion"

// El reporte se resuelve siempre desde la cookie: nunca se recibe un id.

export function GET(req: NextRequest) {
  return manejar(async () => {
    const sesion = leerSesion(req)
    if (!sesion) return responder({ reporte: null })
    await limitar("mio", req, sesion)
    return responder({ reporte: await obtenerMiReporte(sesion) })
  })
}

export function PATCH(req: NextRequest) {
  return manejar(async () => {
    verificarOrigen(req)
    const sesion = leerSesion(req)
    if (!sesion) throw new ErrorApi("sin_reporte")
    const accion = await leerJson(req, esquemaModificar)
    await limitar("mio", req, sesion)
    return responder({ reporte: await modificarMiReporte(sesion, accion) })
  })
}

// Sin límite de uso: dejar de compartir la ubicación siempre tiene que funcionar.
export function DELETE(req: NextRequest) {
  return manejar(async () => {
    verificarOrigen(req)
    const sesion = leerSesion(req)
    if (sesion) await cancelarMiReporte(sesion)
    return responder({ reporte: null })
  })
}
