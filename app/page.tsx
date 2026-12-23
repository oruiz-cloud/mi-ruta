"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import BannerFlotante from "@/compartido/ui/BannerFlotante"
import PantallaFrame from "@/compartido/ui/PantallaFrame"
import { ACENTO, ACENTO_FUERTE } from "@/compartido/ui/colores"
import { IconoAlerta, IconoCheck } from "@/compartido/ui/Iconos"
import { Mapa } from "@/modules/mapa"
import { Onboarding, useOnboarding } from "@/modules/onboarding"
import {
  AccionesReporte, AvisoVencimiento, BarraEstado, useActividad, useMiReporte, type TipoReporte,
} from "@/modules/reportes"
import { SelectorRuta, buscarRuta, type Ruta } from "@/modules/rutas"
import {
  EnlaceAjustes, PantallaPedirUbicacion, PantallaUbicacionBloqueada, dentroDeManagua, useUbicacion, type Posicion,
} from "@/modules/ubicacion"

const ENVIO_POSICION_MS = 15_000
const INACTIVIDAD_MS = 30 * 60_000
const AVISO_VENCIMIENTO_MS = 2 * 60_000

const FUERA_DE_AREA = "Estás fuera del área de Managua que cubre Mi Ruta."
const SIN_GPS = "No pudimos obtener tu ubicación. Revisá el GPS."

type Selector = { modo: "nuevo" | "cambiar"; tipo: TipoReporte }

function tituloSelector({ modo, tipo }: Selector) {
  if (modo === "cambiar") return "¿A qué ruta cambiás?"
  return tipo === "en_bus" ? "¿En qué bus vas?" : "¿Qué bus esperás?"
}

