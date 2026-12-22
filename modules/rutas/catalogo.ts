export type Ruta = {
  id: string
  nombre: string
  color: string
}

export const RUTAS: Ruta[] = [
  { id: "101", nombre: "Ruta 101", color: "#0E9F6E" },
  { id: "102", nombre: "Ruta 102", color: "#0E9F6E" },
  { id: "103", nombre: "Ruta 103", color: "#0E9F6E" },
  { id: "104", nombre: "Ruta 104", color: "#0E9F6E" },
  { id: "105", nombre: "Ruta 105", color: "#0E9F6E" },
  { id: "106", nombre: "Ruta 106", color: "#0E9F6E" },
  { id: "107", nombre: "Ruta 107", color: "#0E9F6E" },
  { id: "109", nombre: "Ruta 109", color: "#0E9F6E" },
  { id: "110", nombre: "Ruta 110", color: "#0E9F6E" },
  { id: "112", nombre: "Ruta 112", color: "#0E9F6E" },
  { id: "113", nombre: "Ruta 113", color: "#0E9F6E" },
  { id: "114", nombre: "Ruta 114", color: "#0E9F6E" },
  { id: "116", nombre: "Ruta 116", color: "#0E9F6E" },
  { id: "117", nombre: "Ruta 117", color: "#0E9F6E" },
  { id: "118", nombre: "Ruta 118", color: "#0E9F6E" },
  { id: "119", nombre: "Ruta 119", color: "#0E9F6E" },
  { id: "120", nombre: "Ruta 120", color: "#0E9F6E" },
  { id: "123", nombre: "Ruta 123", color: "#0E9F6E" },
  { id: "154", nombre: "Ruta 154", color: "#0E9F6E" },
  { id: "155", nombre: "Ruta 155", color: "#0E9F6E" },
  { id: "158", nombre: "Ruta 158", color: "#0E9F6E" },
  { id: "160", nombre: "Ruta 160", color: "#0E9F6E" },
  { id: "163", nombre: "Ruta 163", color: "#0E9F6E" },
  { id: "165", nombre: "Ruta 165", color: "#0E9F6E" },
  { id: "168", nombre: "Ruta 168", color: "#0E9F6E" },
  { id: "172", nombre: "Ruta 172", color: "#0E9F6E" },
  { id: "174", nombre: "Ruta 174", color: "#0E9F6E" },
  { id: "195", nombre: "Ruta 195", color: "#0E9F6E" },
  { id: "261", nombre: "Ruta 261", color: "#0E9F6E" },
  { id: "262", nombre: "Ruta 262", color: "#0E9F6E" },
]

export function buscarRuta(id: string): Ruta | undefined {
  return RUTAS.find((r) => r.id === id)
}
