import { Receipt, AlertTriangle } from "lucide-react";
import { formatCOP } from "../lib/supabaseClient";

export default function ObraLogsCard({ registros, isDirector }) {
  return (
    <div className="space-y-4 rounded-3xl border border-zinc-800 bg-zinc-900/50 p-5 lg:col-span-6">
      <h2 className="flex items-center gap-2 text-sm font-bold text-white">
        <Receipt className="h-4 w-4 text-emerald-400" />
        Bitácora de Campo y Facturas IA (WhatsApp en Vivo)
      </h2>

      <div className="max-h-[360px] space-y-3 overflow-y-auto pr-1">
        {registros.length === 0 ? (
          <p className="py-10 text-center text-xs text-zinc-500">
            Envía un mensaje o foto de factura al WhatsApp Business para verlo aparecer aquí al instante.
          </p>
        ) : (
          registros.map((reg) => (
            <div key={reg.id} className="rounded-2xl border border-zinc-800 bg-zinc-950 p-3.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-white">{reg.autor}</span>
                <span className="rounded-full bg-violet-500/15 px-2 py-0.5 text-[10px] font-bold uppercase text-violet-300">
                  {reg.tipo}
                </span>
              </div>
              <p className="text-[11px] text-zinc-400">{reg.rol}</p>
              <p className="mt-2 text-zinc-200">{reg.resumen}</p>

              {isDirector && reg.total_cop > 0 && (
                <p className="mt-1.5 font-extrabold text-emerald-400">
                  Total registrado: {formatCOP(reg.total_cop)}
                </p>
              )}

              {isDirector && Array.isArray(reg.items_json) && reg.items_json.length > 0 && (
                <div className="mt-2 rounded-xl border border-zinc-800 bg-zinc-900/80 p-2 text-[11px]">
                  {reg.items_json.map((it, idx) => (
                    <div key={idx} className="flex justify-between py-0.5 text-zinc-300">
                      <span>{it.qty}x {it.name}</span>
                      <span className="font-semibold text-amber-300">
                        {formatCOP(it.unitPrice)} c/u
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {reg.alerta && (
                <div className="mt-2 flex items-center gap-1.5 rounded-lg bg-rose-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-rose-300">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  <span>{reg.alerta}</span>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
