"use client"

import { useCallback, useState, useSyncExternalStore } from "react"

const CLAVE = "mi_ruta_onboarding_visto"
const sinSuscripcion = () => () => {}

export function useOnboarding() {
  const guardado = useSyncExternalStore(
    sinSuscripcion,
    () => localStorage.getItem(CLAVE) !== null,
    () => true,
  )
  const [terminado, setTerminado] = useState(false)
  const terminar = useCallback(() => {
    localStorage.setItem(CLAVE, "1")
    setTerminado(true)
  }, [])
  return { visto: guardado || terminado, terminar }
}
