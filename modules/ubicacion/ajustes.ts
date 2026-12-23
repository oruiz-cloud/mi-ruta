export type Sistema = "android" | "ios" | "otro"

export function detectarSistema(userAgent: string, puntosTactiles = 0): Sistema {
  if (/android/i.test(userAgent)) return "android"
  // El iPad se presenta como Mac; se distingue por la pantalla táctil.
  if (/iphone|ipad|ipod/i.test(userAgent) || (/macintosh/i.test(userAgent) && puntosTactiles > 1)) return "ios"
  return "otro"
}

// Solo Android deja abrir los ajustes desde una web, y no en todas sus versiones
// (Android 12 lo ignora): por eso los pasos escritos se muestran siempre.
export const AJUSTES_UBICACION_ANDROID = "intent:#Intent;action=android.settings.LOCATION_SOURCE_SETTINGS;end"

export const PASOS: Record<Sistema, string[]> = {
  android: [
    "En los ajustes del teléfono, encendé Ubicación.",
    "Ahí mismo, en los permisos de apps, permitila para tu navegador.",
    "Si sigue bloqueada, tocá el ícono junto a la dirección de esta página y, en Permisos, permití Ubicación.",
  ],
  ios: [
    "Abrí Ajustes → Privacidad y seguridad → Localización y encendela.",
    "En esa lista, tocá tu navegador (Safari aparece como Sitios web de Safari) y elegí Al usar la app.",
    "Volvé a Mi Ruta y tocá el botón de abajo.",
  ],
  otro: [
    "Tocá el ícono junto a la dirección de esta página.",
    "En los permisos, permití Ubicación.",
  ],
}
