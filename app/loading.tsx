// Indicador circular de progreso de M3: 48 dp, trazo de 4 dp, color primario.
export default function Loading() {
  return (
    <main className="flex h-dvh items-center justify-center bg-surface" aria-busy="true" aria-label="Cargando">
      <div className="anim-girar size-12 rounded-full border-4 border-outline-variant border-t-primary" />
    </main>
  )
}
