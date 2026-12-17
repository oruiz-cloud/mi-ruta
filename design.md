# design.md — Mi Ruta

Fuente única de verdad visual de Mi Ruta. Se basa en **Material Design 3** (el estándar del
sistema Android) y en la sección 10 de `SPEC.md`: uso de pie, con una mano, al sol y en
celulares de gama baja.

Los valores de este archivo viven en código en dos lugares, y deben coincidir:

| Plataforma | Archivo |
|---|---|
| Prototipo web (Next.js + Tailwind v4) | `app/globals.css` (`@theme`) y `lib/tokens.ts` (solo para lo que necesita JS, como Leaflet) |
| App Flutter | `lib/core/tema.dart` |

Regla: **ningún color, tamaño, radio, sombra, duración ni curva escrito a mano** en
componentes. Si falta un valor, se agrega aquí primero y luego al archivo de tokens.

---

## 1. Principios

1. **Una mano, de pie.** Acciones principales abajo, al alcance del pulgar. Nada importante
   en la franja superior salvo el estado.
2. **Legible al sol.** Todo texto cumple WCAG AA (4.5:1). Los bordes y controles, 3:1.
3. **Tocar sin fallar.** Ningún objetivo táctil mide menos de 48 × 48 dp.
4. **Movimiento con propósito.** Cada animación explica de dónde viene o a dónde va algo.
   Ninguna anima solo por decorar, y todas respetan "reducir movimiento".

---

## 2. Grilla y espaciado

Unidad base: **4 dp**. Todo margen, relleno, separación y tamaño es múltiplo de 4; los
bloques grandes, múltiplos de 8.

| Token | dp | Tailwind | Flutter (`Espacio`) | Uso |
|---|---|---|---|---|
| `espacio-1` | 4 | `1` | `x1` | Ajustes finos (icono ↔ texto en chips) |
| `espacio-2` | 8 | `2` | `x2` | Separación entre elementos relacionados |
| `espacio-3` | 12 | `3` | `x3` | Separación entre botones apilados |
| `espacio-4` | 16 | `4` | `x4` | **Margen de pantalla**, relleno de tarjetas |
| `espacio-6` | 24 | `6` | `x6` | Entre bloques de contenido |
| `espacio-8` | 32 | `8` | `x8` | Entre secciones |
| `espacio-10` | 40 | `10` | `x10` | Antes de la acción principal en pantallas centradas |
| `espacio-12` | 48 | `12` | `x12` | Objetivo táctil mínimo |
| `espacio-16` | 64 | `16` | `x16` | Botón grande |

### Grilla de diseño (ventana compacta, < 600 dp)

- **4 columnas**, **márgenes de 16 dp**, **canales (gutters) de 16 dp**.
- El texto de lectura se limita a ~36 caracteres de ancho (`max-w-[36ch]`) en pantallas
  centradas (onboarding, permisos, errores).
- En pantallas anchas la app se muestra dentro de un marco de 428 dp (no se estira).
- Bordes seguros: el área inferior suma `env(safe-area-inset-bottom)` para no quedar bajo
  la barra de gestos de Android.

---

## 3. Tamaños y objetivos táctiles

| Elemento | Alto | Ancho mínimo | Radio | Notas |
|---|---|---|---|---|
| Botón grande (acción principal) | 64 dp | 100 % | 16 dp | "Estoy en el bus", "Confirmar" |
| Botón mediano | 56 dp | 100 % o `flex-1` | 16 dp | Pares de acciones |
| Botón chico / texto | 48 dp | 48 dp | completo | Acciones secundarias ("Cambiar ruta", "Saltar") |
| FAB (centrar mapa) | 56 dp | 56 dp | 16 dp | Esquina inferior derecha del mapa |
| Fila de lista / selector | 56 dp | 100 % | — | Selector de rutas |
| Campo de texto | 56 dp | 100 % | 12 dp (`md`) | Buscador de ruta |
| Asa de la hoja inferior | 4 dp (visual) | 32 dp | completo | Zona táctil de 48 dp |
| Icono en botón | 20 dp | — | — | — |
| Insignia de pantalla | 112 dp (onboarding) / 96 dp (estados) | — | completo | — |

Los botones de 56/64 dp con radio de 16 dp siguen la variante "cuadrada" de M3 Expressive
para tamaños medianos. Los botones de 48 dp usan radio completo (píldora), como el botón
estándar de M3.

---

## 4. Color

Roles de color de Material 3. Contraste medido contra el fondo indicado.

