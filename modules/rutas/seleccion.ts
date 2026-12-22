import { RUTAS, type Ruta } from "./catalogo"

export function filtrarRutas(busqueda: string): Ruta[] {
  return RUTAS.filter((r) => r.id.includes(busqueda))
}

// Lo elegido siempre tiene que coincidir con lo escrito: nunca queda lista para
// confirmar una ruta distinta de la que la persona buscó.
export function elegirAlBuscar(busqueda: string, actual: string | null): string | null {
  const visibles = filtrarRutas(busqueda)
  if (visibles.length === 1) return visibles[0].id
  return visibles.some((r) => r.id === actual) ? actual : null
}
