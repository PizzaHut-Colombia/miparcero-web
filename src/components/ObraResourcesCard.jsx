import { useState } from "react";
import { Package, Users, FileCheck2, Pencil, Check } from "lucide-react";
import { formatCOP } from "../lib/supabaseClient";

export default function ObraResourcesCard({ materiales, equipo, cotizaciones, onSaveMaterial }) {
  const [editingId, setEditingId] = useState(null);
  const [draftCost, setDraftCost] = useState(0);
  const [draftOrdered, setDraftOrdered] = useState(0);
  const [saving, setSaving] = useState(false);

  const startEdit = (m) => {
    setEditingId(m.id);
    setDraftCost(m.unit_cost);
    setDraftOrdered(m.ordered);
  };

  const confirmEdit = async (id) => {
    setSaving(true);
    await onSaveMaterial(id, { unit_cost: draftCost, ordered: draftOrdered });
    setSaving(false);
    setEditingId(null);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-zinc-800 bg-zinc-900/50 p-5">
        <h2 className="flex items-center gap-2 text-sm font-bold text-white">
          <Package className="h-4 w-4 text-amber-400" />
          Inventario y Costos Unitarios (Editable por Dirección)
        </h2>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-800 text-[11px] uppercase text-zinc-400">
                <th className="py-2">Material</th>
                <th className="py-2">Usado / Presup.</th>
                <th className="py-2">En Pedido</th>
                <th className="py-2 text-right">Costo Unit.</th>
                <th className="py-2 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {materiales.map((m) => {
                const isEditing = editingId === m.id;
                return (
                  <tr key={m.id}>
                    <td className="py-2.5 font-semibold text-zinc-100">{m.name}</td>
                    <td className="py-2.5 text-zinc-300">
                      {m.used} / {m.budgeted} {m.unit}
                    </td>
                    <td className="py-2.5">
                      {isEditing ? (
                        <input
                          type="number"
                          value={draftOrdered}
                          onChange={(e) => setDraftOrdered(Number(e.target.value) || 0)}
                          className="w-16 rounded border border-zinc-700 bg-zinc-950 px-2 py-1 text-cyan-300"
                        />
                      ) : (
                        <span className="font-medium text-cyan-400">+{m.ordered}</span>
                      )}
                    </td>
                    <td className="py-2.5 text-right">
                      {isEditing ? (
                        <input
                          type="number"
                          step={500}
                          value={draftCost}
                          onChange={(e) => setDraftCost(Number(e.target.value) || 0)}
                          className="w-24 rounded border border-zinc-700 bg-zinc-950 px-2 py-1 text-right font-bold text-emerald-300"
                        />
                      ) : (
                        <span className="font-bold text-emerald-400">{formatCOP(m.unit_cost)}</span>
                      )}
                    </td>
                    <td className="py-2.5 text-right">
                      {isEditing ? (
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => confirmEdit(m.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 px-2.5 py-1 text-[11px] font-bold text-emerald-300"
                        >
                          <Check className="h-3.5 w-3.5" /> Guardar
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => startEdit(m)}
                          className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 px-2 py-1 text-[11px] text-zinc-400 hover:text-white"
                        >
                          <Pencil className="h-3 w-3" /> Editar
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-3xl border border-zinc-800 bg-zinc-900/50 p-5">
        <h2 className="flex items-center gap-2 text-sm font-bold text-white">
          <Users className="h-4 w-4 text-violet-400" />
          Maestro y Submaestros Vinculados
        </h2>

        <div className="mt-4 space-y-2.5">
          {equipo.map((eq) => (
            <div
              key={eq.id}
              className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950/80 px-3 py-2 text-xs"
            >
              <div>
                <p className="font-bold text-white">{eq.name}</p>
                <p className="text-[11px] text-zinc-400">{eq.role} • {eq.specialty}</p>
              </div>
              <span className="rounded-lg bg-zinc-900 px-2 py-1 font-mono text-[11px] text-emerald-400">
                +{eq.phone}
              </span>
            </div>
          ))}
        </div>

        {cotizaciones.length > 0 && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-blue-500/30 bg-blue-950/20 px-3 py-2 text-xs text-blue-200">
            <FileCheck2 className="h-4 w-4 text-blue-400" />
            <span>Cotizaciones vía WhatsApp: <strong>{cotizaciones.length}</strong></span>
          </div>
        )}
      </div>
    </div>
  );
}
