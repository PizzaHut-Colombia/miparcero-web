import { useState } from "react";
import { Plus } from "lucide-react";
import { formatCOP } from "../lib/supabaseClient";

export default function ObraManoObraTab({
  contratos,
  jornales,
  canSeeMoney,
  canEdit,
  selectedFaseId,
  onAdminAction,
}) {
  const [jornalForm, setJornalForm] = useState({
    fase_id: "cimentacion",
    oficiales: 1,
    ayudantes: 2,
    observacion: "",
  });

  const handleJornalSubmit = async (e) => {
    e.preventDefault();
    await onAdminAction("create_jornal", {
      ...jornalForm,
      fase_id: selectedFaseId || jornalForm.fase_id,
    });
    setJornalForm({ ...jornalForm, observacion: "" });
  };

  return (
    <div className="mt-4 space-y-5">
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400">
          Contratos por Destajo / Medida (m², ml, punto)
        </h3>
        {contratos.length === 0 ? (
          <p className="mt-2 text-xs text-zinc-500">
            No hay subcontratos en esta fase.
          </p>
        ) : (
          <div className="mt-2.5 space-y-2.5">
            {contratos.map((c) => {
              const pct =
                c.cantidad_total > 0
                  ? Math.round((c.cantidad_ejecutada / c.cantidad_total) * 100)
                  : 0;
              const bruto =
                Number(c.cantidad_ejecutada) * Number(c.valor_unitario);
              const rete = bruto * ((Number(c.retegarantia_pct) || 0) / 100);
              const neto = bruto - rete;

              return (
                <div
                  key={c.id}
                  className="rounded-2xl border border-zinc-800 bg-zinc-950 p-3.5 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <p className="font-bold text-white">{c.descripcion}</p>
                    <span className="font-extrabold text-amber-400">
                      {c.cantidad_ejecutada} / {c.cantidad_total} {c.unidad} (
                      {pct}%)
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-zinc-400">
                    Encargado: {c.encargado} • Fase: {c.fase_id}
                  </p>
                  {canSeeMoney && (
                    <div className="mt-2 flex flex-wrap justify-between gap-2 border-t border-zinc-800 pt-2 text-[11px]">
                      <span className="text-zinc-300">
                        Tarifa: {formatCOP(c.valor_unitario)}/{c.unidad}
                      </span>
                      <span className="text-zinc-400">
                        Retegarantía ({c.retegarantia_pct}%): {formatCOP(rete)}
                      </span>
                      <span className="font-bold text-emerald-400">
                        Neto Causado: {formatCOP(neto)}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="border-t border-zinc-800 pt-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-400">
          Jornales Diarios de Cuadrilla
        </h3>

        {canEdit && (
          <form
            onSubmit={handleJornalSubmit}
            className="mt-2.5 grid gap-2 rounded-2xl border border-zinc-800 bg-zinc-950/90 p-3 sm:grid-cols-4"
          >
            <div>
              <label className="text-[10px] text-zinc-400">Oficiales</label>
              <input
                type="number"
                min={0}
                value={jornalForm.oficiales}
                onChange={(e) =>
                  setJornalForm({ ...jornalForm, oficiales: e.target.value })
                }
                className="mt-0.5 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-2 py-1 text-xs text-white"
              />
            </div>
            <div>
              <label className="text-[10px] text-zinc-400">Ayudantes</label>
              <input
                type="number"
                min={0}
                value={jornalForm.ayudantes}
                onChange={(e) =>
                  setJornalForm({ ...jornalForm, ayudantes: e.target.value })
                }
                className="mt-0.5 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-2 py-1 text-xs text-white"
              />
            </div>
            <div>
              <label className="text-[10px] text-zinc-400">Actividad</label>
              <input
                type="text"
                placeholder="Ej. Fundida vigas"
                value={jornalForm.observacion}
                onChange={(e) =>
                  setJornalForm({ ...jornalForm, observacion: e.target.value })
                }
                className="mt-0.5 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-2 py-1 text-xs text-white"
              />
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                className="flex w-full items-center justify-center gap-1 rounded-lg bg-cyan-500 py-1.5 text-xs font-extrabold text-zinc-950"
              >
                <Plus className="h-3.5 w-3.5" /> Registrar Día
              </button>
            </div>
          </form>
        )}

        <div className="mt-3 max-h-48 space-y-2 overflow-y-auto pr-1">
          {jornales.map((j) => (
            <div
              key={j.id}
              className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs"
            >
              <div>
                <p className="font-semibold text-zinc-100">
                  {j.oficiales} Oficial(es) + {j.ayudantes} Ayudante(s)
                  <span className="ml-2 text-[10px] text-zinc-500">
                    ({j.fecha} • {j.fase_id})
                  </span>
                </p>
                <p className="text-[11px] text-zinc-400">
                  Reportó: {j.maestro_reporta}{" "}
                  {j.observacion ? `• ${j.observacion}` : ""}
                </p>
              </div>
              {canSeeMoney && (
                <span className="font-bold text-emerald-400">
                  {formatCOP(j.total_dia)}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

