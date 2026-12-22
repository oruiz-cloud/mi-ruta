"use client"

import { useEffect, useState } from "react"
import type { Actividad } from "../contrato"
import { VIGENCIA_MS } from "../dominio"
import { obtenerActividad } from "./api"

const INTERVALO_MS = 10_000

type Estado = Pick<Actividad, "buses" | "conteos"> & { recibidoEn: number; ahora: number }

export function useActividad() {
  const [estado, setEstado] = useState<Estado>(() => ({ buses: [], conteos: {}, recibidoEn: 0, ahora: Date.now() }))

  useEffect(() => {
    let vivo = true
    let enCurso = false

    async function consultar() {
      if (enCurso || document.visibilityState !== "visible") return
      enCurso = true
      try {
        const a = await obtenerActividad()
        if (!vivo) return
        const ahora = Date.now()
        const desfase = ahora - a.generadoEn // el reloj del teléfono puede estar mal
        setEstado({
          buses: a.buses.map((b) => ({ ...b, actualizadoEn: b.actualizadoEn + desfase })),
          conteos: a.conteos,
          recibidoEn: ahora,
          ahora,
        })
      } catch {
        // Sin red se conserva lo último, que envejece con `ahora`.
        if (vivo) setEstado((e) => ({ ...e, ahora: Date.now() }))
      } finally {
        enCurso = false
      }
    }

    void consultar()
    const intervalo = setInterval(consultar, INTERVALO_MS)
    document.addEventListener("visibilitychange", consultar)
    return () => {
      vivo = false
      clearInterval(intervalo)
      document.removeEventListener("visibilitychange", consultar)
    }
  }, [])

  const { ahora } = estado
  const vigente = ahora - estado.recibidoEn < VIGENCIA_MS
  return {
    ahora,
    buses: vigente ? estado.buses.filter((b) => ahora - b.actualizadoEn < VIGENCIA_MS) : [],
    conteo: (rutaId: string) => (vigente ? estado.conteos[rutaId] ?? 0 : 0),
  }
}