| Rol | Hex | Uso | Contraste |
|---|---|---|---|
| `primary` | `#0B6E4F` | Botón principal, texto de acción, foco | blanco sobre él: **6.25:1** |
| `on-primary` | `#FFFFFF` | Texto sobre `primary` | — |
| `primary-container` | `#D3EFE3` | Fondo de insignias y chips activos | — |
| `on-primary-container` | `#00513A` | Texto sobre `primary-container` | 7.70:1 |
| `marca` | `#0E9F6E` | **Solo decorativo, nunca texto**: marcadores del mapa, punto "en vivo", logo | 3.39:1 con blanco (no apto para texto) |
| `tertiary` | `#B45309` | Avisos (reporte por vencer) | blanco sobre él: 5.02:1 |
| `on-tertiary` | `#FFFFFF` | — | — |
| `tertiary-container` | `#FEF3E2` | Fondo de aviso | — |
| `on-tertiary-container` | `#92400E` | Texto de aviso | 6.46:1 |
| `error` | `#B3261E` | Errores, ubicación bloqueada | 5.55:1 sobre su contenedor |
| `on-error` | `#FFFFFF` | — | — |
| `error-container` | `#FCE8E6` | Fondo de error | — |
| `on-error-container` | `#8C1D18` | Texto de error | 7.74:1 |
| `surface` | `#FAFAF8` | Fondo de la app | — |
| `surface-container-lowest` | `#FFFFFF` | Hojas, tarjetas sobre el mapa | — |
| `surface-container` | `#F0F1EE` | Chips neutros | — |
| `surface-container-high` | `#E4E4E0` | FAB, fondo del marco en escritorio | — |
| `on-surface` | `#14171A` | Texto principal | 17.2:1 |
| `on-surface-variant` | `#5C6470` | Texto secundario | 5.72:1 |
| `outline` | `#8B929C` | Bordes de controles, marcadores de otras rutas | 3.0:1 (solo bordes) |
| `outline-variant` | `#E4E4E0` | Divisores, bordes suaves | — |
| `inverse-surface` | `#2B2F33` | Snackbar | — |
| `inverse-on-surface` | `#F2F2EF` | Texto del snackbar | 12.0:1 |
| `scrim` | `#000000` al 40 % | Fondo detrás de la hoja | — |

Cambio respecto a la versión anterior: el verde de acción pasó de `#0E9F6E` (3.4:1 con
blanco, falla AA) a `#0B6E4F`, el mismo verde semilla de la app Flutter. El verde claro
queda como color de marca solo para elementos que no son texto.

### Estados (state layers de M3)

Sobre cualquier superficie interactiva se superpone el color del contenido con esta opacidad:

| Estado | Opacidad |
|---|---|
| Hover (solo con puntero) | 8 % |
| Foco | 10 % + anillo de 3 dp en `primary` |
| Presionado | 10 % |
| Arrastrado | 16 % |
| Deshabilitado | contenedor `on-surface` 12 %, contenido `on-surface` 38 % |

---

## 5. Tipografía

Escala de tipo de M3 con la fuente Geist (web) o Roboto (Flutter). Los títulos usan peso 700
por marca; el resto, los pesos de M3.

| Token | Tamaño / interlineado (dp) | Peso | Uso |
|---|---|---|---|
| `display-small` | 36 / 44 | 700 | Número de ruta seleccionado |
| `headline-medium` | 28 / 36 | 700 | Título de pantalla |
| `headline-small` | 24 / 32 | 700 | — |
| `title-large` | 22 / 28 | 700 | Título de hoja, texto de botón grande |
| `title-medium` | 16 / 24 | 600 | Texto de botón mediano, tarjeta de estado |
| `body-large` | 16 / 24 | 400 | Párrafos, campo de texto, snackbar |
| `body-medium` | 14 / 20 | 400 | Texto de apoyo |
| `label-large` | 14 / 20 | 600 | Botón chico, botón de texto |
| `label-medium` | 12 / 16 | 600 | Chips ("Sin actividad", "3 activos") |

Los números usan cifras tabulares (`tabular-nums`) para que no salten al cambiar.

---

## 6. Forma

| Token | Radio | Uso |
|---|---|---|
| `xs` | 4 dp | — |
| `sm` | 8 dp | Chips |
| `md` | 12 dp | Campos de texto, popups del mapa, snackbar |
| `lg` | 16 dp | Botones de 56/64 dp, FAB, tarjeta de estado |
| `xl` | 28 dp | Hoja inferior (esquinas superiores), borde inferior del mapa |
| `full` | — | Botones de 48 dp, asa, insignias |

---

## 7. Elevación

| Nivel | Sombra | Uso |
|---|---|---|
| 0 | ninguna | Botones en reposo |
| 1 | `0 1px 2px rgb(0 0 0/.3), 0 1px 3px 1px rgb(0 0 0/.15)` | Botón principal en hover, mapa |
| 2 | `0 1px 2px rgb(0 0 0/.3), 0 2px 6px 2px rgb(0 0 0/.15)` | Tarjeta de estado sobre el mapa |
| 3 | `0 1px 3px rgb(0 0 0/.3), 0 4px 8px 3px rgb(0 0 0/.15)` | FAB, snackbar |

