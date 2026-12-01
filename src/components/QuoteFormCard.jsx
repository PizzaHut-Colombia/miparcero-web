import { Plus, Trash2 } from "lucide-react";

export default function QuoteFormCard({
  issuerName,
  setIssuerName,
  issuerNit,
  setIssuerNit,
  clientName,
  setClientName,
  clientContact,
  setClientContact,
  projectTitle,
  setProjectTitle,
  validityDays,
  setValidityDays,
  applyIva,
  setApplyIva,
  notes,
  setNotes,
  items,
  onAddItem,
  onUpdateItem,
  onRemoveItem,
}) {
  return (
    <div className="space-y-4 rounded-3xl border border-zinc-800 bg-zinc-900/60 p-5 lg:col-span-5 print:hidden">
      <h2 className="text-sm font-bold text-white">1. Datos de la Oferta</h2>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="block text-[11px] text-zinc-400">Empresa emisora</label>
          <input
            type="text"
            value={issuerName}
            onChange={(e) => setIssuerName(e.target.value)}
            className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-[11px] text-zinc-400">NIT / Ciudad</label>
          <input
            type="text"
            value={issuerNit}
            onChange={(e) => setIssuerNit(e.target.value)}
            className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-[11px] text-zinc-400">Empresa / Cliente</label>
          <input
            type="text"
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-[11px] text-zinc-400">Contacto destinatario</label>
          <input
            type="text"
            value={clientContact}
            onChange={(e) => setClientContact(e.target.value)}
            className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label className="block text-[11px] text-zinc-400">Concepto / Proyecto</label>
        <input
          type="text"
          value={projectTitle}
          onChange={(e) => setProjectTitle(e.target.value)}
          className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-zinc-300">
          <input
            type="checkbox"
            checked={applyIva}
            onChange={(e) => setApplyIva(e.target.checked)}
            className="h-4 w-4 rounded border-zinc-700 accent-blue-600"
          />
          Incluir IVA (19%)
        </label>

        <div className="flex items-center gap-2 text-xs text-zinc-400">
          <span>Validez (días):</span>
          <input
            type="number"
            min={1}
            max={90}
            value={validityDays}
            onChange={(e) => setValidityDays(Number(e.target.value) || 15)}
            className="w-16 rounded-lg border border-zinc-800 bg-zinc-950 px-2 py-1 text-center text-xs text-white"
          />
        </div>
      </div>

      <div className="border-t border-zinc-800 pt-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-white">2. Productos / Servicios</h2>
          <button
            type="button"
            onClick={onAddItem}
            className="inline-flex items-center gap-1 rounded-lg bg-blue-600/20 px-2.5 py-1 text-xs font-semibold text-blue-300 hover:bg-blue-600/30"
          >
            <Plus className="h-3.5 w-3.5" /> Agregar ítem
          </button>
        </div>

        <div className="mt-3 max-h-[220px] space-y-2.5 overflow-y-auto pr-1">
          {items.map((item) => (
            <div key={item.id} className="rounded-xl border border-zinc-800 bg-zinc-950 p-2.5">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={item.description}
                  onChange={(e) => onUpdateItem(item.id, "description", e.target.value)}
                  className="flex-1 bg-transparent text-xs font-medium text-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => onRemoveItem(item.id)}
                  className="text-zinc-500 hover:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="mt-2 flex items-center gap-2 text-xs">
                <span className="text-[11px] text-zinc-500">Cant:</span>
                <input
                  type="number"
                  min={1}
                  value={item.qty}
                  onChange={(e) => onUpdateItem(item.id, "qty", e.target.value)}
                  className="w-14 rounded border border-zinc-800 bg-zinc-900 px-2 py-1 text-center text-white"
                />
                <span className="text-[11px] text-zinc-500">Valor unit:</span>
                <input
                  type="number"
                  min={0}
                  step={500}
                  value={item.unitPrice}
                  onChange={(e) => onUpdateItem(item.id, "unitPrice", e.target.value)}
                  className="flex-1 rounded border border-zinc-800 bg-zinc-900 px-2 py-1 text-right text-white"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-[11px] text-zinc-400">Condiciones comerciales</label>
        <textarea
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-950 p-2.5 text-xs text-zinc-200 focus:border-blue-500 focus:outline-none"
        />
      </div>
    </div>
  );
}
