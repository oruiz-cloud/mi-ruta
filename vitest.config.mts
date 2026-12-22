import { fileURLToPath } from "node:url"
import { defineConfig } from "vitest/config"

const raiz = fileURLToPath(new URL(".", import.meta.url))

export default defineConfig({
  resolve: {
    alias: [
      { find: /^@\//, replacement: raiz },
      // Fuera de Next, `server-only` lanza un error al importarse.
      { find: "server-only", replacement: `${raiz}node_modules/server-only/empty.js` },
    ],
  },
  test: {
    include: ["pruebas/**/*.test.ts"],
    env: {
      SUPABASE_URL: "http://localhost:1",
      SUPABASE_SECRET_KEY: "clave-falsa-solo-para-pruebas",
      SESION_SECRETO: "secreto-falso-solo-para-pruebas-0123456789",
    },
  },
})
