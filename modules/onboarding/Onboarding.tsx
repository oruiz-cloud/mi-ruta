"use client"

import { useState } from "react"
import Image from "next/image"
import Boton from "@/compartido/ui/Boton"
import PantallaFrame from "@/compartido/ui/PantallaFrame"
import { ACENTO, INK, INK_SUAVE } from "@/compartido/ui/colores"
import { IconoBus, IconoPin, IconoRed, Insignia } from "@/compartido/ui/Iconos"

export default function Onboarding({ onTerminar }: { onTerminar: () => void }) {
  const [indice, setIndice] = useState(0)
  const pasos = [
    { Icono: IconoBus, titulo: "Reportá dónde vas", texto: "Decinos si estás en el bus o esperando uno. Solo toma dos toques." },
    { Icono: IconoPin, titulo: "Ayudá a los demás", texto: "Tu ubicación aparece en el mapa para que otros sepan dónde va el bus." },
    { Icono: IconoRed, titulo: "Todos ganamos", texto: "Mientras más personas reporten, mejor información tenemos todos. Es gratis." },
  ]
  const paso = pasos[indice]
  return (
    <PantallaFrame>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", padding: "28px 32px 40px" }}>
        <Image src="/logo-ink.svg" alt="Mi Ruta" width={72} height={90} style={{ opacity: 0.85 }} loading="eager" />
        <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center" }}>
          <Insignia tamano={116} colorFondo="rgba(14,159,110,0.12)" colorAcento={ACENTO}>
            <paso.Icono size={52} color={ACENTO} strokeWidth={1.75} />
          </Insignia>
          <h1 style={{ fontSize: 27, fontWeight: 700, color: INK, marginBottom: 12, letterSpacing: -0.5 }}>{paso.titulo}</h1>
          <p style={{ fontSize: 16, color: INK_SUAVE, lineHeight: 1.6, marginBottom: 32, maxWidth: 280 }}>{paso.texto}</p>
          <div style={{ display: "flex", gap: 8 }}>
            {pasos.map((_, i) => (
              <div key={i} style={{
                height: 8, borderRadius: 4,
                background: i === indice ? ACENTO : "#E4E4E0",
                width: i === indice ? 28 : 8,
                transition: "all 0.3s"
              }} />
            ))}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {indice < pasos.length - 1 ? (
            <Boton tamano="mediano" onClick={() => setIndice(p => p + 1)}>Siguiente</Boton>
          ) : (
            <Boton tamano="mediano" onClick={onTerminar}>Empezar</Boton>
          )}
          <button onClick={onTerminar} style={{ background: "none", border: "none", color: INK_SUAVE, minHeight: 44, fontSize: 15, cursor: "pointer", padding: "10px" }}>
            Saltar
          </button>
        </div>
      </div>
    </PantallaFrame>
  )
}
