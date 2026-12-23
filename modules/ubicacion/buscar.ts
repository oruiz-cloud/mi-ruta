import type { Posicion } from "./limites"

const INTENTOS = 3
const PAUSA_MS = 5_000

// Espera la promesa, o termina antes con null si se cancela.
function oCancelar<T>(promesa: Promise<T>, senal: AbortSignal): Promise<T | null> {
  return new Promise((resolver, rechazar) => {
    if (senal.aborted) return resolver(null)
    const parar = () => resolver(null)
    senal.addEventListener("abort", parar, { once: true })
    promesa.then(resolver, rechazar).finally(() => senal.removeEventListener("abort", parar))
  })
}

// El GPS del navegador no se puede interrumpir: al cancelar se ignora su respuesta.
export async function buscarPosicion(leer: () => Promise<Posicion>, senal: AbortSignal): Promise<Posicion | null> {
  for (let i = 0; i < INTENTOS; i++) {
    if (i > 0) await oCancelar(new Promise((r) => setTimeout(r, PAUSA_MS)), senal)
    if (senal.aborted) return null
    try {
      return await oCancelar(leer(), senal)
    } catch {
      // se reintenta
    }
  }
  return null
}
