"use client"

import { useEffect, useRef, useState } from "react"
import Boton from "@/compartido/ui/Boton"
import { RUTAS, type Ruta } from "./catalogo"

const ITEM_HEIGHT = 80

type Props = {
  abierto: boolean
  titulo: string
  conteo: (rutaId: string) => number
  onConfirmar: (ruta: Ruta) => void
  onCerrar: () => void
}

function vibrar() {
  if (typeof navigator.vibrate === "function") navigator.vibrate(8)
}

export default function SelectorRuta({ abierto, titulo, conteo, onConfirmar, onCerrar }: Props) {
  const [indiceRuta, setIndiceRuta] = useState(0)
  const [busqueda, setBusqueda] = useState("")
  const [arrastrando, setArrastrando] = useState(false)
  const startY = useRef(0)
  const startIndex = useRef(0)
  const dialogoRef = useRef<HTMLDialogElement>(null)

  // showModal() da foco inicial, trampa de foco y cierre con Escape gratis
  useEffect(() => {
    const dialogo = dialogoRef.current
    if (!dialogo) return
    if (abierto && !dialogo.open) dialogo.showModal()
    else if (!abierto && dialogo.open) dialogo.close()
  }, [abierto])

  // Bloquear el scroll del body mientras el selector está abierto
  useEffect(() => {
    if (!abierto) return
    const { overflow, overscrollBehavior } = document.body.style
    document.body.style.overflow = "hidden"
    document.body.style.overscrollBehavior = "none"
    return () => {
      document.body.style.overflow = overflow
      document.body.style.overscrollBehavior = overscrollBehavior
    }
  }, [abierto])

  function cerrar() {
    setBusqueda("")
    onCerrar()
  }

  function onTouchStart(e: React.TouchEvent) {
    setArrastrando(true)
    startY.current = e.touches[0].clientY
    startIndex.current = indiceRuta
  }

  function onTouchMove(e: React.TouchEvent) {
    const delta = startY.current - e.touches[0].clientY
    const nuevo = Math.round(startIndex.current + delta / ITEM_HEIGHT)
    const indice = Math.max(0, Math.min(RUTAS.length - 1, nuevo))
    if (indice === indiceRuta) return
    setIndiceRuta(indice)
    vibrar()
  }

  function onTouchEnd() {
    setArrastrando(false)
  }

  function onCambiarBusqueda(valor: string) {
    const soloNumeros = valor.replace(/[^0-9]/g, "")
    setBusqueda(soloNumeros)
    const encontrada = RUTAS.findIndex((r) => r.id === soloNumeros)
    if (encontrada === -1) return
    setIndiceRuta(encontrada)
    vibrar()
  }

  return (
      <dialog
        ref={dialogoRef}
        className="hoja-picker"
        aria-labelledby="picker-titulo"
        onClose={cerrar}
        onClick={(e) => { if (e.target === dialogoRef.current) cerrar() }}
        style={{ touchAction: "none" }}
      >
        <div style={{ width: "100%", background: "#fff", borderRadius: "28px 28px 0 0", paddingBottom: 40, touchAction: "none" }}>
          <div style={{ width: 44, height: 5, background: "#E4E4E0", borderRadius: 3, margin: "16px auto 20px" }} />

          <p id="picker-titulo" style={{ textAlign: "center", fontSize: 22, color: "#14171A", margin: "0 0 6px", fontWeight: 700, letterSpacing: -0.5 }}>
            {titulo}
          </p>
          <p style={{ textAlign: "center", fontSize: 15, color: "#8B929C", margin: "0 0 16px", fontWeight: 400 }}>
            Deslizá para seleccionar o escribí el número
          </p>

          {/* Buscador numérico */}
          <div style={{ padding: "0 20px 12px" }}>
            <label htmlFor="busqueda-ruta" style={{ position: "absolute", width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden", clip: "rect(0,0,0,0)", whiteSpace: "nowrap", border: 0 }}>
              Buscar ruta por número
            </label>
            <input
              id="busqueda-ruta"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              value={busqueda}
              onChange={(e) => onCambiarBusqueda(e.target.value)}
              placeholder="Escribí el número de ruta"
              style={{
                width: "100%", padding: "14px 16px", borderRadius: 14,
                border: "1.5px solid #E4E4E0", fontSize: 16, textAlign: "center",
                color: "#14171A", outline: "none", boxSizing: "border-box",
              }}
            />
          </div>

            <div style={{ position: "relative", height: ITEM_HEIGHT * 5, overflow: "hidden", userSelect: "none", touchAction: "none" }}>
              <div style={{
                position: "absolute", top: "50%", left: 20, right: 20,
                transform: "translateY(-50%)", height: ITEM_HEIGHT,
                borderTop: "2.5px solid #0E9F6E", borderBottom: "2.5px solid #0E9F6E",
                borderRadius: 14, background: "rgba(14,159,110,0.06)",
                pointerEvents: "none", zIndex: 10,
              }} />

              <div style={{
                position: "absolute", top: 0, left: 0, right: 0, height: ITEM_HEIGHT * 2,
                background: "linear-gradient(to bottom, rgba(255,255,255,1), rgba(255,255,255,0))",
                pointerEvents: "none", zIndex: 5,
              }} />
              <div style={{
                position: "absolute", bottom: 0, left: 0, right: 0, height: ITEM_HEIGHT * 2,
                background: "linear-gradient(to top, rgba(255,255,255,1), rgba(255,255,255,0))",
                pointerEvents: "none", zIndex: 5,
              }} />

              <div
                onTouchStart={onTouchStart}
                onTouchMove={onTouchMove}
                onTouchEnd={onTouchEnd}
                style={{
                  position: "absolute", top: 0, left: 0, right: 0,
                  transform: `translateY(${(2 - indiceRuta) * ITEM_HEIGHT}px)`,
                  transition: arrastrando ? "none" : "transform 0.25s cubic-bezier(0.25, 0.46, 0.45, 0.94)",
                  touchAction: "none",
                }}
              >
                {RUTAS.map((ruta, i) => {
                  const distancia = Math.abs(i - indiceRuta)
                  const activos = conteo(ruta.id)
                  return (
                    <div
                      key={ruta.id}
                      style={{
                        height: ITEM_HEIGHT,
                        display: "flex", alignItems: "center", justifyContent: "center",
                        gap: 10,
                        opacity: distancia === 0 ? 1 : distancia === 1 ? 0.45 : 0.15,
                        transform: `scale(${distancia === 0 ? 1 : distancia === 1 ? 0.85 : 0.7})`,
                        transition: "all 0.25s",
                      }}
                    >
                      <span style={{
                        fontSize: distancia === 0 ? 44 : 20,
                        fontWeight: 700,
                        color: distancia === 0 ? "#0E9F6E" : "#8B929C",
                        letterSpacing: -1,
                        fontVariantNumeric: "tabular-nums",
                        transition: "all 0.25s",
                      }}>
                        {ruta.id}
                      </span>
                      {activos > 0 && distancia === 0 && (
                        <span style={{
                          fontSize: 13, color: "#0E9F6E", fontWeight: 600,
                          background: "rgba(14,159,110,0.1)", padding: "4px 10px", borderRadius: 20
                        }}>
                          {activos} activo{activos > 1 ? "s" : ""}
                        </span>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>

            <div style={{ padding: "16px 20px 0" }}>
              <Boton onClick={() => { setBusqueda(""); onConfirmar(RUTAS[indiceRuta]) }}>Confirmar</Boton>
            </div>
          </div>
      </dialog>
  )
}
