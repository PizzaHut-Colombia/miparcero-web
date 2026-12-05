import { formatCOP } from "../lib/supabaseClient";

export default function ObraPhasesCard({ fases, registrosCount, isDirector, loading }) {
  const avgProgress =
    fases.length > 0
      ? Math.round(fases.reduce((acc, f) => acc + (Number(f.progress) || 0), 0) / fases.length)
      : 0;
  const totalBudget = fases.reduce((acc, f) => acc + (Number(f.budget) || 0), 0);
  const totalSpent = fases.reduce((acc, f) => acc + (Number(f.spent) || 0), 0);

  return (
    <>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
          <span className="text-xs text-zinc-400">Avance Físico Global</span>
          <p className="mt-1 text-2xl font-extrabold text-amber-400">{avgProgress}%</p>
        </div>

        {isDirector && (
          <>
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
              <span className="text-xs text-zinc-400">Presupuesto Aprobado</span>
              <p className="mt-1 text-xl font-extrabold text-white">{formatCOP(totalBudget)}</p>
            </div>
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
              <span className="text-xs text-zinc-400">Ejecutado Real</span>
              <p className="mt-1 text-xl font-extrabold text-emerald-400">{formatCOP(totalSpent)}</p>
            </div>
          </>
        )}

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
          <span className="text-xs text-zinc-400">Reportes y Facturas en Vivo</span>
          <p className="mt-1 text-2xl font-extrabold text-violet-400">{registrosCount}</p>
        </div>
      </div>

      <div className="space-y-4 rounded-3xl border border-zinc-800 bg-zinc-900/50 p-5 lg:col-span-6">
        <h2 className="text-sm font-bold text-white">Avance por Fase Constructiva</h2>
        {loading ? (
          <p className="text-xs text-zinc-500">Sincronizando con Supabase...</p>
        ) : (
          <div className="space-y-4">
            {fases.map((f) => (
              <div key={f.id} className="rounded-2xl border border-zinc-800 bg-zinc-950/80 p-3.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-zinc-100">{f.name}</span>
                  <span className="font-extrabold text-amber-400">{f.progress}%</span>
                </div>
                <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-zinc-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-500 to-emerald-500 transition-all duration-500"
                    style={{ width: `${Math.min(100, f.progress)}%` }}
                  />
                </div>
                {isDirector && (
                  <div className="mt-2 flex justify-between text-[11px] text-zinc-400">
                    <span>Ejecutado: {formatCOP(f.spent)}</span>
                    <span>Presupuesto: {formatCOP(f.budget)}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
