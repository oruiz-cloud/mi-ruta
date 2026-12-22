"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import type { CrearReporte, MiReporte, ModificarReporte } from "../contrato"
import * as api from "./api"

const CLAVE_ANTERIOR = "mi_ruta_reporte_activo"

export type ReporteActivo = Omit<MiReporte, "restanteMs"> & { venceEn: number }

const aActivo = ({ restanteMs, ...r }: MiReporte): ReporteActivo => ({ ...r, venceEn: Date.now() + restanteMs })

function mensajeDe(e: unknown, porDefecto: string): string {
  const status = e instanceof api.ErrorSolicitud ? e.status : 0
  if (status === 429) return "Hiciste muchos cambios seguidos. Esperá unos minutos."
  if (status === 404) return "Tu reporte ya venció. Podés crear otro."
  return porDefecto
}

// El servidor es la fuente de verdad: aquí solo se refleja lo que confirma.
export function useMiReporte() {
  const [reporte, setReporte] = useState<ReporteActivo | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [ahora, setAhora] = useState(() => Date.now())
  // Descarta respuestas viejas: una posición en vuelo no debe revivir un reporte cancelado.
  const version = useRef(0)
  const faltaRecuperar = useRef(false)

  const reflejar = useCallback((r: MiReporte | null) => {
    setReporte(r && aActivo(r))
    setAhora(Date.now())
  }, [])

  const recuperar = useCallback(async () => {
    const v = ++version.current
    try {
      const { reporte } = await api.obtenerMio()
      faltaRecuperar.current = false
      if (v === version.current) reflejar(reporte)
    } catch {
      // Sin red al abrir: se puede usar el mapa igual y se reintenta al volver.
      faltaRecuperar.current = true
    }
  }, [reflejar])

  useEffect(() => {
    localStorage.removeItem(CLAVE_ANTERIOR) // la versión anterior guardaba la ubicación aquí
    // eslint-disable-next-line react-hooks/set-state-in-effect -- el estado cambia tras la respuesta
    void recuperar()
    const alVolverLaRed = () => { if (faltaRecuperar.current) void recuperar() }
    window.addEventListener("online", alVolverLaRed)
    return () => window.removeEventListener("online", alVolverLaRed)
  }, [recuperar])

  // Reloj para el aviso de vencimiento y para cerrar el reporte vencido.
  useEffect(() => {
    if (!reporte) return
    const intervalo = setInterval(() => {
      const t = Date.now()
      setAhora(t)
      if (t >= reporte.venceEn) setReporte(null)
    }, 15_000)
    return () => clearInterval(intervalo)
  }, [reporte])

  const crear = useCallback(async (datos: CrearReporte) => {
    const v = ++version.current
    setError(null)
    try {
      const { reporte } = await api.crear(datos)
      if (v === version.current) reflejar(reporte)
      return true
    } catch (e) {
      setError(mensajeDe(e, "Sin conexión. Tu reporte no está activo."))
      return false
    }
  }, [reflejar])

  const modificar = useCallback(async (accion: ModificarReporte) => {
    const deFondo = accion.accion === "posicion"
    const v = deFondo ? version.current : ++version.current
    if (!deFondo) setError(null)
    try {
      const { reporte } = await api.modificar(accion)
      if (v === version.current) {
        reflejar(reporte)
        if (deFondo) setError(null)
      }
      return true
    } catch (e) {
      if (v !== version.current) return false
      const status = e instanceof api.ErrorSolicitud ? e.status : 0
      if (status === 404) reflejar(null)
      if (status === 409) void recuperar()
      setError(mensajeDe(e, deFondo
        ? "No pudimos compartir tu posición. Revisá tu conexión."
        : "No pudimos guardar el cambio. Revisá tu conexión."))
      return false
    }
  }, [recuperar, reflejar])

  const cancelar = useCallback(async () => {
    ++version.current
    setError(null)
    try {
      await api.cancelar()
      ++version.current
      reflejar(null)
    } catch {
      // No fingir que se canceló: los demás lo siguen viendo.
      setError("No pudimos cancelar: tu reporte sigue visible. Intentá de nuevo.")
    }
  }, [reflejar])

  return {
    reporte,
    restanteMs: reporte ? Math.max(0, reporte.venceEn - ahora) : 0,
    error,
    mostrarError: setError,
    crear,
    modificar,
    cancelar,
  }
}
