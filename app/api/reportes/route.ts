import { NextResponse, type NextRequest } from "next/server"
import { crearReporte, esquemaCrear, obtenerActividad } from "@/modules/reportes/server"
import { ErrorApi, leerJson, manejar, responder, verificarOrigen } from "@/servidor/http"
import { limitar } from "@/servidor/limites"
import { abrirSesion } from "@/servidor/sesion"

// Actividad pública: igual para todos, por eso la CDN puede compartirla 5 s.
export function GET(req: NextRequest) {
  return manejar(async () => {
    // Un parámetro inventado saltaría la caché y llegaría siempre a la base.
    if (req.nextUrl.search) throw new ErrorApi("solicitud_invalida")
    return NextResponse.json(await obtenerActividad(), {
      headers: { "Cache-Control": "public, max-age=0, s-maxage=5" },
    })
  })
}

export function POST(req: NextRequest) {
  return manejar(async () => {
    verificarOrigen(req)
    const datos = await leerJson(req, esquemaCrear)
    const sesion = abrirSesion(req)
    await limitar("crear", req, sesion.hash)
    return sesion.guardar(responder({ reporte: await crearReporte(sesion.hash, datos) }, 201))
  })
}
