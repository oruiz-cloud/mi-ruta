import "server-only"
import { createClient, type SupabaseClient } from "@supabase/supabase-js"
import { entorno } from "./entorno"

let cliente: SupabaseClient | null = null

export function db(): SupabaseClient {
  if (cliente) return cliente
  const { SUPABASE_URL, SUPABASE_SECRET_KEY } = entorno()
  return (cliente = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: {
      fetch: (url, opciones) =>
        fetch(url, { ...opciones, cache: "no-store", signal: AbortSignal.timeout(5000) }),
    },
  }))
}
