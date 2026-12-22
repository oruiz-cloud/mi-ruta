"use client"

import { useState, useEffect } from "react"
import Image from "next/image"
import { supabase } from "@/lib/supabase"
import BannerFlotante from "@/compartido/ui/BannerFlotante"
import PantallaFrame from "@/compartido/ui/PantallaFrame"
import { ACENTO, PELIGRO } from "@/compartido/ui/colores"
import { IconoAlerta, IconoCheck } from "@/compartido/ui/Iconos"
import { Mapa } from "@/modules/mapa"
import { Onboarding, useOnboarding } from "@/modules/onboarding"
import { AccionesReporte, AvisoVencimiento, BarraEstado, type Reporte, type TipoReporte } from "@/modules/reportes"
import { SelectorRuta, type Ruta } from "@/modules/rutas"
import { PantallaPedirUbicacion, PantallaUbicacionBloqueada } from "@/modules/ubicacion"

type Modo = "idle" | "en_bus" | "esperando"
type EstadoReporte = "idle" | "cargando" | "activo" | "sin_conexion"
type ModoPicker = "nuevo" | "cambiar" // NUEVO

type FilaReporte = {
  id: number | string
  ruta_id: string
  ruta_nombre: string
  ruta_color: string
  tipo: TipoReporte
  lat: number
  lng: number
  timestamp: number
}

const REPORTE_KEY = "mi_ruta_reporte_activo"
const TIMEOUT_REPORTE = 20 * 60 * 1000
const TIMEOUT_GPS = 30 * 60 * 1000
const MAX_INTENTOS = 3
const INTERVALO_REINTENTO = 30000
const AVISO_VENCIMIENTO = 2 * 60 * 1000

