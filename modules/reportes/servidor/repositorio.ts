import "server-only"
import { db } from "@/servidor/db"
import type { Cambios, Reporte } from "../dominio"

// Único lugar que conoce la tabla. `sesion_hash` nunca sale de aquí.
const COLUMNAS = "id, tipo, ruta_id, lat, lng, creado_en, actualizado_en, vence_en"
const MAX_FILAS = 1000

type Fila = {
  id: string
  tipo: Reporte["tipo"]
  ruta_id: string
  lat: number | null
  lng: number | null
  creado_en: string
  actualizado_en: string
  vence_en: string
}

const iso = (ms: number) => new Date(ms).toISOString()

function aReporte(f: Fila): Reporte {
  return {
    id: f.id, tipo: f.tipo, rutaId: f.ruta_id, lat: f.lat, lng: f.lng,
    creadoEn: Date.parse(f.creado_en),
    actualizadoEn: Date.parse(f.actualizado_en),
    venceEn: Date.parse(f.vence_en),
  }
}

// Solo el código: el mensaje de Postgres puede incluir los valores de la fila.
function fallar(operacion: string, error: { code: string }): never {
  throw new Error(`reportes.${operacion}: ${error.code}`)
}

export async function listarVigentes(ahora: number): Promise<Reporte[]> {
  const { data, error } = await db().from("mr_reportes").select(COLUMNAS)
    .gt("vence_en", iso(ahora)).order("actualizado_en", { ascending: false }).limit(MAX_FILAS)
    .overrideTypes<Fila[], { merge: false }>()
  if (error) fallar("listar", error)
  return data.map(aReporte)
}

export async function buscarPorSesion(sesionHash: string, ahora: number): Promise<Reporte | null> {
  const { data, error } = await db().from("mr_reportes").select(COLUMNAS)
    .eq("sesion_hash", sesionHash).gt("vence_en", iso(ahora)).maybeSingle()
    .overrideTypes<Fila, { merge: false }>()
  if (error) fallar("buscar", error)
  return data ? aReporte(data) : null
}

// Un reporte por sesión: crear otro reemplaza al anterior en una sola operación.
export async function reemplazar(sesionHash: string, r: Reporte): Promise<void> {
  const { error } = await db().from("mr_reportes").upsert({
    id: r.id, sesion_hash: sesionHash, tipo: r.tipo, ruta_id: r.rutaId, lat: r.lat, lng: r.lng,
    creado_en: iso(r.creadoEn), actualizado_en: iso(r.actualizadoEn), vence_en: iso(r.venceEn),
  }, { onConflict: "sesion_hash" })
  if (error) fallar("reemplazar", error)
}

// Filtra también por id, tipo y vigencia: si algo cambió entre la lectura y la
// escritura, no toca ninguna fila y devuelve false.
export async function actualizar(sesionHash: string, previo: Reporte, c: Cambios, ahora: number): Promise<boolean> {
  const { data, error } = await db().from("mr_reportes").update({
    ...(c.tipo !== undefined && { tipo: c.tipo }),
    ...(c.rutaId !== undefined && { ruta_id: c.rutaId }),
    ...(c.lat !== undefined && { lat: c.lat }),
    ...(c.lng !== undefined && { lng: c.lng }),
    ...(c.actualizadoEn !== undefined && { actualizado_en: iso(c.actualizadoEn) }),
    ...(c.venceEn !== undefined && { vence_en: iso(c.venceEn) }),
  }).eq("sesion_hash", sesionHash).eq("id", previo.id).eq("tipo", previo.tipo).gt("vence_en", iso(ahora)).select("id")
  if (error) fallar("actualizar", error)
  return data.length === 1
}

export async function borrar(sesionHash: string): Promise<void> {
  const { error } = await db().from("mr_reportes").delete().eq("sesion_hash", sesionHash)
  if (error) fallar("borrar", error)
}
