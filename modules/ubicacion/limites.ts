export type Posicion = { lat: number; lng: number }

export const CENTRO_MANAGUA: Posicion = { lat: 12.1328, lng: -86.2904 }

// Límites aproximados del área metropolitana. Los usan el mapa (hasta dónde se
// puede arrastrar), la validación de la API y el CHECK de la base de datos.
export const LIMITES_MANAGUA = { sur: 11.98, oeste: -86.45, norte: 12.28, este: -86.1 }

export function dentroDeManagua({ lat, lng }: Posicion): boolean {
  const { sur, norte, oeste, este } = LIMITES_MANAGUA
  return lat >= sur && lat <= norte && lng >= oeste && lng <= este
}
