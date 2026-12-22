import "server-only"
import { z } from "zod"

const esquema = z.object({
  SUPABASE_URL: z.url(),
  SUPABASE_SECRET_KEY: z.string().min(20),
  SESION_SECRETO: z.string().min(32),
})

let cache: z.infer<typeof esquema> | null = null

// Se valida al usarse y no al importar, para que el build no necesite secretos.
export function entorno() {
  if (cache) return cache
  const r = esquema.safeParse(process.env)
  if (!r.success) {
    const nombres = r.error.issues.map((i) => i.path.join(".")).join(", ")
    throw new Error(`Variables de entorno faltantes o inválidas: ${nombres}`)
  }
  return (cache = r.data)
}

export const esProduccion = process.env.NODE_ENV === "production"
