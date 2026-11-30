import { useState } from "react";
import { Store, ArrowRightCircle, MapPin, Clock, BellRing } from "lucide-react";
import { orderStages, formatCOP } from "../data/pizzaBotData";

const stageBadgeStyles = {
  Nuevo: "border-amber-500/40 bg-amber-500/15 text-amber-300",
  Confirmado: "border-blue-500/40 bg-blue-500/15 text-blue-300",
  "En proceso": "border-violet-500/40 bg-violet-500/15 text-violet-300",
  Enviado: "border-cyan-500/40 bg-cyan-500/15 text-cyan-300",
  Entregado: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
};

export default function BusinessOrdersCard({ rubroData, orders, onAdvanceStatus }) {
  const [stageFilter, setStageFilter] = useState("Todos");

  const totalSales = orders.reduce((acc, o) => acc + (Number(o.total) || 0), 0);
  const newCount = orders.filter((o) => o.status === "Nuevo").length;

  const filteredOrders =
    stageFilter === "Todos" ? orders : orders.filter((o) => o.status === stageFilter);

  return (
    <div className="flex flex-col rounded-3xl border border-zinc-800 bg-zinc-900/70 p-5 shadow-2xl">
      {/* Cabecera Panel del Dueño */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-violet-400">
            <Store className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white">Panel Operativo • {rubroData.shopName}</h2>
            <p className="text-[11px] text-zinc-400">Recepción automática de pedidos desde WhatsApp</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {newCount > 0 && (
            <span className="inline-flex animate-pulse items-center gap-1 rounded-full bg-amber-500/20 px-2.5 py-1 text-[11px] font-bold text-amber-300">
              <BellRing className="h-3 w-3" /> {newCount} nuevo(s)
            </span>
          )}
          <div className="text-right">
            <span className="block text-[10px] text-zinc-400">Ventas en turno</span>
            <span className="text-sm font-extrabold text-emerald-400">{formatCOP(totalSales)}</span>
          </div>
        </div>
      </div>

      {/* Filtros de los 5 estados */}
      <div className="mt-4 flex flex-wrap gap-1.5">
        {["Todos", ...orderStages].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStageFilter(st)}
            className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
              stageFilter === st
                ? "bg-violet-600 text-white"
                : "border border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white"
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {/* Lista de órdenes en vivo */}
      <div className="mt-4 h-[375px] space-y-3 overflow-y-auto pr-1">
        {filteredOrders.length === 0 ? (
          <p className="py-12 text-center text-xs text-zinc-500">
            No hay pedidos en estado "{stageFilter}".
          </p>
        ) : (
          filteredOrders.map((order) => {
            const currentIdx = orderStages.indexOf(order.status);
            const nextStage = currentIdx < orderStages.length - 1 ? orderStages[currentIdx + 1] : null;

            return (
              <div
                key={order.id}
                className="rounded-2xl border border-zinc-800 bg-zinc-950/90 p-4 transition hover:border-zinc-700"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold text-violet-400">{order.id}</span>
                    <span className="text-xs font-bold text-white">{order.customer}</span>
                  </div>
                  <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${stageBadgeStyles[order.status]}`}>
                    {order.status}
                  </span>
                </div>

                <p className="mt-2 text-xs font-medium text-zinc-200">{order.items}</p>

                <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-zinc-400">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3 text-zinc-500" /> {order.address}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3 text-zinc-500" /> {order.time}
                  </span>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-zinc-800/80 pt-3">
                  <span className="text-sm font-extrabold text-emerald-400">{formatCOP(order.total)}</span>

                  {nextStage ? (
                    <button
                      type="button"
                      onClick={() => onAdvanceStatus(order.id, nextStage)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-3 py-1.5 text-[11px] font-semibold text-white transition hover:brightness-110"
                    >
                      Pasar a {nextStage}
                      <ArrowRightCircle className="h-3.5 w-3.5" />
                    </button>
                  ) : (
                    <span className="text-[11px] font-semibold text-emerald-400">✓ Ciclo completado</span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
