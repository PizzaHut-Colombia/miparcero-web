import { useState } from "react";
import { Building2 } from "lucide-react";

export default function ObraAdminTab({ isSuperAdmin, fases, onAdminAction }) {
  const [obraForm, setObraForm] = useState({
    nombre: "",
    ubicacion: "Flandes, Tolima",
    cliente: "",
    presupuesto_total: 0,
  });

  const [faseForm, setFaseForm] = useState({ name: "", budget: 0 });

  const [equipoForm, setEquipoForm] = useState({
    name: "",
    phone: "",
    role: "Maestro",
    specialty: "Obra Gris",
    permiso: "maestro",
    fase_id: "cimentacion",
    pin: "",
    arl_vigente: true,
  });

  const [contratoForm, setContratoForm] = useState({
    fase_id: "mamposteria",
    encargado: "",
    descripcion: "",
    unidad: "m²",
    cantidad_total: 0,
    valor_unitario: 0,
    retegarantia_pct: 5,
  });

  const handleObraSubmit = async (e) => {
    e.preventDefault();
    await onAdminAction("upsert_obra", obraForm);
    setObraForm({
      nombre: "",
      ubicacion: "Flandes, Tolima",
      cliente: "",
      presupuesto_total: 0,
    });
  };

  const handleEquipoSubmit = async (e) => {
    e.preventDefault();
    await onAdminAction("upsert_equipo", equipoForm);
    setEquipoForm({ ...equipoForm, name: "", phone: "", pin: "" });
  };

  const handleContratoSubmit = async (e) => {
    e.preventDefault();
    await onAdminAction("create_contrato", contratoForm);
    setContratoForm({
      ...contratoForm,
      encargado: "",
      descripcion: "",
      cantidad_total: 0,
      valor_unitario: 0,
    });
  };

  const handleFaseSubmit = async (e) => {
    e.preventDefault();
    const slug = faseForm.name
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "_")
      .slice(0, 20);
    await onAdminAction("upsert_fase", {
      ...faseForm,
      id: slug,
      progress: 0,
      isNew: true,
    });
    setFaseForm({ name: "", budget: 0 });
  };
  return (
    <div className="mt-4 max-h-[540px] space-y-5 overflow-y-auto pr-1 text-xs">
      {isSuperAdmin && (
        <form
          onSubmit={handleObraSubmit}
          className="space-y-2 rounded-2xl border border-violet-500/30 bg-violet-950/15 p-3.5"
        >
          <p className="flex items-center gap-1.5 font-bold text-violet-300">
            <Building2 className="h-4 w-4" /> Crear Nueva Obra (SuperAdmin)
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            <input
              required
              placeholder="Nombre Proyecto"
              value={obraForm.nombre}
              onChange={(e) =>
                setObraForm({ ...obraForm, nombre: e.target.value })
              }
              className="rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-white"
            />
            <input
              placeholder="Ubicación"
              value={obraForm.ubicacion}
              onChange={(e) =>
                setObraForm({ ...obraForm, ubicacion: e.target.value })
              }
              className="rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-white"
            />
            <input
              placeholder="Cliente"
              value={obraForm.cliente}
              onChange={(e) =>
                setObraForm({ ...obraForm, cliente: e.target.value })
              }
              className="rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-white"
            />
            <input
              type="number"
              placeholder="Presupuesto COP"
              value={obraForm.presupuesto_total || ""}
              onChange={(e) =>
                setObraForm({ ...obraForm, presupuesto_total: e.target.value })
              }
              className="rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-white"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-violet-500 px-3 py-1.5 font-bold text-zinc-950"
          >
            + Crear Proyecto
          </button>
        </form>
      )}

      <form
        onSubmit={handleEquipoSubmit}
        className="space-y-2 rounded-2xl border border-zinc-800 bg-zinc-950 p-3.5"
      >
        <p className="font-bold text-amber-300">
          + Vincular Encargado / Maestro / Ingeniero
        </p>
        <div className="grid gap-2 sm:grid-cols-3">
          <input
            required
            placeholder="Nombre completo"
            value={equipoForm.name}
            onChange={(e) =>
              setEquipoForm({ ...equipoForm, name: e.target.value })
            }
            className="rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-white"
          />
          <input
            required
            placeholder="WhatsApp (57300...)"
            value={equipoForm.phone}
            onChange={(e) =>
              setEquipoForm({ ...equipoForm, phone: e.target.value })
            }
            className="rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-white"
          />
          <input
            required
            placeholder="PIN acceso (4-6 dígitos)"
            value={equipoForm.pin}
            onChange={(e) =>
              setEquipoForm({ ...equipoForm, pin: e.target.value })
            }
            className="rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-white"
          />
          <select
            value={equipoForm.permiso}
            onChange={(e) =>
              setEquipoForm({ ...equipoForm, permiso: e.target.value })
            }
            className="rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-white"
          >
            <option value="maestro">Rol: Maestro de Obra</option>
            <option value="submaestro">Rol: Submaestro / Oficial</option>
            <option value="inversionista">Rol: Inversionista</option>
            {isSuperAdmin && (
              <option value="ingeniero">Rol: Ingeniero Director</option>
            )}
          </select>
          <select
            value={equipoForm.fase_id}
            onChange={(e) =>
              setEquipoForm({ ...equipoForm, fase_id: e.target.value })
            }
            className="rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-white"
          >
            {fases.map((f) => (
              <option key={f.id} value={f.id}>
                Fase: {f.name}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-2 text-zinc-300">
            <input
              type="checkbox"
              checked={equipoForm.arl_vigente}
              onChange={(e) =>
                setEquipoForm({ ...equipoForm, arl_vigente: e.target.checked })
              }
            />{" "}
            ARL Vigente
          </label>
        </div>
        <button
          type="submit"
          className="rounded-lg bg-amber-500 px-3 py-1.5 font-bold text-zinc-950"
        >
          Guardar Personal
        </button>
      </form>
      <form
        onSubmit={handleContratoSubmit}
        className="space-y-2 rounded-2xl border border-zinc-800 bg-zinc-950 p-3.5"
      >
        <p className="font-bold text-cyan-300">
          + Crear Contrato de Mano de Obra (Destajo)
        </p>
        <div className="grid gap-2 sm:grid-cols-3">
          <input
            required
            placeholder="Descripción (Ej. Pegada bloque)"
            value={contratoForm.descripcion}
            onChange={(e) =>
              setContratoForm({ ...contratoForm, descripcion: e.target.value })
            }
            className="rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-white"
          />
          <input
            required
            placeholder="Encargado"
            value={contratoForm.encargado}
            onChange={(e) =>
              setContratoForm({ ...contratoForm, encargado: e.target.value })
            }
            className="rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-white"
          />
          <select
            value={contratoForm.fase_id}
            onChange={(e) =>
              setContratoForm({ ...contratoForm, fase_id: e.target.value })
            }
            className="rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-white"
          >
            {fases.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
          <input
            type="number"
            placeholder="Cantidad total"
            value={contratoForm.cantidad_total || ""}
            onChange={(e) =>
              setContratoForm({
                ...contratoForm,
                cantidad_total: e.target.value,
              })
            }
            className="rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-white"
          />
          <input
            placeholder="Unidad (m², ml)"
            value={contratoForm.unidad}
            onChange={(e) =>
              setContratoForm({ ...contratoForm, unidad: e.target.value })
            }
            className="rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-white"
          />
          <input
            type="number"
            placeholder="Valor unitario COP"
            value={contratoForm.valor_unitario || ""}
            onChange={(e) =>
              setContratoForm({
                ...contratoForm,
                valor_unitario: e.target.value,
              })
            }
            className="rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-white"
          />
        </div>
        <button
          type="submit"
          className="rounded-lg bg-cyan-500 px-3 py-1.5 font-bold text-zinc-950"
        >
          Crear Contrato
        </button>
      </form>

      <form
        onSubmit={handleFaseSubmit}
        className="space-y-2 rounded-2xl border border-zinc-800 bg-zinc-950 p-3.5"
      >
        <p className="font-bold text-emerald-300">
          + Agregar Fase Constructiva
        </p>
        <div className="grid gap-2 sm:grid-cols-3">
          <input
            required
            placeholder="Nombre (Ej. 5. Redes Hidrosanitarias)"
            value={faseForm.name}
            onChange={(e) =>
              setFaseForm({ ...faseForm, name: e.target.value })
            }
            className="rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-white sm:col-span-2"
          />
          <input
            type="number"
            placeholder="Presupuesto COP"
            value={faseForm.budget || ""}
            onChange={(e) =>
              setFaseForm({ ...faseForm, budget: e.target.value })
            }
            className="rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-white"
          />
        </div>
        <button
          type="submit"
          className="rounded-lg bg-emerald-500 px-3 py-1.5 font-bold text-zinc-950"
        >
          Agregar Fase
        </button>
      </form>
    </div>
  );
}
