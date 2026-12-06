import { Filter, XCircle, Layers } from "lucide-react";
import { formatCOP } from "../lib/supabaseClient";

export default function ObraPhasesCard({
  fases,
  registrosCount,
  canSeeMoney,
  loading,
  selectedFaseId,
  onSelectFase,
}) {
  // Si hay una fase seleccionada, los KPIs muestran los datos exclusivos de esa fase
  const activeFase = selectedFaseId ? fases.find((f) => f.id === selectedFaseId) : null;

  const displayProgress = activeFase
    ? Number(activeFase.progress) || 0
    : fases.length > 0
      ? Math.round(fases.reduce((acc, f) => acc + (Number(f.progress) || 0), 0) / fases.length)
      : 0;

  const displayBudget = activeFase
    ? Number(activeFase.budget) || 0
    : fases.reduce((acc, f) => acc + (Number(f.budget) || 0), 0);

  const displaySpent = activeFase
    ? Number(activeFase.spent) || 0
    : fases.reduce((acc, f) => acc + (Number(f.spent) || 0), 0);

  const saldoDisponible = displayBudget - displaySpent;

  return (
    <>
      {/* KPIs SUPERIORES DINÁMICOS (Cambian según la fase seleccionada y el rol) */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
          <span className="text-xs text-zinc-400">
            {activeFase ? `Avance: ${activeFase.name}` : "Avance Físico Global"}
          </span>
          <p className="mt-1 text-2xl font-extrabold text-amber-400">{displayProgress}%</p>
        </div>

        {canSeeMoney && (
          <>
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
              <span className="text-xs text-zinc-400">
                {activeFase ? "Presupuesto Fase" : "Presupuesto Aprobado"}
              </span>
              <p className="mt-1 text-xl font-extrabold text-white">{formatCOP(displayBudget)}</p>
            </div>
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
              <span className="text-xs text-zinc-400">
                {activeFase ? "Ejecutado Fase" : "Ejecutado Real"}
              </span>
              <p className="mt-1 text-xl font-extrabold text-emerald-400">{formatCOP(displaySpent)}</p>
              <p className={`mt-0.5 text-[11px] font-semibold ${saldoDisponible >= 0 ? "text-zinc-400" : "text-rose-400"}`}>
                Saldo: {formatCOP(saldoDisponible)}
              </p>
            </div>
          </>
        )}

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
          <span className="text-xs text-zinc-400">
            {activeFase ? "Movimientos en esta Fase" : "Reportes y Facturas en Vivo"}
          </span>
          <p className="mt-1 text-2xl font-extrabold text-violet-400">{registrosCount}</p>
        </div>
      </div>

      {/* TARJETAS INTERACTIVAS DE AVANCE POR FASE */}
      <div className="mt-6 space-y-4 rounded-3xl border border-zinc-800 bg-zinc-900/50 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-bold text-white">
            <Layers className="h-4 w-4 text-amber-400" />
            Avance por Fase Constructiva
            <span className="text-[11px] font-normal text-zinc-400">(Haz clic en una fase para filtrar)</span>
          </h2>

          {selectedFaseId && (
            <button
              type="button"
              onClick={() => onSelectFase(null)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-300 hover:bg-amber-500/25"
            >
              <Filter className="h-3.5 w-3.5" />
              Filtro activo: {activeFase?.name}
              <XCircle className="ml-1 h-3.5 w-3.5 text-amber-200" />
            </button>
          )}
        </div>

        {loading ? (
          <p className="text-xs text-zinc-500">Sincronizando con Supabase...</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {fases.map((f) => {
              const isSelected = selectedFaseId === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onSelectFase(isSelected ? null : f.id)}
                  className={`w-full rounded-2xl border p-3.5 text-left transition ${
                    isSelected
                      ? "border-amber-500 bg-amber-500/10 ring-1 ring-amber-500/40"
                      : "border-zinc-800 bg-zinc-950/80 hover:border-zinc-700"
                  }`}
                >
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
                  {canSeeMoney && (
                    <div className="mt-2 flex justify-between text-[11px] text-zinc-400">
                      <span>Ejecutado: {formatCOP(f.spent)}</span>
                      <span>Presupuesto: {formatCOP(f.budget)}</span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