export default function Home() {
  const onboarding = useOnboarding()
  const [modo, setModo] = useState<Modo>("idle")
  const [modoPicker, setModoPicker] = useState<ModoPicker>("nuevo") // NUEVO
  const [pickerAbierto, setPickerAbierto] = useState(false)
  const [rutaSeleccionada, setRutaSeleccionada] = useState<Ruta | null>(null)
  const [estadoReporte, setEstadoReporte] = useState<EstadoReporte>("idle")
  const [reporteActivo, setReporteActivo] = useState<Reporte | null>(null)
  const [reportes, setReportes] = useState<Reporte[]>([])
  const [miPosicion, setMiPosicion] = useState<{ lat: number; lng: number } | null>(null)
  const [gpsPermiso, setGpsPermiso] = useState<"pendiente" | "ok" | "denegado">("pendiente")
  const [confirmacionVisible, setConfirmacionVisible] = useState(false)
  const [ultimaActividad, setUltimaActividad] = useState(Date.now())
  const [gpsError, setGpsError] = useState(false)
  const [ahora, setAhora] = useState(Date.now()) // NUEVO: para calcular tiempo restante del reporte
  // Verificar si GPS está disponible
  useEffect(() => {
    if (!navigator.geolocation) setGpsPermiso("denegado")
  }, [])

  // Reporte activo propio
  useEffect(() => {
    const raw = localStorage.getItem(REPORTE_KEY)
    if (!raw) return
    const r: Reporte = JSON.parse(raw)
    if (Date.now() - r.timestamp < TIMEOUT_REPORTE) {
      setReporteActivo(r)
      setEstadoReporte("activo")
      setModo(r.tipo === "en_bus" ? "en_bus" : "esperando")
    } else {
      localStorage.removeItem(REPORTE_KEY)
    }
  }, [])

  // Reportes desde Supabase + tiempo real
  useEffect(() => {
    const cargarReportes = async () => {
      const { data, error } = await supabase.from("reportes").select("*").gt("timestamp", Date.now() - TIMEOUT_REPORTE)
      if (!error && data) setReportes(data.map(mapearReporte))
    }
    cargarReportes()
    const canal = supabase.channel("reportes_tiempo_real")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "reportes" },
        (payload) => setReportes(prev => [...prev, mapearReporte(payload.new as FilaReporte)])
      )
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "reportes" },
        (payload) => {
          const actualizado = mapearReporte(payload.new as FilaReporte)
          setReportes(prev => prev.map(r => r.id === actualizado.id ? actualizado : r))
        }
      )
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "reportes" },
        (payload) => {
          const idEliminado = payload.old.id?.toString()
          setReportes(prev => prev.filter(r => r.id !== idEliminado))
        }
      )
      .subscribe()
    return () => { supabase.removeChannel(canal) }
  }, [])

  // GPS watch cuando hay reporte activo
  useEffect(() => {
    if (estadoReporte !== "activo") return
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        setGpsError(false)
        const nuevaPosicion = { lat: pos.coords.latitude, lng: pos.coords.longitude }
        setMiPosicion(nuevaPosicion)
        if (Date.now() - ultimaActividad > TIMEOUT_GPS) { cancelarReporte(); return }
        setReporteActivo(prev => {
          if (!prev) return prev
          const actualizado = { ...prev, ...nuevaPosicion, timestamp: Date.now() }
          localStorage.setItem(REPORTE_KEY, JSON.stringify(actualizado))
          return actualizado
        })
      },
      () => setGpsError(true),
      { enableHighAccuracy: true, maximumAge: 10000 }
    )
    return () => navigator.geolocation.clearWatch(watchId)
  }, [estadoReporte, ultimaActividad])

  // Detectar actividad
  useEffect(() => {
    const actualizar = () => setUltimaActividad(Date.now())
    window.addEventListener("touchstart", actualizar)
    window.addEventListener("click", actualizar)
    return () => { window.removeEventListener("touchstart", actualizar); window.removeEventListener("click", actualizar) }
  }, [])

  // NUEVO: reloj interno que se actualiza cada 15s mientras hay un reporte activo,
  // para poder calcular cuánto le queda antes de vencer sin refrescar la página
  useEffect(() => {
    if (estadoReporte !== "activo") return
    const intervalo = setInterval(() => setAhora(Date.now()), 15000)
    return () => clearInterval(intervalo)
  }, [estadoReporte])

  // NUEVO: tiempo restante del reporte activo, y si está por vencer
  const tiempoRestante = reporteActivo ? TIMEOUT_REPORTE - (ahora - reporteActivo.timestamp) : null
  const reporteApuntoDeVencer = tiempoRestante !== null && tiempoRestante > 0 && tiempoRestante <= AVISO_VENCIMIENTO

  // NUEVO: si el tiempo ya se agotó del todo mientras la app seguía abierta, cancelar solo
  useEffect(() => {
    if (estadoReporte === "activo" && tiempoRestante !== null && tiempoRestante <= 0) {
      cancelarReporte()
    }
  }, [tiempoRestante, estadoReporte])

  function mapearReporte(r: FilaReporte): Reporte {
    return { id: r.id.toString(), rutaId: r.ruta_id, rutaNombre: r.ruta_nombre, rutaColor: r.ruta_color, tipo: r.tipo, lat: r.lat, lng: r.lng, timestamp: r.timestamp, trazas: [] }
  }

  function mostrarConfirmacion() {
    setConfirmacionVisible(true)
    setTimeout(() => setConfirmacionVisible(false), 2000)
  }

  function conteoActivos(rutaId: string) {
    return reportes.filter(r => r.rutaId === rutaId && Date.now() - r.timestamp < TIMEOUT_REPORTE).length
  }

  // NUEVO: acepta un segundo parámetro para distinguir "reporte nuevo" de "cambiar ruta del reporte activo"
  function abrirPicker(m: Modo, modoP: ModoPicker = "nuevo") {
    setModo(m)
    setModoPicker(modoP)
    setPickerAbierto(true)
  }

  function pedirGPS() {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setMiPosicion({ lat: pos.coords.latitude, lng: pos.coords.longitude })
        setGpsPermiso("ok")
      },
      () => setGpsPermiso("denegado")
    )
  }

  async function confirmarRuta(ruta: Ruta) {
    setPickerAbierto(false)

    // NUEVO: si estamos cambiando la ruta de un reporte ya activo, solo actualizamos ese registro
    if (modoPicker === "cambiar" && reporteActivo) {
      setRutaSeleccionada(ruta)
      const timestamp = Date.now()
      const { error } = await supabase.from("reportes").update({
        ruta_id: ruta.id, ruta_nombre: ruta.nombre, ruta_color: ruta.color, timestamp,
      }).eq("id", reporteActivo.id)

      if (error) { setEstadoReporte("sin_conexion"); return }

      const actualizado: Reporte = { ...reporteActivo, rutaId: ruta.id, rutaNombre: ruta.nombre, rutaColor: ruta.color, timestamp }
      localStorage.setItem(REPORTE_KEY, JSON.stringify(actualizado))
      setReporteActivo(actualizado)
      setAhora(Date.now())
      mostrarConfirmacion()
      return
    }

    setRutaSeleccionada(ruta)
    setEstadoReporte("cargando")

    const publicar = async (pos: GeolocationPosition) => {
      const tipo = modo === "en_bus" ? "en_bus" : "esperando"
      const timestamp = Date.now()
      const { data, error } = await supabase.from("reportes").insert({
        ruta_id: ruta.id, ruta_nombre: ruta.nombre, ruta_color: ruta.color,
        tipo, lat: pos.coords.latitude, lng: pos.coords.longitude, timestamp,
      }).select().single()

      if (error || !data) { setEstadoReporte("sin_conexion"); return }

      const reporte: Reporte = {
        id: data.id.toString(), rutaId: ruta.id, rutaNombre: ruta.nombre,
        rutaColor: ruta.color, tipo, lat: pos.coords.latitude,
        lng: pos.coords.longitude, timestamp, trazas: [],
      }
      localStorage.setItem(REPORTE_KEY, JSON.stringify(reporte))
      setReporteActivo(reporte)
      setEstadoReporte("activo")
      setAhora(Date.now())
      if (modo === "en_bus") mostrarConfirmacion()
    }

    let intentos = 0
    const intentar = () => {
      navigator.geolocation.getCurrentPosition(publicar, () => {
        intentos++
        if (intentos < MAX_INTENTOS) setTimeout(intentar, INTERVALO_REINTENTO)
        else setEstadoReporte("sin_conexion")
      })
    }
    intentar()
  }

  async function subirAlBus() {
    if (!reporteActivo) return
    const actualizado: Reporte = { ...reporteActivo, tipo: "en_bus", timestamp: Date.now() }
    const { error } = await supabase.from("reportes").update({ tipo: "en_bus", timestamp: actualizado.timestamp }).eq("id", reporteActivo.id)
    if (error) { setEstadoReporte("sin_conexion"); return }
    localStorage.setItem(REPORTE_KEY, JSON.stringify(actualizado))
    setReporteActivo(actualizado)
    setModo("en_bus")
    setAhora(Date.now())
    mostrarConfirmacion()
  }

  // NUEVO: extender el reporte activo sin cambiar de ruta (botón del aviso de vencimiento)
  async function refrescarReporte() {
    if (!reporteActivo) return
    const timestamp = Date.now()
    const { error } = await supabase.from("reportes").update({ timestamp }).eq("id", reporteActivo.id)
    if (error) { setEstadoReporte("sin_conexion"); return }
    const actualizado = { ...reporteActivo, timestamp }
    localStorage.setItem(REPORTE_KEY, JSON.stringify(actualizado))
    setReporteActivo(actualizado)
    setAhora(Date.now())
  }

  function cancelarReporte() {
    localStorage.removeItem(REPORTE_KEY)
    setReporteActivo(null)
    setEstadoReporte("idle")
    setModo("idle")
    setRutaSeleccionada(null)
  }

  if (!onboarding.visto) return <Onboarding onTerminar={onboarding.terminar} />
  if (gpsPermiso === "pendiente") return <PantallaPedirUbicacion onPedir={pedirGPS} />
  if (gpsPermiso === "denegado") return <PantallaUbicacionBloqueada />

  const buses = modo === "esperando" && rutaSeleccionada
    ? reportes
      .filter(r => r.rutaId === rutaSeleccionada.id && r.tipo === "en_bus" && r.id !== reporteActivo?.id)
      .map(r => ({ id: r.id, lat: r.lat, lng: r.lng, rutaNombre: r.rutaNombre, color: r.rutaColor, actualizadoEn: r.timestamp }))
    : []
  const activo = estadoReporte === "activo" ? reporteActivo : null

  return (
    <PantallaFrame>
      <div style={{ flex: 1, position: "relative", minHeight: 0, borderRadius: "0 0 28px 28px", overflow: "hidden", boxShadow: "0 4px 20px rgba(0,0,0,0.08)" }}>
        <Mapa buses={buses} miPosicion={miPosicion} ahora={ahora} />

        <div style={{ position: "absolute", top: 16, left: 16, zIndex: 999, pointerEvents: "none", filter: "drop-shadow(0px 2px 8px rgba(0,0,0,0.2))" }}>
          <Image src="/icono.svg" alt="Mi Ruta" width={44} height={44} loading="eager" />
        </div>

        {activo && <BarraEstado tipo={activo.tipo} rutaNombre={activo.rutaNombre} sinActividad={buses.length === 0} />}

        {confirmacionVisible && (
          <BannerFlotante variante="exito" animar icono={<IconoCheck size={22} color={ACENTO} strokeWidth={2.25} />}>
            Reporte publicado
          </BannerFlotante>
        )}
        {estadoReporte === "sin_conexion" && (
          <BannerFlotante variante="error" icono={<IconoAlerta size={20} color={PELIGRO} strokeWidth={2.25} />}>
            Sin conexión. Tu reporte no está activo.
          </BannerFlotante>
        )}
        {activo && gpsError && !confirmacionVisible && (
          <BannerFlotante variante="error" icono={<IconoAlerta size={20} color={PELIGRO} strokeWidth={2.25} />}>
            No pudimos actualizar tu ubicación. Revisá el GPS.
          </BannerFlotante>
        )}
        {activo && reporteApuntoDeVencer && !confirmacionVisible && (
          <AvisoVencimiento tipo={activo.tipo} restanteMs={tiempoRestante ?? 0} onRenovar={refrescarReporte} />
        )}
      </div>

      <AccionesReporte
        tipo={activo?.tipo ?? null}
        publicando={estadoReporte === "cargando" && modo !== "idle" ? modo : null}
        onReportar={(tipo) => abrirPicker(tipo)}
        onCambiarRuta={() => activo && abrirPicker(activo.tipo, "cambiar")}
        onSubir={subirAlBus}
        onCancelar={cancelarReporte}
      />

      <SelectorRuta
        abierto={pickerAbierto}
        titulo={modoPicker === "cambiar" ? "¿A qué ruta cambiás?" : modo === "en_bus" ? "¿En qué bus vas?" : "¿Qué bus esperás?"}
        conteo={conteoActivos}
        onConfirmar={confirmarRuta}
        onCerrar={() => setPickerAbierto(false)}
      />
    </PantallaFrame>
  )
}
