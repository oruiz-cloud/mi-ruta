"use client"

import Boton from "@/compartido/ui/Boton"
import PantallaFrame from "@/compartido/ui/PantallaFrame"
import { ACENTO, PELIGRO } from "@/compartido/ui/colores"
import { IconoPin, IconoPinBloqueado, Insignia } from "@/compartido/ui/Iconos"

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
  return (
    <PantallaFrame>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "0 32px", textAlign: "center" }}>
        <Insignia tamano={100} colorFondo="rgba(220,38,38,0.1)" colorAcento={PELIGRO}>
          <IconoPinBloqueado size={44} color={PELIGRO} strokeWidth={1.75} />
        </Insignia>
        <h1 style={{ fontSize: 26, fontWeight: 700, color: "#14171A", marginBottom: 12, letterSpacing: -0.5 }}>
          Ubicación bloqueada
        </h1>
        <p style={{ fontSize: 16, color: "#5C6470", lineHeight: 1.6, marginBottom: 40, maxWidth: 280 }}>
          Activá el permiso de ubicación en la configuración de tu navegador y recargá la página.
        </p>
        <Boton onClick={() => window.location.reload()}>Ya lo activé — recargar</Boton>
      </div>
    </PantallaFrame>
  )
}
