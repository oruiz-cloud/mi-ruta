import { readFileSync } from "node:fs"
import { PGlite } from "@electric-sql/pglite"
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"

const db = new PGlite()
const como = async (rol: string, sql: string) => {
  await db.exec(`set role ${rol}`)
  try {
    return await db.query<Record<string, unknown>>(sql)
  } finally {
    await db.exec("reset role")
  }
}
const h = (c: string) => c.repeat(64)
const insertar = (sesion: string, resto: string) =>
  como("service_role", `insert into public.mr_reportes
    (id, sesion_hash, ruta_id, creado_en, actualizado_en, tipo, lat, lng, vence_en)
    values (gen_random_uuid(), '${sesion}', '101', now(), now(), ${resto})`)
const EN_20 = "now() + interval '20 minutes'"

beforeAll(async () => {
  // Roles y privilegios por defecto, igual que en Supabase.
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    grant usage on schema public to anon, authenticated, service_role;
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
    alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
  `)
  await db.exec(readFileSync("supabase/migrations/20261222000100_mr_reportes.sql", "utf8"))
}, 60_000)
beforeEach(() => db.exec("truncate public.mr_reportes, public.mr_limites"))
afterAll(() => db.close())

describe.each(["anon", "authenticated"])("%s no tiene acceso", (rol) => {
  it.each([
    "select * from public.mr_reportes",
    "delete from public.mr_reportes",
    "update public.mr_reportes set ruta_id = '102'",
    "select * from public.mr_limites",
    "select public.mr_consumir_limite('a', 1, 1)",
    "select public.mr_limpiar()",
  ])("%s", async (sql) => {
    await expect(como(rol, sql)).rejects.toThrow(/permission denied/)
  })
})

it("RLS queda activo y sin políticas", async () => {
  const { rows } = await db.query(
    "select relrowsecurity from pg_class where relname in ('mr_reportes', 'mr_limites')")
  expect(rows).toEqual([{ relrowsecurity: true }, { relrowsecurity: true }])
  expect((await db.query("select * from pg_policies")).rows).toEqual([])
})

describe("restricciones", () => {
  it("acepta reportes válidos y uno solo por sesión", async () => {
    await insertar(h("a"), `'en_bus', 12.1, -86.2, ${EN_20}`)
    await insertar(h("b"), `'esperando', null, null, ${EN_20}`)
    await expect(insertar(h("a"), `'esperando', null, null, ${EN_20}`)).rejects.toThrow(/unique/)
  })
  it.each([
    ["esperando con ubicación", `'esperando', 12.1, -86.2, ${EN_20}`],
    ["en el bus sin ubicación", `'en_bus', null, null, ${EN_20}`],
    ["fuera de Managua", `'en_bus', 9.9, -84.1, ${EN_20}`],
    ["más de 2 horas", "'esperando', null, null, now() + interval '3 hours'"],
  ])("rechaza %s", async (_, resto) => {
    await expect(insertar(h("a"), resto)).rejects.toThrow(/check constraint/)
  })
})

describe("límite y limpieza", () => {
  const consumir = async () =>
    (await como("service_role", "select public.mr_consumir_limite('k', 2, 60) as ok")).rows[0].ok
  it("corta al pasar el máximo y se reinicia al terminar la ventana", async () => {
    expect([await consumir(), await consumir(), await consumir()]).toEqual([true, true, false])
    await db.exec("update public.mr_limites set ventana_fin = now() - interval '1 second'")
    expect(await consumir()).toBe(true)
  })
  it("borra solo lo vencido", async () => {
    await insertar(h("a"), `'esperando', null, null, ${EN_20}`)
    await insertar(h("b"), `'esperando', null, null, ${EN_20}`)
    await db.exec(`update public.mr_reportes set creado_en = now() - interval '1 hour',
      vence_en = now() - interval '1 minute' where sesion_hash = '${h("b")}'`)
    await como("service_role", "select public.mr_limpiar()")
    expect((await db.query("select sesion_hash from public.mr_reportes")).rows).toEqual([{ sesion_hash: h("a") }])
  })
})
