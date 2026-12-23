"use client"

import Boton from "@/compartido/ui/Boton"
import { ACENTO_FUERTE, INK } from "@/compartido/ui/colores"
import { IconoCheck } from "@/compartido/ui/Iconos"
import type { TipoReporte } from "../contrato"

type Props = {
  tipo: TipoReporte | null // del reporte activo; null si no hay
  publicando: TipoReporte | null
  buscandoGps: boolean
  onDejarDeBuscar: () => void
  onReportar: (tipo: TipoReporte) => void
  onCambiarRuta: () => void
  onSubir: () => void
  onCancelar: () => void
}

export default function AccionesReporte({
  tipo, publicando, buscandoGps, onDejarDeBuscar, onReportar, onCambiarRuta, onSubir, onCancelar,
}: Props) {
  return (
    <div style={{ flexShrink: 0, padding: "20px 20px 36px", display: "flex", flexDirection: "column", gap: 12 }}>
      {buscandoGps ? (
        // Reemplaza a las demás acciones: "Cancelar" aquí se confundiría con cancelar el reporte.
        <>
          <p role="status" style={{ margin: 0, padding: "20px 0", textAlign: "center", fontSize: 16, fontWeight: 600, color: INK }}>
            Buscando tu ubicación. Puede tardar un minuto.
          </p>
          <Boton variante="secundaria" tamano="mediano" onClick={onDejarDeBuscar}>
            Dejar de buscar
          </Boton>
        </>
      ) : tipo === "esperando" ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ display: "flex", gap: 12 }}>
            <Boton variante="secundaria" tamano="mediano" flex={1} onClick={onCancelar}>
              Cancelar
            </Boton>
            <Boton variante="primaria" tamano="mediano" flex={1} onClick={onSubir} disabled={publicando !== null}>
              <IconoCheck size={18} color="#fff" strokeWidth={2.5} />
              {publicando !== null ? "Publicando..." : "Ya subí"}
            </Boton>
          </div>
          <button
            onClick={onCambiarRuta}
            style={{ background: "none", border: "none", color: ACENTO_FUERTE, minHeight: 44, fontSize: 15, fontWeight: 600, cursor: "pointer", padding: "8px" }}
          >
            Cambiar ruta
          </button>
        </div>
      ) : tipo === "en_bus" ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <Boton variante="secundaria" tamano="mediano" onClick={onCancelar}>
            Cancelar reporte
          </Boton>
          <button
            onClick={onCambiarRuta}
            style={{ background: "none", border: "none", color: ACENTO_FUERTE, minHeight: 44, fontSize: 15, fontWeight: 600, cursor: "pointer", padding: "8px" }}
          >
            Cambiar ruta
          </button>
        </div>
      ) : (
        <>
          <Boton onClick={() => onReportar("en_bus")} disabled={publicando !== null}>
            {publicando === "en_bus" ? "Publicando..." : "Estoy en el bus"}
          </Boton>
          <Boton variante="contorno" onClick={() => onReportar("esperando")} disabled={publicando !== null}>
            {publicando === "esperando" ? "Publicando..." : "Espero el bus"}
          </Boton>
        </>
      )}
    </div>
  )
}
