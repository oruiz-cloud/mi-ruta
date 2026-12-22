"use client"

import Boton from "@/compartido/ui/Boton"
import { IconoReloj } from "@/compartido/ui/Iconos"
import type { TipoReporte } from "../contrato"

type Props = { tipo: TipoReporte; restanteMs: number; onRenovar: () => void }

export default function AvisoVencimiento({ tipo, restanteMs, onRenovar }: Props) {
  return (
    <div style={{
      position: "absolute", bottom: 24, left: 24, right: 24, zIndex: 1000,
      background: "rgba(217,119,6,0.08)", border: "1.5px solid rgba(217,119,6,0.3)", borderRadius: 16,
      padding: "16px", textAlign: "center"
    }}>
      <p style={{
        color: "#7C4A03", fontSize: 15, fontWeight: 600, margin: "0 0 10px",
        display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
      }}>
        <IconoReloj size={18} color="#D97706" strokeWidth={2.25} />
        <span style={{ fontVariantNumeric: "tabular-nums" }}>
          Tu reporte vence en {Math.max(1, Math.ceil(restanteMs / 60000))} min
        </span>
      </p>
      <div style={{ display: "flex", justifyContent: "center" }}>
        <Boton variante="advertencia" tamano="chico" full={false} onClick={onRenovar}>
          {tipo === "en_bus" ? "Sigo en el bus — actualizar" : "Sigo esperando — actualizar"}
        </Boton>
      </div>
    </div>
  )
}
