type Variante = "exito" | "error" | "advertencia"

// Snackbar de Material 3 (design.md §8). El éxito usa la superficie inversa,
// como el snackbar estándar de Android; error y aviso usan sus contenedores.
const clases: Record<Variante, string> = {
  exito: "bg-inverse-surface text-inverse-on-surface shadow-elev-3",
  error: "bg-error-container text-on-error-container border border-error/25",
  advertencia: "bg-tertiary-container text-on-tertiary-container border border-tertiary/30",
}

export default function BannerFlotante({
  variante, icono, children, accion,
}: { variante: Variante; icono: React.ReactNode; children: React.ReactNode; accion?: React.ReactNode }) {
  return (
    <div
      role={variante === "error" ? "alert" : "status"}
      className={`anim-snackbar w-full rounded-md px-4 py-3 ${clases[variante]}`}
    >
      <p className="m-0 flex min-h-6 items-center justify-center gap-2 text-center text-body-large font-semibold">
        <span aria-hidden className="flex shrink-0">{icono}</span>
        <span className="tabular-nums">{children}</span>
      </p>
      {accion && <div className="mt-2 flex justify-center">{accion}</div>}
    </div>
  )
}
