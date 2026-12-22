"use client"

import { useCallback, useEffect, useEffectEvent, useState } from "react"
import type { Posicion } from "./limites"

const INTENTOS = 3
const PAUSA_MS = 5_000
const CLAVE_PERMISO = "mi_ruta_ubicacion_permitida" // solo si hubo permiso, nunca la posición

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
  const [permiso, setPermiso] = useState<"comprobando" | "pendiente" | "ok" | "denegado">("comprobando")
  const [posicion, setPosicion] = useState<Posicion | null>(null)
  const [error, setError] = useState(false)

  const pedir = useCallback(() => {
    if (!navigator.geolocation) return setPermiso("denegado")
    navigator.geolocation.getCurrentPosition(
      (p) => {
        localStorage.setItem(CLAVE_PERMISO, "1")
        setPosicion(aPosicion(p))
        setError(false)
        setPermiso("ok")
      },
      (e) => {
        if (e.code === e.PERMISSION_DENIED) {
          localStorage.removeItem(CLAVE_PERMISO)
          return setPermiso("denegado")
        }
        // Hay permiso pero no señal: se puede usar la app igual.
        setError(true)
        setPermiso("ok")
      },
      { maximumAge: 60_000, timeout: 15_000 },
    )
  }, [])

  // Quien ya dio permiso entra directo al mapa, sin volver a tocar un botón.
  useEffect(() => {
    let vivo = true
    let estado: PermissionStatus | null = null

    function revisar() {
      if (!vivo || !estado) return
      if (estado.state === "granted") {
        setPermiso("ok")
        pedir()
      } else if (estado.state === "denied") setPermiso("denegado")
      // Safari puede responder "prompt" aunque ya se haya permitido antes.
      else if (localStorage.getItem(CLAVE_PERMISO)) pedir()
      else setPermiso("pendiente")
    }

    async function consultar() {
      try {
        estado = await navigator.permissions.query({ name: "geolocation" })
        if (!vivo) return
        estado.addEventListener("change", revisar)
        revisar()
      } catch {
        if (vivo) setPermiso("pendiente") // navegador sin Permissions API
      }
    }

    void consultar()
    return () => {
      vivo = false
      estado?.removeEventListener("change", revisar)
    }
  }, [pedir])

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
        setError(false)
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

  return { permiso, posicion, error, pedir, obtener }
}
