"use client"

import { useEffect, useRef, useState } from "react"
import Boton from "@/compartido/ui/Boton"
import { INK, INK_SUAVE } from "@/compartido/ui/colores"
import { buscarRuta, type Ruta } from "./catalogo"
import { elegirAlBuscar, filtrarRutas } from "./seleccion"

const CLAVE_ULTIMA = "mi_ruta_ultima_ruta"

type Props = {
  abierto: boolean
  titulo: string
  rutaActual: string | null // al cambiar de ruta: la que ya tiene el reporte
  conteo: (rutaId: string) => number
  onConfirmar: (ruta: Ruta) => void
  onCerrar: () => void
}

export default function SelectorRuta({ abierto, onCerrar, ...resto }: Props) {
  const dialogoRef = useRef<HTMLDialogElement>(null)

  // showModal() da trampa de foco y cierre con Escape gratis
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

  return (
    <dialog
      ref={dialogoRef}
      className="hoja-picker"
      aria-labelledby="picker-titulo"
      onClose={onCerrar}
      onClick={(e) => { if (e.target === dialogoRef.current) onCerrar() }}
    >
      {/* Se monta al abrir: cada vez empieza sin búsqueda y con la última ruta */}
      {abierto && <Contenido {...resto} />}
    </dialog>
  )
}

function Contenido({ titulo, rutaActual, conteo, onConfirmar }: Omit<Props, "abierto" | "onCerrar">) {
  const [busqueda, setBusqueda] = useState("")
  const [elegida, setElegida] = useState<string | null>(
    () => rutaActual ?? buscarRuta(localStorage.getItem(CLAVE_ULTIMA) ?? "")?.id ?? null,
  )
  const tituloRef = useRef<HTMLHeadingElement>(null)
  const listaRef = useRef<HTMLDivElement>(null)
  const visibles = filtrarRutas(busqueda)
  const ruta = elegida ? buscarRuta(elegida) : undefined
  const puedeConfirmar = ruta !== undefined && ruta.id !== rutaActual

  // El foco va al título y no al buscador, para que el teclado no tape las rutas.
  useEffect(() => {
    tituloRef.current?.focus()
    listaRef.current?.querySelector("input:checked")?.scrollIntoView({ block: "center" })
  }, [])

  function buscar(valor: string) {
    const numero = valor.replace(/[^0-9]/g, "").slice(0, 3)
    setBusqueda(numero)
    setElegida(elegirAlBuscar(numero, elegida))
  }

  function confirmar(e: React.FormEvent) {
    e.preventDefault()
    if (!ruta || !puedeConfirmar) return
    localStorage.setItem(CLAVE_ULTIMA, ruta.id)
    onConfirmar(ruta)
  }

  return (
    <form className="selector-hoja" onSubmit={confirmar}>
      <div style={{ flexShrink: 0, padding: "20px 20px 12px", textAlign: "center" }}>
        <h2 id="picker-titulo" ref={tituloRef} tabIndex={-1} style={{ fontSize: 22, color: INK, margin: "0 0 12px", fontWeight: 700, letterSpacing: -0.5, outline: "none" }}>
          {titulo}
        </h2>
        <input
          className="selector-busqueda"
          id="busqueda-ruta"
          aria-label="Buscar ruta por número"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          enterKeyHint="done"
          value={busqueda}
          onChange={(e) => buscar(e.target.value)}
          placeholder="Buscá por número"
        />
      </div>

      <div ref={listaRef} className="selector-lista" role="radiogroup" aria-labelledby="picker-titulo">
        {visibles.map((r) => {
          const activos = conteo(r.id)
          return (
            <label key={r.id} className="placa-ruta">
              <input
                type="radio"
                name="ruta"
                value={r.id}
                checked={r.id === elegida}
                onChange={() => setElegida(r.id)}
              />
              <b>{r.id}</b>
              {activos > 0 && <small>{activos} activo{activos > 1 ? "s" : ""}</small>}
            </label>
          )
        })}
      </div>

      <p role="status" style={{ flexShrink: 0, margin: 0, padding: visibles.length === 0 ? "12px 20px 20px" : 0, textAlign: "center", fontSize: 15, color: INK_SUAVE }}>
        {visibles.length === 0 && `No encontramos la ruta ${busqueda}. Revisá el número.`}
      </p>

      <div style={{ flexShrink: 0, padding: "12px 20px 24px", borderTop: "1px solid #E4E4E0" }}>
        <Boton type="submit" tamano="mediano" disabled={!puedeConfirmar}>
          {!ruta ? "Elegí una ruta" : puedeConfirmar ? `Confirmar ruta ${ruta.id}` : `Ya estás en la ruta ${ruta.id}`}
        </Boton>
      </div>
    </form>
  )
}
