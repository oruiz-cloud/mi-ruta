"use client"

import { useEffect } from "react"
import { MapContainer, TileLayer, CircleMarker, Popup, useMap, useMapEvents } from "react-leaflet"
import L from "leaflet"
import "leaflet/dist/leaflet.css"
import { Reporte } from "@/types"
import { COLOR, DURACION, prefiereMenosMovimiento } from "@/lib/tokens"

type Props = {
  reportes: Reporte[]
  rutaSeleccionadaId: string | null
  miPosicion: { lat: number; lng: number } | null
  reporteActivo: Reporte | null
  /** Si es true, el mapa acompaña la posición propia cada vez que cambia. */
  seguir: boolean
  /** Se llama cuando la persona arrastra el mapa (deja de seguir). */
  onDejarDeSeguir: () => void
  /** Cambia cada vez que se toca el FAB "Centrar"; dispara un vuelo hacia la posición propia. */
  centrarToken: number
}

const MANAGUA = { lat: 12.1328, lng: -86.2904 }
const ZOOM_CALLE = 15

// Límites aproximados del área metropolitana de Managua (evita alejar el mapa fuera de la ciudad).
const LIMITES_MANAGUA: [[number, number], [number, number]] = [
  [11.98, -86.45], // esquina suroeste
  [12.28, -86.10], // esquina noreste
]

function haceCuanto(timestamp: number) {
  const minutos = Math.round((Date.now() - timestamp) / 60000)
  return minutos < 1 ? "Hace un momento" : `Hace ${minutos} min`
}

// Movimiento de cámara al estilo de Android Maps: el mapa sigue tu posición hasta que lo
// arrastrás; después no se mueve solo y el FAB lo devuelve con un vuelo (design.md §8).
function CamaraMapa({ pos, seguir, onDejarDeSeguir, centrarToken }: {
  pos: { lat: number; lng: number } | null
  seguir: boolean
  onDejarDeSeguir: () => void
  centrarToken: number
}) {
  const map = useMap()
  useMapEvents({ dragstart: onDejarDeSeguir })

  useEffect(() => {
    if (pos && seguir) {
      map.panTo([pos.lat, pos.lng], { animate: !prefiereMenosMovimiento(), duration: DURACION.media2 / 1000 })
    }
  }, [pos, seguir, map])

  useEffect(() => {
    if (!pos || centrarToken === 0) return
    const destino: [number, number] = [pos.lat, pos.lng]
    const zoom = Math.max(map.getZoom(), ZOOM_CALLE)
    if (prefiereMenosMovimiento()) map.setView(destino, zoom)
    else map.flyTo(destino, zoom, { duration: DURACION.media4 / 1000 })
    // Solo reacciona al toque del FAB, no a cada cambio de posición.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [centrarToken, map])

  return null
}

export default function MapaLeaflet({
  reportes, rutaSeleccionadaId, miPosicion, reporteActivo, seguir, onDejarDeSeguir, centrarToken,
}: Props) {
  useEffect(() => {
    delete (L.Icon.Default.prototype as { _getIconUrl?: unknown })._getIconUrl
    L.Icon.Default.mergeOptions({
      iconRetinaUrl: "/leaflet/marker-icon-2x.png",
      iconUrl: "/leaflet/marker-icon.png",
      shadowUrl: "/leaflet/marker-shadow.png",
    })
  }, [])

  const centro = miPosicion ?? MANAGUA

  // Separar reportes en dos grupos: la ruta que elegiste (protagonista, con su color)
  // y todo lo demás (gris, contexto de fondo). Se excluye tu propio reporte de ambos grupos.
  const esMiRuta = (r: Reporte) =>
    r.tipo === "en_bus" && rutaSeleccionadaId !== null && r.rutaId === rutaSeleccionadaId

  const reportesRuta = reportes.filter((r) => r.id !== reporteActivo?.id && esMiRuta(r))
  const reportesGrises = reportes.filter((r) => r.id !== reporteActivo?.id && !esMiRuta(r))

  return (
    <MapContainer
      center={[centro.lat, centro.lng]}
      zoom={ZOOM_CALLE}
      minZoom={11} // evita alejar tanto el zoom que se vea todo el país
      maxBounds={LIMITES_MANAGUA}
      maxBoundsViscosity={1.0} // límite firme, no se puede arrastrar más allá
      style={{ height: "100%", width: "100%" }}
      zoomControl={false}
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution="© OpenStreetMap"
      />
      <CamaraMapa pos={miPosicion} seguir={seguir} onDejarDeSeguir={onDejarDeSeguir} centrarToken={centrarToken} />

      {/* Marcador de posición propia */}
      {miPosicion && (
        <CircleMarker
          center={[miPosicion.lat, miPosicion.lng]}
          radius={8}
          pathOptions={{ color: COLOR.superficie, fillColor: COLOR.primario, fillOpacity: 1, weight: 3 }}
        />
      )}

      {/* Actividad de fondo: otras rutas, en gris, tenue */}
      {reportesGrises.map((r) => {
        const enBus = r.tipo === "en_bus"
        return (
          <CircleMarker
            key={r.id}
            center={[r.lat, r.lng]}
            radius={enBus ? 8 : 6}
            pathOptions={{
              color: COLOR.contorno,
              fillColor: COLOR.contorno,
              fillOpacity: enBus ? 0.5 : 0.35,
              weight: 2,
              className: "marcador-pulso-gris",
            }}
          >
            <Popup>
              <strong>Ruta {r.rutaNombre}</strong><br />
              {enBus ? "En el bus" : "Esperando"}<br />
              {haceCuanto(r.timestamp)}
            </Popup>
          </CircleMarker>
        )
      })}

      {/* Tu ruta elegida: protagonista */}
      {reportesRuta.map((r) => (
        <CircleMarker
          key={r.id}
          center={[r.lat, r.lng]}
          radius={12}
          pathOptions={{
            color: COLOR.superficie,
            fillColor: r.rutaColor,
            fillOpacity: 0.9,
            weight: 2,
            className: "marcador-pulso-ruta",
          }}
        >
          <Popup>
            <strong>{r.rutaNombre}</strong><br />
            En el bus<br />
            {haceCuanto(r.timestamp)}
          </Popup>
        </CircleMarker>
      ))}
    </MapContainer>
  )
}
