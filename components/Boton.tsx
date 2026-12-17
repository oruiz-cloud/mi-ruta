type Variante = "primaria" | "secundaria" | "contorno" | "texto" | "advertencia"
type Tamano = "grande" | "mediano" | "chico"

type Props = {
  onClick?: () => void
  disabled?: boolean
  variante?: Variante
  tamano?: Tamano
  full?: boolean
  className?: string
  "aria-label"?: string
  children: React.ReactNode
}

// Variantes de botón de Material 3 (design.md §9). Colores solo desde tokens.
const clasesVariante: Record<Variante, string> = {
  // Filled
  primaria: "bg-primary text-on-primary hover:shadow-elev-1",
  // Outlined neutro
  secundaria: "bg-surface-container-lowest text-on-surface border border-outline",
  // Outlined de acento (borde de 2 dp para que se lea al sol)
  contorno: "bg-surface-container-lowest text-primary border-2 border-primary",
  // Text
  texto: "bg-transparent text-primary",
  // Filled terciario
  advertencia: "bg-tertiary text-on-tertiary",
}

// Alto en múltiplos de 8 y objetivo táctil mínimo de 48 dp (design.md §3).
const clasesTamano: Record<Tamano, string> = {
  grande: "h-16 px-6 rounded-lg text-title-large",
  mediano: "h-14 px-6 rounded-lg text-title-medium",
  chico: "min-h-12 px-6 rounded-full text-label-large",
}

const base =
  "capa-estado inline-flex items-center justify-center gap-2 cursor-pointer " +
  "transition-shadow duration-(--duracion-corta-3) ease-standard " +
  "disabled:cursor-default disabled:shadow-none disabled:border-transparent " +
  "disabled:bg-on-surface/12 disabled:text-on-surface/38"

/** Clases del botón, para reusarlas en enlaces (<Link>) que se ven como botón. */
export function clasesBoton(variante: Variante = "primaria", tamano: Tamano = "grande", full = true) {
  return [base, clasesVariante[variante], clasesTamano[tamano], full ? "w-full" : ""].join(" ")
}

export default function Boton({
  onClick, disabled, variante = "primaria", tamano = "grande", full = true, className = "", children, ...resto
}: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={resto["aria-label"]}
      className={`${clasesBoton(variante, tamano, full)} ${className}`}
    >
      {children}
    </button>
  )
}
