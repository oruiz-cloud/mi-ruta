"use client"

import Boton from "@/compartido/ui/Boton"
import PantallaFrame from "@/compartido/ui/PantallaFrame"
import { ACENTO, PELIGRO } from "@/compartido/ui/colores"
import { IconoPin, IconoPinBloqueado, Insignia } from "@/compartido/ui/Iconos"
import { PASOS, detectarSistema } from "../ajustes"
import { useAjustesUbicacion } from "./useAjustesUbicacion"

export function PantallaPedirUbicacion({ onPedir }: { onPedir: () => void }) {
  return (
    <PantallaFrame>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "0 32px", textAlign: "center" }}>
        <Insignia tamano={100} colorFondo="rgba(14,159,110,0.1)" colorAcento={ACENTO}>
          <IconoPin size={44} color={ACENTO} strokeWidth={1.75} />
        </Insignia>
        <h1 style={{ fontSize: 26, fontWeight: 700, color: "#14171A", marginBottom: 12, letterSpacing: -0.5 }}>
          Activá tu ubicación
        </h1>
        <p style={{ fontSize: 16, color: "#5C6470", lineHeight: 1.6, marginBottom: 40, maxWidth: 280 }}>
          Mi Ruta necesita saber dónde estás para mostrarte los buses cercanos en tiempo real.
        </p>
        <Boton onClick={onPedir}>Activar ubicación</Boton>
      </div>
    </PantallaFrame>
  )
}

export function PantallaUbicacionBloqueada() {
  // Esta pantalla solo aparece tras consultar el permiso, ya en el navegador.
  const sistema = detectarSistema(navigator.userAgent, navigator.maxTouchPoints)
  const abrirAjustes = useAjustesUbicacion(() => window.location.reload())

  return (
    <PantallaFrame>
      <div style={{ flex: 1, minHeight: 0, overflowY: "auto", display: "flex", flexDirection: "column", padding: "24px 32px" }}>
        <div style={{ margin: "auto 0", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
          <Insignia tamano={100} colorFondo="rgba(220,38,38,0.1)" colorAcento={PELIGRO}>
            <IconoPinBloqueado size={44} color={PELIGRO} strokeWidth={1.75} />
          </Insignia>
          <h1 style={{ fontSize: 26, fontWeight: 700, color: "#14171A", marginBottom: 12, letterSpacing: -0.5 }}>
            Ubicación bloqueada
          </h1>
          <ol style={{ fontSize: 16, color: "#5C6470", lineHeight: 1.5, margin: "0 0 32px", paddingLeft: 24, maxWidth: 320, textAlign: "left", listStyle: "decimal", display: "flex", flexDirection: "column", gap: 8 }}>
            {PASOS[sistema].map((paso) => <li key={paso}>{paso}</li>)}
          </ol>
          <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: 12 }}>
            {sistema === "android" && <Boton onClick={abrirAjustes}>Abrir ajustes de ubicación</Boton>}
            <Boton variante={sistema === "android" ? "texto" : "primaria"} onClick={() => window.location.reload()}>
              Ya la activé
            </Boton>
          </div>
        </div>
      </div>
    </PantallaFrame>
  )
}
