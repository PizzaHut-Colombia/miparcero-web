import { useState } from "react";
import {
  Package,
  Users,
  Hammer,
  Settings,
  Pencil,
  Check,
  ShieldCheck,
  ShieldAlert,
} from "lucide-react";
import { formatCOP } from "../lib/supabaseClient";
import ObraManoObraTab from "./ObraManoObraTab";
import ObraAdminTab from "./ObraAdminTab";

export default function ObraResourcesCard({
  role,
  isSuperAdmin,
  isDirector,
  canSeeMoney,
  fases,
  selectedFaseId,
  materiales,
  contratos,
  jornales,
  equipo,
  onAdminAction,
}) {
  const [activeTab, setActiveTab] = useState("inventario");
  const [editingMatId, setEditingMatId] = useState(null);
  const [draftCost, setDraftCost] = useState(0);
  const [draftOrdered, setDraftOrdered] = useState(0);
  const [saving, setSaving] = useState(false);

  const isMaestro = role === "maestro" || role === "submaestro";

  const startEditMat = (m) => {
    setEditingMatId(m.id);
    setDraftCost(m.unit_cost);
    setDraftOrdered(m.ordered);
  };

  const confirmEditMat = async (id) => {
    setSaving(true);
    await onAdminAction("update_material", {
      id,
      unit_cost: draftCost,
      ordered: draftOrdered,
    });
    setSaving(false);
    setEditingMatId(null);
  };

  return (
    <div className="rounded-3xl border border-zinc-800 bg-zinc-900/50 p-5">
      <div className="flex flex-wrap gap-2 border-b border-zinc-800 pb-4">
        <button
          type="button"
          onClick={() => setActiveTab("inventario")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
            activeTab === "inventario"
              ? "bg-amber-500 text-zinc-950"
              : "bg-zinc-950 text-zinc-400 hover:text-white"
          }`}
        >
          <Package className="h-3.5 w-3.5" /> Inventario ({materiales.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("mano_obra")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
            activeTab === "mano_obra"
              ? "bg-amber-500 text-zinc-950"
              : "bg-zinc-950 text-zinc-400 hover:text-white"
          }`}
        >
          <Hammer className="h-3.5 w-3.5" /> Mano de Obra (
          {contratos.length + jornales.length})
        </button>

        {(isDirector || role === "inversionista") && (
          <button
            type="button"
            onClick={() => setActiveTab("equipo")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
              activeTab === "equipo"
                ? "bg-amber-500 text-zinc-950"
                : "bg-zinc-950 text-zinc-400 hover:text-white"
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            {isSuperAdmin
              ? `Equipo e Ingenieros (${equipo.length})`
              : `Cuadrilla (${equipo.length})`}
          </button>
        )}

        {isDirector && (
          <button
            type="button"
            onClick={() => setActiveTab("admin")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
              activeTab === "admin"
                ? "bg-emerald-500 text-zinc-950"
                : "border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20"
            }`}
          >
            <Settings className="h-3.5 w-3.5" /> Admin / Crear
          </button>
        )}
      </div>

      {activeTab === "inventario" && (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-800 text-[11px] uppercase text-zinc-400">
                <th className="py-2">Material</th>
                <th className="py-2">Usado / Comprado</th>
                <th className="py-2">En Pedido</th>
                {isDirector && <th className="py-2 text-right">Costo Unit.</th>}
                {isDirector && <th className="py-2 text-right">Acción</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {materiales.map((m) => {
                const isEditing = editingMatId === m.id;
                const disponible = Number(m.budgeted) - Number(m.used);
                const stockBajo =
                  Number(m.budgeted) > 0 &&
                  disponible / Number(m.budgeted) <= 0.15;

                return (
                  <tr key={m.id}>
                    <td className="py-2.5">
                      <p className="font-semibold text-zinc-100">{m.name}</p>
                      <span className="text-[10px] text-zinc-500">
                        Fase: {m.fase_id || "General"}
                      </span>
                    </td>
                    <td className="py-2.5">
                      <span
                        className={
                          stockBajo
                            ? "font-bold text-rose-400"
                            : "text-zinc-300"
                        }
                      >
                        {m.used} / {m.budgeted} {m.unit}
                      </span>
                      {stockBajo && (
                        <span className="ml-1.5 rounded bg-rose-500/20 px-1.5 py-0.5 text-[9px] text-rose-300">
                          Stock bajo
                        </span>
                      )}
                    </td>
                    <td className="py-2.5">
                      {isEditing ? (
                        <input
                          type="number"
                          value={draftOrdered}
                          onChange={(e) =>
                            setDraftOrdered(Number(e.target.value) || 0)
                          }
                          className="w-16 rounded border border-zinc-700 bg-zinc-950 px-2 py-1 text-cyan-300"
                        />
                      ) : (
                        <span className="font-medium text-cyan-400">
                          +{m.ordered}
                        </span>
                      )}
                    </td>
                    {isDirector && (
                      <td className="py-2.5 text-right">
                        {isEditing ? (
                          <input
                            type="number"
                            step={500}
                            value={draftCost}
                            onChange={(e) =>
                              setDraftCost(Number(e.target.value) || 0)
                            }
                            className="w-24 rounded border border-zinc-700 bg-zinc-950 px-2 py-1 text-right font-bold text-emerald-300"
                          />
                        ) : (
                          <span className="font-bold text-emerald-400">
                            {formatCOP(m.unit_cost)}
                          </span>
                        )}
                      </td>
                    )}
                    {isDirector && (
                      <td className="py-2.5 text-right">
                        {isEditing ? (
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => confirmEditMat(m.id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 px-2.5 py-1 text-[11px] font-bold text-emerald-300"
                          >
                            <Check className="h-3.5 w-3.5" /> Guardar
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => startEditMat(m)}
                            className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 px-2 py-1 text-[11px] text-zinc-400 hover:text-white"
                          >
                            <Pencil className="h-3 w-3" /> Editar
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === "mano_obra" && (
        <ObraManoObraTab
          contratos={contratos}
          jornales={jornales}
          canSeeMoney={canSeeMoney}
          canEdit={isDirector || isMaestro}
          selectedFaseId={selectedFaseId}
          onAdminAction={onAdminAction}
        />
      )}

      {activeTab === "equipo" && (
        <div className="mt-4 space-y-2.5">
          {equipo.map((eq) => (
            <div
              key={eq.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-950/80 px-3.5 py-2.5 text-xs"
            >
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-bold text-white">{eq.name}</p>
                  <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-300">
                    {eq.permiso}
                  </span>
                </div>
                <p className="text-[11px] text-zinc-400">
                  {eq.role} • {eq.specialty}{" "}
                  {eq.fase_id ? `• Fase: ${eq.fase_id}` : ""}
                </p>
              </div>

              <div className="flex items-center gap-2">
                {eq.arl_vigente ? (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 px-2 py-1 text-[10px] font-bold text-emerald-300">
                    <ShieldCheck className="h-3 w-3" /> ARL Activa
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-rose-500/15 px-2 py-1 text-[10px] font-bold text-rose-300">
                    <ShieldAlert className="h-3 w-3" /> ARL Pendiente
                  </span>
                )}

                {isDirector && (
                  <span className="rounded-lg bg-zinc-900 px-2 py-1 font-mono text-[11px] text-zinc-300">
                    +{eq.phone}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === "admin" && isDirector && (
        <ObraAdminTab
          isSuperAdmin={isSuperAdmin}
          fases={fases}
          onAdminAction={onAdminAction}
        />
      )}
    </div>
  );
}

