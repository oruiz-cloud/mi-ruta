"use client"

import { useEffect, useState } from "react"
import { createPortal } from "react-dom"
import type { LatLngBounds } from "leaflet"
import { MapContainer, TileLayer, CircleMarker, Popup, useMapEvents } from "react-leaflet"
import "leaflet/dist/leaflet.css"
import { ACENTO_FUERTE } from "@/compartido/ui/colores"
import { IconoBus, IconoCentrar } from "@/compartido/ui/Iconos"
import {
  CENTRO_MANAGUA, LIMITES_MANAGUA, distanciaM, formatearDistancia, masCercano, type Posicion,
} from "@/modules/ubicacion"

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

const ZOOM_CERCA = 15

// Sigue a la persona hasta que mueve el mapa; desde ahí el mapa se queda donde lo dejó.
function Controles({ buses, miPosicion }: Pick<Props, "buses" | "miPosicion">) {
  const [siguiendo, setSiguiendo] = useState(true)
  const [vista, setVista] = useState<LatLngBounds | null>(null)
  const map = useMapEvents({
    dragstart: () => setSiguiendo(false),
    keydown: (e) => { if (e.originalEvent.key.startsWith("Arrow")) setSiguiendo(false) },
    moveend: () => setVista(map.getBounds()),
    resize: () => setVista(map.getBounds()),
  })

  useEffect(() => {
    if (siguiendo && miPosicion) map.panTo([miPosicion.lat, miPosicion.lng])
  }, [siguiendo, miPosicion, map])

  const visible = vista ?? map.getBounds()
  const lejano = buses.some((b) => visible.contains([b.lat, b.lng]))
    ? null
    : masCercano(miPosicion ?? map.getCenter(), buses)

  function centrar() {
    if (!miPosicion) return
    map.setView([miPosicion.lat, miPosicion.lng], Math.max(map.getZoom(), ZOOM_CERCA), { animate: false })
    setSiguiendo(true)
  }

  function verBus(bus: MarcadorBus) {
    setSiguiendo(false)
    const puntos: [number, number][] = [[bus.lat, bus.lng]]
    if (miPosicion) puntos.push([miPosicion.lat, miPosicion.lng])
    // Deja libre la franja de arriba, donde van el estado y estos controles.
    map.fitBounds(puntos, { paddingTopLeft: [32, 128], paddingBottomRight: [32, 32], maxZoom: ZOOM_CERCA })
  }

  return createPortal(
    <div className="mapa-controles">
      {lejano && (
        <button type="button" className="mapa-control" onClick={() => verBus(lejano)}>
          <IconoBus size={20} color={ACENTO_FUERTE} />
          {miPosicion
            ? `Bus más cercano a ${formatearDistancia(distanciaM(miPosicion, lejano))}`
            : "Ver el bus en el mapa"}
        </button>
      )}
      {!siguiendo && miPosicion && (
        <button type="button" className="mapa-control mapa-control-centrar" onClick={centrar} aria-label="Centrar en mi ubicación">
          <IconoCentrar size={22} color={ACENTO_FUERTE} />
        </button>
      )}
    </div>,
    // Fuera del contenedor de Leaflet, para que tocar un botón no mueva el mapa.
    map.getContainer().parentElement!,
  )
}

export default function MapaLeaflet({ buses, miPosicion, ahora }: Props) {
  const centro = miPosicion ?? CENTRO_MANAGUA

  return (
    <>
      <MapContainer
        center={[centro.lat, centro.lng]}
        zoom={ZOOM_CERCA}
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
        <Controles buses={buses} miPosicion={miPosicion} />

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
