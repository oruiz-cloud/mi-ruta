import "server-only"
import { randomUUID } from "node:crypto"
import { ErrorApi } from "@/servidor/http"
import type { Actividad, CrearReporte, MiReporte, ModificarReporte } from "../contrato"
import { aplicarAccion, calcularVencimiento, redondear, type Reporte } from "../dominio"
import * as repositorio from "./repositorio"

function aMiReporte(r: Reporte, ahora: number): MiReporte {
  return { id: r.id, tipo: r.tipo, rutaId: r.rutaId, restanteMs: Math.max(0, r.venceEn - ahora) }
}

export async function obtenerActividad(): Promise<Actividad> {
  const ahora = Date.now()
  const actividad: Actividad = { generadoEn: ahora, buses: [], conteos: {} }
  for (const r of await repositorio.listarVigentes(ahora)) {
    actividad.conteos[r.rutaId] = (actividad.conteos[r.rutaId] ?? 0) + 1
    if (r.tipo === "en_bus" && r.lat !== null && r.lng !== null) {
      actividad.buses.push({ id: r.id, rutaId: r.rutaId, lat: r.lat, lng: r.lng, actualizadoEn: r.actualizadoEn })
    }
  }
  return actividad
}

export async function obtenerMiReporte(sesionHash: string): Promise<MiReporte | null> {
  const ahora = Date.now()
  const r = await repositorio.buscarPorSesion(sesionHash, ahora)
  return r && aMiReporte(r, ahora)
}

export async function crearReporte(sesionHash: string, datos: CrearReporte): Promise<MiReporte> {
  const ahora = Date.now()
  const posicion = datos.tipo === "en_bus" ? redondear(datos.posicion) : { lat: null, lng: null }
  const r: Reporte = {
    id: randomUUID(), tipo: datos.tipo, rutaId: datos.rutaId, ...posicion,
    creadoEn: ahora, actualizadoEn: ahora, venceEn: calcularVencimiento(ahora, ahora),
  }
  await repositorio.reemplazar(sesionHash, r)
  return aMiReporte(r, ahora)
}

export async function modificarMiReporte(sesionHash: string, accion: ModificarReporte): Promise<MiReporte> {
  const ahora = Date.now()
  const actual = await repositorio.buscarPorSesion(sesionHash, ahora)
  if (!actual) throw new ErrorApi("sin_reporte")
  const cambios = aplicarAccion(actual, accion, ahora)
  if (!cambios) throw new ErrorApi("accion_no_permitida")
  if (!(await repositorio.actualizar(sesionHash, actual, cambios, ahora))) throw new ErrorApi("accion_no_permitida")
  return aMiReporte({ ...actual, ...cambios }, ahora)
}

export async function cancelarMiReporte(sesionHash: string): Promise<void> {
  await repositorio.borrar(sesionHash)
}
