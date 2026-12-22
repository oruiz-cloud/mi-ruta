"use client"

import { INK_SUAVE } from "@/compartido/ui/colores"
import type { TipoReporte } from "../contrato"

type Props = { tipo: TipoReporte; rutaNombre: string; sinActividad: boolean }

export default function BarraEstado({ tipo, rutaNombre, sinActividad }: Props) {
  return (
      <div style={{
        position: "absolute", top: 16, left: 68, right: 16, zIndex: 1000,
        background: "rgba(255,255,255,0.96)", backdropFilter: "blur(8px)",
        borderRadius: 14, padding: "12px 16px",
        display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10,
        boxShadow: "0 2px 16px rgba(0,0,0,0.1)"
      }}>
        <span style={{ fontSize: 15, color: "#14171A", fontWeight: 600, display: "flex", alignItems: "center" }}>
          <span style={{
            width: 10, height: 10, borderRadius: "50%",
            backgroundColor: "#0E9F6E",
            animation: "pulso 1.5s ease-in-out infinite",
            marginRight: 10, flexShrink: 0,
          }} />
          {tipo === "en_bus" ? "Viajando en la ruta" : "Esperando la ruta"}&nbsp;{rutaNombre}
        </span>
        {tipo === "esperando" && sinActividad && (
          <span style={{ color: INK_SUAVE, fontSize: 12, fontWeight: 600, background: "#F0F0EE", padding: "4px 10px", borderRadius: 20, flexShrink: 0 }}>
            Sin actividad
          </span>
        )}
      </div>
  )
}
