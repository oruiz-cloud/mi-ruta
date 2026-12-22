"use client"

import { useEffect } from "react"
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from "react-leaflet"
import "leaflet/dist/leaflet.css"
import { CENTRO_MANAGUA, LIMITES_MANAGUA, type Posicion } from "@/modules/ubicacion"

export type MarcadorBus = Posicion & {
  id: string
  rutaNombre: string
  color: string
  actualizadoEn: number
}

type Props = {
  buses: MarcadorBus[]
  miPosicion: Posicion | null
  ahora: number
}

const LIMITES_MAPA: [[number, number], [number, number]] = [
  [LIMITES_MANAGUA.sur, LIMITES_MANAGUA.oeste],
  [LIMITES_MANAGUA.norte, LIMITES_MANAGUA.este],
]

function CentrarMapa({ pos }: { pos: Posicion | null }) {
  const map = useMap()
  useEffect(() => {
    if (pos) map.setView([pos.lat, pos.lng], 15)
  }, [pos, map])
  return null
}

export default function MapaLeaflet({ buses, miPosicion, ahora }: Props) {
  const centro = miPosicion ?? CENTRO_MANAGUA

  return (
    <>
      <MapContainer
        center={[centro.lat, centro.lng]}
        zoom={15}
        minZoom={11} // evita alejar tanto el zoom que se vea todo el país
        maxBounds={LIMITES_MAPA}
        maxBoundsViscosity={1.0} // límite firme, no se puede arrastrar más allá
        style={{ height: "100%", width: "100%" }}
        zoomControl={false}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution="© OpenStreetMap"
        />
        <CentrarMapa pos={miPosicion} />

        {miPosicion && (
          <CircleMarker
            center={[miPosicion.lat, miPosicion.lng]}
            radius={8}
            pathOptions={{ color: "#fff", fillColor: "#0E9F6E", fillOpacity: 1, weight: 2 }}
          />
        )}

        {buses.map((bus) => (
          <CircleMarker
            key={bus.id}
            center={[bus.lat, bus.lng]}
            radius={10}
            className="marcador-pulso" // en pathOptions no se aplica
            pathOptions={{
              color: bus.color,
              fillColor: bus.color,
              fillOpacity: 0.85,
              weight: 1,
            }}
          >
            <Popup>
              <strong>{bus.rutaNombre}</strong><br />
              En el bus<br />
              Hace {Math.max(0, Math.round((ahora - bus.actualizadoEn) / 60000))} min
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>

      <style>{`
        .marcador-pulso {
          animation: pulsoMarcador 1.6s ease-in-out infinite;
        }
        @keyframes pulsoMarcador {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.6; }
        }
      `}</style>
    </>
  )
}
