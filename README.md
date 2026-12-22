# Mi Ruta

PWA de transporte público para Managua. Los usuarios reportan si están "en el bus" o "esperando"
una ruta, y ven en un mapa en tiempo real dónde está la actividad reciente de cada ruta.

## Arquitectura

Monolito modular: una sola app y un solo despliegue, dividida en módulos con límites verificados.

```
Navegador ──► /api/* ──► servicio ──► repositorio ──► Supabase (RLS cerrado)
 UI + GPS     valida,     reglas        único acceso
 sin claves   limita      del negocio   a datos
```

| Carpeta | Qué contiene |
|---|---|
| `app/` | Composición: la página, las rutas HTTP y el service worker |
| `modules/rutas` | Catálogo y selector de rutas |
| `modules/reportes` | Contrato (zod), dominio, `servidor/`, `cliente/` y `ui/` |
| `modules/ubicacion` | Permiso, GPS y límites de Managua |
| `modules/mapa`, `modules/onboarding` | Mapa Leaflet y bienvenida |
| `compartido/ui` | Componentes sin lógica de negocio |
| `servidor/` | Entorno, base, sesión, límites y HTTP (`server-only`) |
| `supabase/migrations` | Esquema y permisos |
| `pruebas/` | Dominio, API y SQL (Postgres en memoria) |

**Reglas (las aplica `npm run lint`):**
- Un módulo se usa desde afuera solo por `index.ts` (cliente) o `server.ts` (servidor).
- Solo los repositorios y `servidor/limites.ts` acceden a la base; solo `servidor/entorno.ts` lee variables de entorno.
- `compartido/` y `servidor/` no dependen de los módulos, y nadie depende de `app/`.

**Agregar un módulo:** crear `modules/<nombre>/index.ts`. Si guarda datos, sumar `server.ts`,
`servidor/repositorio.ts` y una migración con RLS activo y `revoke` a `anon` y `authenticated`.

## Seguridad

- El navegador no conoce ninguna clave de Supabase ni accede a la base.
- Sesión anónima en cookie `HttpOnly`; en la base solo se guarda su HMAC. La API resuelve el reporte propio
  desde la cookie y nunca acepta un id para modificar.
- Quien espera no envía su ubicación. La del bus se redondea a unos 11 m, vence a los 20 min sin señal
  (máximo 2 h) y no se guarda historial.
- Límites de uso por sesión e IP en `servidor/limites.ts`; cabeceras y CSP en `next.config.ts`.
- **Límite conocido:** esto acota el abuso, pero no demuestra que alguien vaya realmente en el bus.

## Stack

- **Next.js 16** (App Router) + **React 19**, TypeScript, zod
- **Supabase** (Postgres), solo desde el servidor. El mapa consulta la actividad cada 10 s
- **Leaflet / react-leaflet** para el mapa
- **Serwist** para el service worker (PWA instalable, `app/sw.ts` → `public/sw.js`)
- **Tailwind CSS v4** (tokens en `app/globals.css`)

## Desarrollo

```bash
npm install
cp .env.example .env.local   # y completar los valores
npm run dev        # Turbopack, service worker deshabilitado en dev
npm run build      # Webpack: Serwist lo necesita para generar public/sw.js
npm run lint && npm test && npm run typecheck
```

## Base de datos

Ejecutar en orden los archivos de `supabase/migrations/` en el SQL Editor de Supabase.
`supabase/manual/` contiene operaciones irreversibles que se corren a mano.

## Despliegue

Vercel, vía GitHub: un push a `master` publica en `mi-ruta-sable.vercel.app`. Antes de publicar deben
existir las migraciones y las tres variables de `.env.example` en Vercel (Production y Preview).
Usar un `SESION_SECRETO` distinto en cada entorno.
