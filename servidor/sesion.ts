import "server-only"
import { createHmac, randomBytes } from "node:crypto"
import type { NextRequest, NextResponse } from "next/server"
import { entorno, esProduccion } from "./entorno"

// `__Host-` obliga a Secure y Path=/ e impide que un subdominio la reemplace.
const COOKIE = esProduccion ? "__Host-mr_sid" : "mr_sid"
const TREINTA_DIAS = 60 * 60 * 24 * 30

// El prefijo evita que un mismo valor sirva para dos usos distintos.
export function hmac(uso: "sesion" | "ip", valor: string): string {
  return createHmac("sha256", entorno().SESION_SECRETO).update(`${uso}:${valor}`).digest("hex")
}

function leerToken(req: NextRequest): string | null {
  const token = req.cookies.get(COOKIE)?.value
  return token && /^[A-Za-z0-9_-]{43}$/.test(token) ? token : null
}

export function leerSesion(req: NextRequest): string | null {
  const token = leerToken(req)
  return token ? hmac("sesion", token) : null
}

export function abrirSesion(req: NextRequest) {
  const token = leerToken(req) ?? randomBytes(32).toString("base64url")
  return {
    hash: hmac("sesion", token),
    guardar(res: NextResponse) {
      res.cookies.set(COOKIE, token, {
        httpOnly: true,
        secure: esProduccion,
        sameSite: "strict",
        path: "/",
        maxAge: TREINTA_DIAS,
      })
      return res
    },
  }
}
