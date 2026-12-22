import { z } from "zod"
import { buscarRuta } from "@/modules/rutas"
import { dentroDeManagua } from "@/modules/ubicacion"

// --- Entradas de la API ---------------------------------------------------
const rutaId = z.string().max(3).refine((id) => buscarRuta(id) !== undefined)
const posicion = z.strictObject({ lat: z.number(), lng: z.number() }).refine(dentroDeManagua)

export const esquemaCrear = z.discriminatedUnion("tipo", [
  z.strictObject({ tipo: z.literal("en_bus"), rutaId, posicion }),
  // Sin `posicion`: quien espera no comparte dónde está.
  z.strictObject({ tipo: z.literal("esperando"), rutaId }),
])

export const esquemaModificar = z.discriminatedUnion("accion", [
  z.strictObject({ accion: z.literal("posicion"), posicion }),
  z.strictObject({ accion: z.literal("subir"), posicion }),
  z.strictObject({ accion: z.literal("cambiar_ruta"), rutaId }),
  z.strictObject({ accion: z.literal("renovar") }),
])

export type CrearReporte = z.infer<typeof esquemaCrear>
export type ModificarReporte = z.infer<typeof esquemaModificar>
export type TipoReporte = CrearReporte["tipo"]

// --- Salidas de la API ----------------------------------------------------
export type BusPublico = { id: string; rutaId: string; lat: number; lng: number; actualizadoEn: number }

export type Actividad = {
  generadoEn: number // reloj del servidor, para corregir el del teléfono
  buses: BusPublico[]
  conteos: Record<string, number> // reportes activos por ruta
}

export type MiReporte = { id: string; tipo: TipoReporte; rutaId: string; restanteMs: number }
