"use client"

import { useCallback, useEffect, useEffectEvent, useState } from "react"
import type { Posicion } from "./limites"

const INTENTOS = 3
const PAUSA_MS = 5_000

const aPosicion = (p: GeolocationPosition): Posicion => ({ lat: p.coords.latitude, lng: p.coords.longitude })

function leerGps(): Promise<Posicion> {
  return new Promise((resolver, rechazar) =>
    navigator.geolocation.getCurrentPosition((p) => resolver(aPosicion(p)), rechazar, {
      enableHighAccuracy: true, maximumAge: 10_000, timeout: 15_000,
    }))
}

type Opciones = { seguir: boolean; onPosicion: (p: Posicion) => void }

// La posición se queda en el teléfono: decide qué publicar quien usa este hook.
export function useUbicacion({ seguir, onPosicion }: Opciones) {
  const [permiso, setPermiso] = useState<"pendiente" | "ok" | "denegado">("pendiente")
  const [posicion, setPosicion] = useState<Posicion | null>(null)
  const [error, setError] = useState(false)

  const pedir = useCallback(() => {
    if (!navigator.geolocation) return setPermiso("denegado")
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setPosicion(aPosicion(p))
        setPermiso("ok")
      },
      () => setPermiso("denegado"),
    )
  }, [])

  const activo = seguir && permiso === "ok"

  // Con el seguimiento activo y sin errores, el GPS solo avisa si hay cambios:
  // la última posición es la actual. Pedir otra puede agotar el tiempo estando quieto.
  const actual = activo && !error ? posicion : null

  const obtener = useCallback(async (): Promise<Posicion | null> => {
    if (actual) return actual
    for (let i = 0; i < INTENTOS; i++) {
      if (i > 0) await new Promise((r) => setTimeout(r, PAUSA_MS))
      try {
        const p = await leerGps()
        setPosicion(p)
        return p
      } catch {
        // se reintenta
      }
    }
    return null
  }, [actual])

  const alMoverse = useEffectEvent((p: Posicion) => {
    setError(false)
    setPosicion(p)
    onPosicion(p)
  })

  useEffect(() => {
    if (!activo) return
    const id = navigator.geolocation.watchPosition(
      (p) => alMoverse(aPosicion(p)),
      () => setError(true),
      { enableHighAccuracy: true, maximumAge: 10_000 },
    )
    return () => navigator.geolocation.clearWatch(id)
  }, [activo])

  return { permiso, posicion, error: activo && error, pedir, obtener }
}
