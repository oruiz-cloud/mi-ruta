import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// --- Límites del monolito modular -----------------------------------------
// Cada módulo se usa solo por su `index.ts` (cliente) o su `server.ts`.
const interiores = {
  regex: "^@/modules/[^/]+/(?!server$)",
  message: "Importá el módulo por su index o su server.ts, no sus archivos internos.",
};
const db = {
  regex: "^@/servidor/db$",
  message: "Solo los repositorios y servidor/limites.ts acceden a la base de datos.",
};
const app = { regex: "^@/app(/|$)", message: "app/ compone; nadie depende de app/." };
const modulos = { regex: "^@/modules(/|$)", message: "Esta capa no puede depender de los módulos." };
const servidor = { regex: "^@/servidor(/|$)", message: "La UI compartida no puede usar código de servidor." };
const salir = (regex) => ({ regex, message: "Para salir del módulo usá el alias @/modules/<nombre>." });

const limitar = (files, ...patterns) => ({
  files,
  rules: { "no-restricted-imports": ["error", { patterns }] },
});

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // En flat config el último bloque que coincide reemplaza la regla completa.
  limitar(["app/**/*.{ts,tsx}"], interiores, db),
  limitar(["compartido/**/*.{ts,tsx}"], modulos, app, servidor),
  limitar(["servidor/**/*.ts"], modulos, app, { regex: "/db$", message: db.message }),
  limitar(["servidor/limites.ts"], modulos, app),
  limitar(["modules/*/*.{ts,tsx}"], interiores, db, app, salir("^\\.\\./")),
  limitar(["modules/*/*/**/*.{ts,tsx}"], interiores, db, app, salir("^\\.\\./\\.\\./")),
  limitar(["modules/*/servidor/repositorio.ts"], interiores, app, salir("^\\.\\./\\.\\./")),
  {
    files: ["app/**/*.{ts,tsx}", "modules/**/*.{ts,tsx}", "compartido/**/*.{ts,tsx}", "servidor/**/*.ts"],
    ignores: ["servidor/entorno.ts", "**/*.test.ts"],
    rules: {
      "no-restricted-properties": ["error", {
        object: "process", property: "env", message: "Las variables de entorno se leen en servidor/entorno.ts.",
      }],
    },
  },
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Generado por Serwist en el build
    "public/sw.js",
    "public/swe-worker-*.js",
  ]),
]);

export default eslintConfig;
