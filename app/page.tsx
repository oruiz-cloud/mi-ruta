"use client"

import { useState, useEffect, useRef } from "react"
import dynamic from "next/dynamic"
import Image from "next/image"
import { RUTAS } from "@/lib/rutas"
import { supabase } from "@/lib/supabase"
import { ALTO_FILA, CURVA, DURACION, prefiereMenosMovimiento } from "@/lib/tokens"
import { Reporte, Ruta, TipoReporte } from "@/types"
import { IconoBus, IconoPin, IconoPinBloqueado, IconoRed, IconoCheck, IconoReloj, IconoAlerta, IconoMiUbicacion, Insignia } from "@/components/Iconos"
import PantallaFrame from "@/components/PantallaFrame"
import Boton from "@/components/Boton"
import BannerFlotante from "@/components/BannerFlotante"

const MapaLeaflet = dynamic(() => import("@/components/MapaLeaflet"), { ssr: false })

type Modo = "idle" | "en_bus" | "esperando"
type EstadoReporte = "idle" | "cargando" | "activo" | "sin_conexion"
type ModoPicker = "nuevo" | "cambiar"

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

const ONBOARDING_KEY = "mi_ruta_onboarding_visto"
const REPORTE_KEY = "mi_ruta_reporte_activo"
const TIMEOUT_REPORTE = 20 * 60 * 1000
const TIMEOUT_GPS = 30 * 60 * 1000
const MAX_INTENTOS = 3
const INTERVALO_REINTENTO = 30000
const AVISO_VENCIMIENTO = 2 * 60 * 1000 // avisar cuando falten 2 min o menos
const DURACION_SNACKBAR = 4000 // snackbar "corto" de M3

// Selector de rutas: 5 filas visibles de 56 dp; la del centro es la elegida.
const FILAS_VISIBLES = 5
const FILAS_RELLENO = Math.floor(FILAS_VISIBLES / 2)
// Arrastre de la hoja inferior: se cierra pasando 120 dp o soltando a más de 800 dp/s.
const UMBRAL_CIERRE_DP = 120
const UMBRAL_CIERRE_VELOCIDAD = 800

function vibrar() {
  if (typeof navigator.vibrate === "function") navigator.vibrate(8)
}