---

## 8. Movimiento

### Duraciones (tokens de M3)

| Token | ms | Uso típico |
|---|---|---|
| `corta-1` | 50 | — |
| `corta-2` | 100 | — |
| `corta-3` | 150 | Capas de estado (hover/presionado), salida del snackbar |
| `corta-4` | 200 | Salida de la hoja inferior, cambio de selección en la lista |
| `media-1` | 250 | Regreso de la hoja al soltarla sin cerrar |
| `media-2` | 300 | Fundido entre pantallas, indicador de pasos |
| `media-4` | 400 | Entrada de la hoja inferior, entrada del snackbar |
| `larga-2` | 500 | Cambio de paso en el onboarding (eje compartido) |

### Curvas (easing de M3)

| Token | cubic-bezier | Cuándo |
|---|---|---|
| `standard` | `0.2, 0, 0, 1` | Cambios dentro de la pantalla (estados, selección) |
| `standard-decelerate` | `0, 0, 0, 1` | Algo pequeño que entra |
| `standard-accelerate` | `0.3, 0, 1, 1` | Algo pequeño que sale |
| `emphasized-decelerate` | `0.05, 0.7, 0.1, 1` | **Entradas** importantes: pantallas, hoja, snackbar |
| `emphasized-accelerate` | `0.3, 0, 0.8, 0.15` | **Salidas** importantes: cerrar hoja |

Regla: lo que entra desacelera (llega suave); lo que sale acelera (se va rápido). Las
salidas duran menos que las entradas.

### Patrones de transición

| Patrón M3 | Dónde | Cómo |
|---|---|---|
| **Eje compartido X** | Pasos del onboarding | Entra desde +30 dp en X con fundido, `larga-2`, `emphasized-decelerate` |
| **Fundido cruzado (fade through)** | Onboarding → permiso → mapa | Escala 0.92 → 1 y fundido, `media-2`, `emphasized-decelerate`, 90 ms de retraso |
| **Hoja inferior modal** | Selector de rutas | Entra desde abajo (`media-4`, `emphasized-decelerate`); sale hacia abajo (`corta-4`, `emphasized-accelerate`). El scrim se funde en paralelo. Se cierra arrastrando el asa hacia abajo (más de 120 dp o más de 800 dp/s), tocando el scrim o con "atrás" |
| **Snackbar** | Confirmación, errores, aviso de vencimiento | Sube 16 dp con fundido (`media-4`, `emphasized-decelerate`); el FAB se desplaza hacia arriba para dejarle lugar |
| **Contenedor** | Indicador de pasos | El punto activo se alarga a 24 dp (`media-2`, `standard`) |
| **Pulso "en vivo"** | Punto de reporte activo y marcadores | Opacidad 1 → 0.4, 1.6–2.2 s, infinito. Se desactiva con "reducir movimiento" |

### Scroll

- **Selector de rutas:** lista con desplazamiento nativo y **ajuste (scroll snap)** al
  centro de cada fila de 56 dp. Así el lanzamiento con inercia, la rueda del mouse y el
  teclado funcionan igual que el `NumberPicker` de Android. Vibración de 8 ms al cambiar de
  ruta. Buscar un número desplaza la lista con animación suave.
- `overscroll-behavior: contain` en listas y hojas para que el scroll no se escape al
  fondo; `none` en la página para evitar el "tirar para recargar" sobre el mapa.
- El mapa sigue la posición propia **hasta que la persona lo arrastra**. Después no se
  vuelve a mover solo; el FAB "Centrar" lo devuelve con un vuelo de 400 ms.
- En Flutter, el efecto de borde es el estiramiento de Android 12+
  (`StretchingOverscrollIndicator`, por defecto con Material 3).

### Reducir movimiento

Con `prefers-reduced-motion: reduce` (web) o `MediaQuery.disableAnimations` (Flutter):
todas las animaciones duran ~0 ms, los pulsos se detienen y el desplazamiento es instantáneo.

---

## 9. Componentes

| Componente | Variantes | Archivo web |
|---|---|---|
| Botón | `primaria` (filled), `contorno` (outlined de acento), `secundaria` (outlined neutro), `texto`, `advertencia` (filled terciario) × `grande` / `mediano` / `chico` | `components/Boton.tsx` |
| Snackbar | `exito` (superficie inversa), `error`, `advertencia` (con acción opcional) | `components/BannerFlotante.tsx` |
| Insignia | `primario`, `error` | `components/Iconos.tsx` |
| FAB | Centrar en mi ubicación | `app/page.tsx` |
| Hoja inferior | Selector de rutas | `app/page.tsx` + `app/globals.css` |
