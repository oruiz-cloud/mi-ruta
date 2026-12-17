"use client"

import { IconoAlerta, Insignia } from "@/components/Iconos"
import Boton from "@/components/Boton"

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="anim-fundido-cruzado flex h-dvh flex-col items-center justify-center bg-surface px-4 text-center">
      <Insignia tamano={96} tono="error">
        <IconoAlerta size={48} strokeWidth={1.75} />
      </Insignia>
      <h1 className="mb-3 text-headline-medium text-on-surface">Algo salió mal</h1>
      <p className="mb-10 max-w-[36ch] text-body-large text-on-surface-variant">
        Tuvimos un problema mostrando Mi Ruta. Intentá de nuevo.
      </p>
      <Boton onClick={reset}>Reintentar</Boton>
    </main>
  )
}