export default function Home() {
  const onboarding = useOnboarding()
  const actividad = useActividad()
  const { reporte, restanteMs, error, mostrarError, crear, modificar, cancelar } = useMiReporte()
  const [selector, setSelector] = useState<Selector>({ modo: "nuevo", tipo: "en_bus" })
  const [selectorAbierto, setSelectorAbierto] = useState(false)
  const [publicando, setPublicando] = useState<TipoReporte | null>(null)
  const [confirmacionVisible, setConfirmacionVisible] = useState(false)
  const [buscandoGps, setBuscandoGps] = useState(false)
  const busqueda = useRef<AbortController | null>(null)
  const ultimoToque = useRef(0)
  const ultimoEnvio = useRef(0)

  const ubicacion = useUbicacion({ seguir: reporte !== null, onPosicion: alMoverse })

  useEffect(() => {
    const registrar = () => { ultimoToque.current = Date.now() }
    registrar()
    window.addEventListener("pointerdown", registrar)
    return () => window.removeEventListener("pointerdown", registrar)
  }, [])

  useEffect(() => {
    if (!confirmacionVisible) return
    const t = setTimeout(() => setConfirmacionVisible(false), 2000)
    return () => clearTimeout(t)
  }, [confirmacionVisible])

  // Quien espera ve su posición en el mapa, pero solo se publica la de quien va en el bus.
  function alMoverse(posicion: Posicion) {
    const ahora = Date.now()
    if (ahora - ultimoToque.current > INACTIVIDAD_MS) return void cancelar()
    if (reporte?.tipo !== "en_bus" || ahora - ultimoEnvio.current < ENVIO_POSICION_MS) return
    if (!dentroDeManagua(posicion)) return
    ultimoEnvio.current = ahora
    void modificar({ accion: "posicion", posicion })
  }

  async function posicionParaPublicar(): Promise<Posicion | null> {
    const control = new AbortController()
    busqueda.current = control
    setBuscandoGps(true)
    const posicion = await ubicacion.obtener(control.signal)
    setBuscandoGps(false)
    if (control.signal.aborted) return null // lo decidió la persona: no es un error
    if (posicion && dentroDeManagua(posicion)) return posicion
    mostrarError(posicion ? FUERA_DE_AREA : SIN_GPS)
    return null
  }

  function abrirSelector(s: Selector) {
    setSelector(s)
    setSelectorAbierto(true)
  }

  async function confirmarRuta(ruta: Ruta) {
    setSelectorAbierto(false)
    if (selector.modo === "cambiar") {
      if (await modificar({ accion: "cambiar_ruta", rutaId: ruta.id })) setConfirmacionVisible(true)
      return
    }
    setPublicando(selector.tipo)
    try {
      if (selector.tipo === "esperando") {
        await crear({ tipo: "esperando", rutaId: ruta.id })
        return
      }
      const posicion = await posicionParaPublicar()
      if (posicion && await crear({ tipo: "en_bus", rutaId: ruta.id, posicion })) {
        ultimoEnvio.current = Date.now()
        setConfirmacionVisible(true)
      }
    } finally {
      setPublicando(null)
    }
  }

  async function subirAlBus() {
    setPublicando("en_bus")
    try {
      const posicion = await posicionParaPublicar()
      if (posicion && await modificar({ accion: "subir", posicion })) {
        ultimoEnvio.current = Date.now()
        setConfirmacionVisible(true)
      }
    } finally {
      setPublicando(null)
    }
  }

  if (!onboarding.visto) return <Onboarding onTerminar={onboarding.terminar} />
  if (ubicacion.permiso === "comprobando") return <PantallaFrame>{null}</PantallaFrame>
  if (ubicacion.permiso === "pendiente") return <PantallaPedirUbicacion onPedir={ubicacion.pedir} />
  if (ubicacion.permiso === "denegado") return <PantallaUbicacionBloqueada />

  const buses = reporte?.tipo === "esperando"
    ? actividad.buses.filter((b) => b.rutaId === reporte.rutaId).map((b) => {
      const ruta = buscarRuta(b.rutaId)
      return { ...b, rutaNombre: ruta?.nombre ?? b.rutaId, color: ruta?.color ?? ACENTO }
    })
    : []
  const esErrorDeGps = error === SIN_GPS || (!error && ubicacion.error)
  const mensajeError = error ?? (ubicacion.error ? "No pudimos actualizar tu ubicación. Revisá el GPS." : null)

  return (
    <PantallaFrame>
      <div style={{ flex: 1, position: "relative", minHeight: 0, borderRadius: "0 0 28px 28px", overflow: "hidden", boxShadow: "0 4px 20px rgba(0,0,0,0.08)" }}>
        <Mapa buses={buses} miPosicion={ubicacion.posicion} ahora={actividad.ahora} />

        <div style={{ position: "absolute", top: 16, left: 16, zIndex: 999, pointerEvents: "none", filter: "drop-shadow(0px 2px 8px rgba(0,0,0,0.2))" }}>
          <Image src="/icono.svg" alt="Mi Ruta" width={44} height={44} loading="eager" />
        </div>

        {reporte && (
          <BarraEstado
            tipo={reporte.tipo}
            rutaNombre={buscarRuta(reporte.rutaId)?.nombre ?? reporte.rutaId}
            sinActividad={buses.length === 0}
          />
        )}

        {/* Un solo aviso a la vez: comparten el mismo lugar en pantalla */}
        {confirmacionVisible ? (
          <BannerFlotante variante="exito" animar icono={<IconoCheck size={22} color={ACENTO_FUERTE} strokeWidth={2.25} />}>
            Reporte publicado
          </BannerFlotante>
        ) : mensajeError ? (
          <BannerFlotante variante="error" icono={<IconoAlerta size={20} color="#B42318" strokeWidth={2.25} />}>
            {mensajeError}
            {esErrorDeGps && <EnlaceAjustes alVolver={ubicacion.pedir} />}
          </BannerFlotante>
        ) : reporte && restanteMs <= AVISO_VENCIMIENTO_MS ? (
          <AvisoVencimiento tipo={reporte.tipo} restanteMs={restanteMs} onRenovar={() => modificar({ accion: "renovar" })} />
        ) : null}
      </div>

      <AccionesReporte
        tipo={reporte?.tipo ?? null}
        publicando={publicando}
        buscandoGps={buscandoGps}
        onDejarDeBuscar={() => busqueda.current?.abort()}
        onReportar={(tipo) => abrirSelector({ modo: "nuevo", tipo })}
        onCambiarRuta={() => reporte && abrirSelector({ modo: "cambiar", tipo: reporte.tipo })}
        onSubir={subirAlBus}
        onCancelar={cancelar}
      />

      <SelectorRuta
        abierto={selectorAbierto}
        titulo={tituloSelector(selector)}
        rutaActual={selector.modo === "cambiar" ? reporte?.rutaId ?? null : null}
        conteo={actividad.conteo}
        onConfirmar={confirmarRuta}
        onCerrar={() => setSelectorAbierto(false)}
      />
    </PantallaFrame>
  )
}
