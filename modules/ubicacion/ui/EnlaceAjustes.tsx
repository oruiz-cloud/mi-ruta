"use client"

import { detectarSistema } from "../ajustes"
import { useAjustesUbicacion } from "./useAjustesUbicacion"

// Para los avisos sobre el mapa. Fuera de Android no se muestra: no hay cómo abrir los ajustes.
export default function EnlaceAjustes({ alVolver }: { alVolver: () => void }) {
  const abrir = useAjustesUbicacion(alVolver)
  if (detectarSistema(navigator.userAgent, navigator.maxTouchPoints) !== "android") return null
  return (
    <button type="button" onClick={abrir} style={{ display: "block", width: "100%", minHeight: 44, background: "none", border: "none", color: "inherit", font: "inherit", textDecoration: "underline", cursor: "pointer" }}>
      Abrir ajustes de ubicación
    </button>
  )
}
