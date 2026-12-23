import { useEffect, useEffectEvent, useRef } from "react"
import { AJUSTES_UBICACION_ANDROID } from "../ajustes"

// Abre los ajustes del teléfono y, al volver, comprueba de nuevo sin tocar otro botón.
export function useAjustesUbicacion(alVolver: () => void) {
  const fueAAjustes = useRef(false)

  const revisar = useEffectEvent(() => {
    if (document.visibilityState !== "visible" || !fueAAjustes.current) return
    fueAAjustes.current = false
    alVolver()
  })

  useEffect(() => {
    const escuchar = () => revisar()
    document.addEventListener("visibilitychange", escuchar)
    return () => document.removeEventListener("visibilitychange", escuchar)
  }, [])

  return () => {
    fueAAjustes.current = true
    window.location.href = AJUSTES_UBICACION_ANDROID
  }
}
