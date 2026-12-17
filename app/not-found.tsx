import Link from "next/link"
import { IconoPin, Insignia } from "@/components/Iconos"
import { clasesBoton } from "@/components/Boton"

export default function NotFound() {
  return (
    <main className="anim-fundido-cruzado flex h-dvh flex-col items-center justify-center bg-surface px-4 text-center">
      <Insignia tamano={96}>
        <IconoPin size={48} strokeWidth={1.75} />
      </Insignia>
      <h1 className="mb-3 text-headline-medium text-on-surface">Página no encontrada</h1>
      <p className="mb-10 max-w-[36ch] text-body-large text-on-surface-variant">
        Esta dirección no existe en Mi Ruta.
      </p>
      <Link href="/" className={clasesBoton("primaria", "grande")}>
        Volver al inicio
      </Link>
    </main>
  )
}