export default function Home() {
  const [onboardingVisto, setOnboardingVisto] = useState(true)
  const [onboardingPaso, setOnboardingPaso] = useState(0)
  const [modo, setModo] = useState<Modo>("idle")
  const [modoPicker, setModoPicker] = useState<ModoPicker>("nuevo")
  const [pickerAbierto, setPickerAbierto] = useState(false)
  const [pickerCerrando, setPickerCerrando] = useState(false)
  const [desplazamientoHoja, setDesplazamientoHoja] = useState(0)
  const [arrastrandoHoja, setArrastrandoHoja] = useState(false)
  const [rutaSeleccionada, setRutaSeleccionada] = useState<Ruta | null>(null)
  const [indiceRuta, setIndiceRuta] = useState(0)
  const [busquedaRuta, setBusquedaRuta] = useState("")
  const [estadoReporte, setEstadoReporte] = useState<EstadoReporte>("idle")
  const [reporteActivo, setReporteActivo] = useState<Reporte | null>(null)
  const [reportes, setReportes] = useState<Reporte[]>([])
  const [miPosicion, setMiPosicion] = useState<{ lat: number; lng: number } | null>(null)
  const [gpsPermiso, setGpsPermiso] = useState<"pendiente" | "ok" | "denegado">("pendiente")
  const [confirmacionVisible, setConfirmacionVisible] = useState(false)
  const [ultimaActividad, setUltimaActividad] = useState(Date.now())
  const [gpsError, setGpsError] = useState(false)
  const [ahora, setAhora] = useState(Date.now()) // para calcular tiempo restante del reporte
  const [seguirMapa, setSeguirMapa] = useState(true)
  const [centrarToken, setCentrarToken] = useState(0)
  const indiceRutaRef = useRef(0)
  const listaRutasRef = useRef<HTMLDivElement>(null)
  const scrollFrameRef = useRef(0)
  const arrastreHoja = useRef<{ y0: number; t0: number } | null>(null)
  const dialogPickerRef = useRef<HTMLDialogElement>(null)

  // Verificar si GPS está disponible
  useEffect(() => {
    if (!navigator.geolocation) setGpsPermiso("denegado")
  }, [])

  // Onboarding
  useEffect(() => {
    const visto = localStorage.getItem(ONBOARDING_KEY)
    if (!visto) setOnboardingVisto(false)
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

  // Bloquear el scroll del body mientras el picker está abierto
  useEffect(() => {
    if (pickerAbierto) {
      const overflowOriginal = document.body.style.overflow
      const overscrollOriginal = document.body.style.overscrollBehavior
      document.body.style.overflow = "hidden"
      document.body.style.overscrollBehavior = "none"
      return () => {
        document.body.style.overflow = overflowOriginal
        document.body.style.overscrollBehavior = overscrollOriginal
      }
    }
  }, [pickerAbierto])

  // Abrir/cerrar el <dialog> nativo del picker en sincro con el estado
  // (showModal() da foco inicial, trampa de foco y cierre con Escape gratis).
  // Al abrir, la lista salta sin animación a la ruta actual.
  useEffect(() => {
    const dialogo = dialogPickerRef.current
    if (!dialogo) return
    if (pickerAbierto && !dialogo.open) {
      dialogo.showModal()
      requestAnimationFrame(() => irAFila(indiceRutaRef.current, false))
    } else if (!pickerAbierto && dialogo.open) {
      dialogo.close()
    }
    // irAFila solo usa refs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pickerAbierto])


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
    setTimeout(() => setConfirmacionVisible(false), DURACION_SNACKBAR)
  }

  function conteoActivos(rutaId: string) {
    return reportes.filter(r => r.rutaId === rutaId && Date.now() - r.timestamp < TIMEOUT_REPORTE).length
  }

  // NUEVO: acepta un segundo parámetro para distinguir "reporte nuevo" de "cambiar ruta del reporte activo"
  function abrirPicker(m: Modo, modoP: ModoPicker = "nuevo") {
    setModo(m)
    setModoPicker(modoP)
    setBusquedaRuta("")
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

  // Cierre de la hoja inferior: sale hacia abajo con curva acelerada (corta-4) y el
  // scrim se desvanece; recién al terminar se cierra el <dialog> (design.md §8).
  function cerrarPicker() {
    if (!pickerAbierto || pickerCerrando) return
    if (prefiereMenosMovimiento()) {
      setPickerAbierto(false)
      setDesplazamientoHoja(0)
      return
    }
    setPickerCerrando(true)
    setTimeout(() => {
      setPickerAbierto(false)
      setPickerCerrando(false)
      setDesplazamientoHoja(0)
    }, DURACION.corta4)
  }

  // Arrastrar el asa (o el título) hacia abajo cierra la hoja, como en Android.
  function onAsaPointerDown(e: React.PointerEvent) {
    e.currentTarget.setPointerCapture(e.pointerId)
    arrastreHoja.current = { y0: e.clientY, t0: performance.now() }
    setArrastrandoHoja(true)
  }

  function onAsaPointerMove(e: React.PointerEvent) {
    if (!arrastreHoja.current) return
    setDesplazamientoHoja(Math.max(0, e.clientY - arrastreHoja.current.y0))
  }

  function onAsaPointerUp(e: React.PointerEvent) {
    if (!arrastreHoja.current) return
    const dy = Math.max(0, e.clientY - arrastreHoja.current.y0)
    const segundos = Math.max(0.001, (performance.now() - arrastreHoja.current.t0) / 1000)
    arrastreHoja.current = null
    setArrastrandoHoja(false)
    if (dy > UMBRAL_CIERRE_DP || dy / segundos > UMBRAL_CIERRE_VELOCIDAD) cerrarPicker()
    else setDesplazamientoHoja(0) // vuelve a su lugar (media-1, standard)
  }

  // Lista con ajuste (scroll snap): el scroll nativo da inercia, rueda del mouse y
  // teclado. Se calcula la fila centrada en cada frame de scroll.
  function irAFila(indice: number, suave = true) {
    const lista = listaRutasRef.current
    if (!lista) return
    lista.scrollTo({ top: indice * ALTO_FILA, behavior: suave && !prefiereMenosMovimiento() ? "smooth" : "auto" })
  }

  function onScrollLista() {
    cancelAnimationFrame(scrollFrameRef.current)
    scrollFrameRef.current = requestAnimationFrame(() => {
      const lista = listaRutasRef.current
      if (!lista) return
      const indice = Math.max(0, Math.min(RUTAS.length - 1, Math.round(lista.scrollTop / ALTO_FILA)))
      if (indice !== indiceRutaRef.current) {
        indiceRutaRef.current = indice
        setIndiceRuta(indice)
        vibrar()
      }
    })
  }

  function onTeclaLista(e: React.KeyboardEvent) {
    const actual = indiceRutaRef.current
    const destinos: Record<string, number> = {
      ArrowDown: actual + 1, ArrowUp: actual - 1, Home: 0, End: RUTAS.length - 1,
      PageDown: actual + FILAS_VISIBLES, PageUp: actual - FILAS_VISIBLES,
    }
    if (e.key === "Enter") { e.preventDefault(); confirmarRuta(); return }
    if (!(e.key in destinos)) return
    e.preventDefault()
    irAFila(Math.max(0, Math.min(RUTAS.length - 1, destinos[e.key])))
  }

  // Buscar ruta por número escrito y desplazar el selector hasta ella
  function onCambiarBusqueda(valor: string) {
    const soloNumeros = valor.replace(/[^0-9]/g, "")
    setBusquedaRuta(soloNumeros)
    const encontrada = RUTAS.findIndex(r => r.id === soloNumeros)
    if (encontrada !== -1) irAFila(encontrada)
  }

  async function confirmarRuta() {
    const ruta = RUTAS[indiceRutaRef.current]
    cerrarPicker()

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

  function terminarOnboarding() {
    localStorage.setItem(ONBOARDING_KEY, "1")
    setOnboardingVisto(true)
  }

  // Orden: primero el onboarding, después los permisos de GPS.
  // Así el usuario entiende para qué sirve la app antes de que le pidamos su ubicación.

  // Onboarding — los pasos usan la transición de eje compartido X; entre pantallas,
  // fundido cruzado (design.md §8). Grilla: márgenes de 16 dp, ritmo de 8 dp.
  if (!onboardingVisto) {
    const pasos = [
      { Icono: IconoBus, titulo: "Reportá dónde vas", texto: "Decinos si estás en el bus o esperando uno. Solo toma dos toques." },
      { Icono: IconoPin, titulo: "Ayudá a los demás", texto: "Tu ubicación aparece en el mapa para que otros sepan dónde va el bus." },
      { Icono: IconoRed, titulo: "Todos ganamos", texto: "Mientras más personas reporten, mejor información tenemos todos. Es gratis." },
    ]
    const paso = pasos[onboardingPaso]
    const esUltimo = onboardingPaso === pasos.length - 1
    return (
      <PantallaFrame>
        <div className="anim-fundido-cruzado flex flex-1 flex-col px-4 pt-6 pb-[calc(24px+env(safe-area-inset-bottom))]">
          <Image src="/logo-ink.svg" alt="Mi Ruta" width={72} height={90} className="opacity-85" loading="eager" />
          <div key={onboardingPaso} className="anim-eje-x flex flex-1 flex-col items-center justify-center text-center">
            <Insignia tamano={112}>
              <paso.Icono size={56} strokeWidth={1.75} />
            </Insignia>
            <h1 className="mb-3 text-headline-medium text-on-surface">{paso.titulo}</h1>
            <p className="mb-8 max-w-[36ch] text-body-large text-on-surface-variant">{paso.texto}</p>
          </div>
          <div className="mb-8 flex justify-center gap-2" role="progressbar" aria-valuemin={1} aria-valuemax={pasos.length} aria-valuenow={onboardingPaso + 1} aria-label={`Paso ${onboardingPaso + 1} de ${pasos.length}`}>
            {pasos.map((_, i) => (
              <div
                key={i}
                className={`h-2 rounded-full transition-all duration-(--duracion-media-2) ease-standard ${i === onboardingPaso ? "w-6 bg-primary" : "w-2 bg-outline-variant"}`}
              />
            ))}
          </div>
          <div className="flex flex-col gap-2">
            <Boton tamano="mediano" onClick={esUltimo ? terminarOnboarding : () => setOnboardingPaso(p => p + 1)}>
              {esUltimo ? "Empezar" : "Siguiente"}
            </Boton>
            <div className="flex justify-between">
              {onboardingPaso > 0 ? (
                <Boton variante="texto" tamano="chico" full={false} onClick={() => setOnboardingPaso(p => p - 1)}>Atrás</Boton>
              ) : <span />}
              {!esUltimo && (
                <Boton variante="texto" tamano="chico" full={false} onClick={terminarOnboarding}>Saltar</Boton>
              )}
            </div>
          </div>
        </div>
      </PantallaFrame>
    )
  }

  // Pantalla: GPS no disponible o pendiente
  if (gpsPermiso === "pendiente") {
    return (
      <PantallaFrame>
        <div className="anim-fundido-cruzado flex flex-1 flex-col items-center justify-center px-4 pb-[calc(24px+env(safe-area-inset-bottom))] text-center">
          <Insignia tamano={96}>
            <IconoPin size={48} strokeWidth={1.75} />
          </Insignia>
          <h1 className="mb-3 text-headline-medium text-on-surface">Activá tu ubicación</h1>
          <p className="mb-10 max-w-[36ch] text-body-large text-on-surface-variant">
            Mi Ruta necesita saber dónde estás para mostrarte los buses cercanos en tiempo real.
          </p>
          <Boton onClick={pedirGPS}>Activar ubicación</Boton>
        </div>
      </PantallaFrame>
    )
  }

  // Pantalla: GPS denegado
  if (gpsPermiso === "denegado") {
    return (
      <PantallaFrame>
        <div className="anim-fundido-cruzado flex flex-1 flex-col items-center justify-center px-4 pb-[calc(24px+env(safe-area-inset-bottom))] text-center">
          <Insignia tamano={96} tono="error">
            <IconoPinBloqueado size={48} strokeWidth={1.75} />
          </Insignia>
          <h1 className="mb-3 text-headline-medium text-on-surface">Ubicación bloqueada</h1>
          <p className="mb-10 max-w-[36ch] text-body-large text-on-surface-variant">
            Activá el permiso de ubicación en la configuración de tu navegador y recargá la página.
          </p>
          <Boton onClick={() => window.location.reload()}>Ya lo activé, recargar</Boton>
        </div>
      </PantallaFrame>
    )
  }

  const reportesFiltrados = modo === "esperando" && rutaSeleccionada
    ? reportes.filter(r => r.rutaId === rutaSeleccionada.id && r.tipo === "en_bus")
    : []

  const cargando = estadoReporte === "cargando"
  const minutosRestantes = Math.max(1, Math.ceil((tiempoRestante ?? 0) / 60000))

  // Snackbar visible (uno a la vez, por prioridad: confirmación > error > aviso)
  let snackbar: React.ReactNode = null
  if (confirmacionVisible) {
    snackbar = (
      <BannerFlotante variante="exito" icono={<IconoCheck size={20} strokeWidth={2.25} />}>
        Reporte publicado
      </BannerFlotante>
    )
  } else if (estadoReporte === "sin_conexion") {
    snackbar = (
      <BannerFlotante variante="error" icono={<IconoAlerta size={20} strokeWidth={2.25} />}>
        Sin conexión. Tu reporte no está activo.
      </BannerFlotante>
    )
  } else if (estadoReporte === "activo" && gpsError) {
    snackbar = (
      <BannerFlotante variante="error" icono={<IconoAlerta size={20} strokeWidth={2.25} />}>
        No pudimos actualizar tu ubicación. Revisá el GPS.
      </BannerFlotante>
    )
  } else if (estadoReporte === "activo" && reporteApuntoDeVencer) {
    snackbar = (
      <BannerFlotante
        variante="advertencia"
        icono={<IconoReloj size={20} strokeWidth={2.25} />}
        accion={
          <Boton variante="advertencia" tamano="chico" full={false} onClick={refrescarReporte}>
            Sigo aquí, actualizar
          </Boton>
        }
      >
        Tu reporte vence en {minutosRestantes} min
      </BannerFlotante>
    )
  }

  const tituloPicker = modoPicker === "cambiar" ? "¿A qué ruta cambiás?" : modo === "en_bus" ? "¿En qué bus vas?" : "¿Qué bus esperás?"

  return (
    <PantallaFrame>
      <div className="anim-fundido-cruzado flex min-h-0 flex-1 flex-col">
        {/* Mapa */}
        <div className="relative min-h-0 flex-1 overflow-hidden rounded-b-xl shadow-elev-1">
          {gpsPermiso === "ok" && (
            <MapaLeaflet
              reportes={reportesFiltrados}
              rutaSeleccionadaId={rutaSeleccionada?.id ?? null}
              miPosicion={miPosicion}
              reporteActivo={reporteActivo}
              seguir={seguirMapa}
              onDejarDeSeguir={() => setSeguirMapa(false)}
              centrarToken={centrarToken}
            />
          )}

          {/* Franja superior: logo + estado (grilla de 16 dp) */}
          <div className="pointer-events-none absolute inset-x-4 top-4 z-[1000] flex items-start gap-4">
            <Image src="/icono.svg" alt="Mi Ruta" width={40} height={40} loading="eager" className="shrink-0 drop-shadow-md" />
            {estadoReporte === "activo" && reporteActivo && (
              <div role="status" className="anim-snackbar flex min-h-12 flex-1 items-center justify-between gap-3 rounded-lg bg-surface-container-lowest/95 px-4 py-2 shadow-elev-2 backdrop-blur">
                <span className="flex min-w-0 items-center gap-3 text-title-medium text-on-surface">
                  <span aria-hidden className="anim-pulso size-2.5 shrink-0 rounded-full bg-marca" />
                  <span className="truncate">
                    {reporteActivo.tipo === "en_bus" ? "Viajando en la ruta" : "Esperando la ruta"} {reporteActivo.rutaNombre}
                  </span>
                </span>
                {reporteActivo.tipo === "esperando" && reportesFiltrados.length === 0 && (
                  <span className="shrink-0 rounded-sm bg-surface-container px-2 py-1 text-label-medium text-on-surface-variant">
                    Sin actividad
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Capa inferior: el FAB sube cuando aparece un snackbar, como en Android */}
          <div className="pointer-events-none absolute inset-x-4 bottom-4 z-[1000] flex flex-col items-end gap-2">
            {gpsPermiso === "ok" && miPosicion && (
              <button
                type="button"
                aria-label="Centrar el mapa en mi ubicación"
                onClick={() => { setSeguirMapa(true); setCentrarToken(t => t + 1) }}
                className={`capa-estado pointer-events-auto flex size-14 items-center justify-center rounded-lg bg-surface-container-lowest shadow-elev-3 ${seguirMapa ? "text-primary" : "text-on-surface-variant"}`}
              >
                <IconoMiUbicacion size={24} strokeWidth={2} />
              </button>
            )}
            {snackbar && <div key={confirmacionVisible ? "ok" : estadoReporte + String(gpsError) + String(reporteApuntoDeVencer)} className="pointer-events-auto w-full">{snackbar}</div>}
          </div>
        </div>

        {/* Acciones al alcance del pulgar */}
        <div className="flex shrink-0 flex-col gap-3 px-4 pt-4 pb-[calc(16px+env(safe-area-inset-bottom))]">
          {estadoReporte === "activo" && reporteActivo?.tipo === "esperando" ? (
            <>
              <div className="flex gap-3">
                <Boton variante="secundaria" tamano="mediano" className="flex-1" onClick={cancelarReporte}>
                  Cancelar
                </Boton>
                <Boton variante="primaria" tamano="mediano" className="flex-1" onClick={subirAlBus}>
                  <IconoCheck size={20} strokeWidth={2.5} />
                  Ya subí
                </Boton>
              </div>
              <Boton variante="texto" tamano="chico" onClick={() => abrirPicker("esperando", "cambiar")}>
                Cambiar ruta
              </Boton>
            </>
          ) : estadoReporte === "activo" && reporteActivo?.tipo === "en_bus" ? (
            <>
              <Boton variante="secundaria" tamano="mediano" onClick={cancelarReporte}>
                Cancelar reporte
              </Boton>
              <Boton variante="texto" tamano="chico" onClick={() => abrirPicker("en_bus", "cambiar")}>
                Cambiar ruta
              </Boton>
            </>
          ) : (
            <>
              <Boton onClick={() => abrirPicker("en_bus")} disabled={cargando}>
                {cargando && modo === "en_bus" ? <><Progreso /> Publicando…</> : <><IconoBus size={24} strokeWidth={2} /> Estoy en el bus</>}
              </Boton>
              <Boton variante="contorno" onClick={() => abrirPicker("esperando")} disabled={cargando}>
                {cargando && modo === "esperando" ? <><Progreso /> Publicando…</> : <><IconoPin size={24} strokeWidth={2} /> Espero el bus</>}
              </Boton>
            </>
          )}
        </div>
      </div>

      {/* Selector de rutas: hoja inferior modal sobre <dialog> nativo (foco inicial,
          trampa de foco, Escape y botón "atrás"). Entra con emphasized-decelerate,
          sale con emphasized-accelerate y se puede cerrar arrastrando el asa. */}
      <dialog
        ref={dialogPickerRef}
        className={`hoja ${pickerCerrando ? "cerrando" : ""}`}
        aria-labelledby="picker-titulo"
        onCancel={(e) => { e.preventDefault(); cerrarPicker() }}
        onClose={() => setPickerAbierto(false)}
        onClick={(e) => { if (e.target === dialogPickerRef.current) cerrarPicker() }}
      >
        <div
          className="hoja-panel w-full max-w-[428px] rounded-t-xl bg-surface-container-lowest pb-[calc(16px+env(safe-area-inset-bottom))]"
          style={{
            transform: pickerCerrando ? "translateY(100%)" : `translateY(${desplazamientoHoja}px)`,
            transition: arrastrandoHoja
              ? "none"
              : pickerCerrando
                ? `transform ${DURACION.corta4}ms ${CURVA.emphasizedAccelerate}`
                : `transform ${DURACION.media1}ms ${CURVA.standard}`,
          }}
        >
          {/* Asa + título: zona de arrastre (objetivo táctil de 48 dp) */}
          <div
            className="cursor-grab touch-none select-none px-4 pb-2 active:cursor-grabbing"
            onPointerDown={onAsaPointerDown}
            onPointerMove={onAsaPointerMove}
            onPointerUp={onAsaPointerUp}
            onPointerCancel={onAsaPointerUp}
          >
            <div className="flex h-12 items-center justify-center" aria-hidden>
              <div className="h-1 w-8 rounded-full bg-outline" />
            </div>
            <h2 id="picker-titulo" className="m-0 text-center text-title-large text-on-surface">{tituloPicker}</h2>
            <p className="m-0 mt-1 text-center text-body-medium text-on-surface-variant">
              Deslizá para elegir o escribí el número
            </p>
          </div>

          {/* Buscador numérico */}
          <div className="px-4 pt-2 pb-2">
            <label htmlFor="busqueda-ruta" className="sr-only">Buscar ruta por número</label>
            <input
              id="busqueda-ruta"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="off"
              value={busquedaRuta}
              onChange={(e) => onCambiarBusqueda(e.target.value)}
              placeholder="Número de ruta"
              className="h-14 w-full rounded-md border border-outline bg-surface-container-lowest px-4 text-center text-body-large text-on-surface outline-none transition-[border-color,box-shadow] duration-(--duracion-corta-3) ease-standard placeholder:text-on-surface-variant focus:border-2 focus:border-primary"
            />
          </div>

          {/* Lista con ajuste: 5 filas de 56 dp, la del centro es la elegida */}
          <div className="relative" style={{ height: ALTO_FILA * FILAS_VISIBLES }}>
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-4 top-1/2 z-10 -translate-y-1/2 rounded-md border-2 border-primary bg-primary/5"
              style={{ height: ALTO_FILA }}
            />
            <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-[5] bg-gradient-to-b from-surface-container-lowest to-transparent" style={{ height: ALTO_FILA * FILAS_RELLENO }} />
            <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 z-[5] bg-gradient-to-t from-surface-container-lowest to-transparent" style={{ height: ALTO_FILA * FILAS_RELLENO }} />

            <div
              ref={listaRutasRef}
              role="listbox"
              tabIndex={0}
              aria-labelledby="picker-titulo"
              aria-activedescendant={`ruta-${RUTAS[indiceRuta].id}`}
              onScroll={onScrollLista}
              onKeyDown={onTeclaLista}
              className="lista-snap h-full outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset"
              style={{ paddingBlock: ALTO_FILA * FILAS_RELLENO }}
            >
              {RUTAS.map((ruta, i) => {
                const distancia = Math.abs(i - indiceRuta)
                const activos = conteoActivos(ruta.id)
                const elegida = distancia === 0
                return (
                  <div
                    key={ruta.id}
                    id={`ruta-${ruta.id}`}
                    role="option"
                    aria-selected={elegida}
                    onClick={() => irAFila(i)}
                    className="flex snap-center items-center justify-center gap-3 transition-[opacity,transform] duration-(--duracion-corta-4) ease-standard"
                    style={{
                      height: ALTO_FILA,
                      opacity: elegida ? 1 : distancia === 1 ? 0.5 : 0.2,
                      transform: `scale(${elegida ? 1 : distancia === 1 ? 0.85 : 0.7})`,
                    }}
                  >
                    <span className={`tabular-nums ${elegida ? "text-display-small text-primary" : "text-title-large text-on-surface-variant"}`}>
                      {ruta.id}
                    </span>
                    {activos > 0 && elegida && (
                      <span className="rounded-sm bg-primary-container px-2 py-1 text-label-medium text-on-primary-container">
                        {activos} activo{activos > 1 ? "s" : ""}
                      </span>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          <div className="px-4 pt-4">
            <Boton onClick={confirmarRuta}>Confirmar ruta {RUTAS[indiceRuta].id}</Boton>
          </div>
        </div>
      </dialog>
    </PantallaFrame>
  )
}

// Indicador circular de progreso de M3 (20 dp, trazo de 2 dp) para botones en espera.
function Progreso() {
  return <span aria-hidden className="anim-girar size-5 rounded-full border-2 border-current border-t-transparent" />
}
