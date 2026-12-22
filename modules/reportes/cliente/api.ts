import type { Actividad, CrearReporte, MiReporte, ModificarReporte } from "../contrato"

export class ErrorSolicitud extends Error {
  constructor(readonly status: number) { // 0 = sin respuesta del servidor
    super(`status ${status}`)
  }
}

async function pedir<T>(metodo: string, ruta: string, cuerpo?: unknown): Promise<T> {
  let res: Response
  try {
    res = await fetch(ruta, {
      method: metodo,
      headers: cuerpo === undefined ? undefined : { "Content-Type": "application/json" },
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
      signal: AbortSignal.timeout(10_000),
    })
  } catch {
    throw new ErrorSolicitud(0)
  }
  if (!res.ok) throw new ErrorSolicitud(res.status)
  return res.json()
}

const MIO = "/api/reportes/mio"

export const obtenerActividad = () => pedir<Actividad>("GET", "/api/reportes")
export const obtenerMio = () => pedir<{ reporte: MiReporte | null }>("GET", MIO)
export const crear = (datos: CrearReporte) => pedir<{ reporte: MiReporte }>("POST", "/api/reportes", datos)
export const modificar = (accion: ModificarReporte) => pedir<{ reporte: MiReporte }>("PATCH", MIO, accion)
export const cancelar = () => pedir<{ reporte: null }>("DELETE", MIO)
