import { describe, expect, it } from "vitest"
import { elegirAlBuscar, filtrarRutas } from "@/modules/rutas/seleccion"

describe("elegir ruta al buscar", () => {
  it("no deja elegida una ruta distinta de la escrita", () => {
    expect(filtrarRutas("999")).toEqual([])
    expect(elegirAlBuscar("999", "104")).toBeNull()
    expect(elegirAlBuscar("11", "104")).toBeNull()
  })
  it("elige sola la única coincidencia", () => {
    expect(elegirAlBuscar("110", null)).toBe("110")
    expect(elegirAlBuscar("26", null)).toBeNull()
  })
  it("conserva la elegida si sigue visible", () => {
    expect(elegirAlBuscar("1", "104")).toBe("104")
    expect(elegirAlBuscar("", "104")).toBe("104")
  })
})
