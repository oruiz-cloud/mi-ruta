import "server-only"
import { isIPv6 } from "node:net"
import type { NextRequest } from "next/server"
import { db } from "./db"
import { ErrorApi } from "./http"
import { hmac } from "./sesion"

const VENTANA_SEG = 600

// Usos por ventana de 10 min. El de IP es holgado a propósito: en redes móviles
// muchas personas comparten la misma IP pública.
const MAXIMOS = {
  "crear:sesion": 8,
  "crear:ip": 150,
  "mio:sesion": 120,
  "mio:ip": 3000,
} as const

async function consumir(tipo: keyof typeof MAXIMOS, hash: string) {
  const { data, error } = await db().rpc("mr_consumir_limite", {
    p_clave: `${tipo}:${hash}`,
    p_maximo: MAXIMOS[tipo],
    p_ventana_seg: VENTANA_SEG,
  })
  if (error) throw new Error(`limites: ${error.code}`)
  if (data !== true) throw new ErrorApi("demasiadas_solicitudes")
}

// En IPv6 un solo usuario controla un /64 entero: se agrupa por ese prefijo.
export function agruparIp(ip: string): string {
  if (!isIPv6(ip) || ip.includes(".")) return ip
  const [izq, der] = ip.split("::")
  const a = izq ? izq.split(":") : []
  const b = der ? der.split(":") : []
  const grupos = der === undefined ? a : [...a, ...Array(8 - a.length - b.length).fill("0"), ...b]
  return grupos.slice(0, 4).map((g) => parseInt(g, 16).toString(16)).join(":")
}

// Vercel sobrescribe estas cabeceras: el cliente no puede falsificarlas ahí.
// Detrás de otro proxy hay que confirmar que también lo haga.
function ipDe(req: NextRequest): string {
  const ip = req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0].trim()
  return ip ? agruparIp(ip) : "desconocida"
}

// Primero la IP: una sesión inventada no debe poder saltarse el límite.
export async function limitar(operacion: "crear" | "mio", req: NextRequest, sesionHash: string) {
  await consumir(`${operacion}:ip`, hmac("ip", ipDe(req)))
  await consumir(`${operacion}:sesion`, sesionHash)
}
