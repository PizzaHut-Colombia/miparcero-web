import { Printer, MessageCircle } from "lucide-react";
import { formatCOP } from "../data/quoteDemoData";

export default function QuotePreviewCard({
  quoteNumber,
  issuerName,
  issuerNit,
  clientName,
  clientContact,
  projectTitle,
  validityDays,
  applyIva,
  notes,
  items,
  subtotal,
  ivaAmount,
  grandTotal,
  onWhatsAppShare,
}) {
  const todayFormatted = new Date().toLocaleDateString("es-CO", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="flex flex-col justify-between rounded-3xl bg-white p-6 text-zinc-900 shadow-2xl sm:p-8 lg:col-span-7 print:rounded-none print:shadow-none">
      <div>
        <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-zinc-900 pb-5">
          <div>
            <span className="inline-block rounded bg-blue-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
              Propuesta Comercial
            </span>
            <h2 className="mt-2 text-lg font-extrabold text-zinc-900">{issuerName}</h2>
            <p className="text-xs text-zinc-500">{issuerNit}</p>
          </div>
          <div className="text-right">
            <span className="text-base font-black text-blue-600">{quoteNumber}</span>
            <p className="mt-0.5 text-xs text-zinc-500">Fecha: {todayFormatted}</p>
            <p className="text-xs font-medium text-zinc-700">Vigencia: {validityDays} días</p>
          </div>
        </div>

        <div className="mt-5 rounded-2xl bg-zinc-100 p-4">
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">Preparado para</span>
          <p className="mt-0.5 text-sm font-bold text-zinc-900">{clientName}</p>
          <p className="text-xs text-zinc-600">Atención: {clientContact}</p>
          <p className="mt-2 border-t border-zinc-200 pt-2 text-xs font-semibold text-zinc-800">
            Referencia: {projectTitle}
          </p>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-300 text-[11px] uppercase text-zinc-500">
                <th className="py-2">Descripción</th>
                <th className="py-2 text-center">Cant.</th>
                <th className="py-2 text-right">V. Unitario</th>
                <th className="py-2 text-right">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {items.map((item) => (
                <tr key={item.id}>
                  <td className="py-2.5 font-medium text-zinc-800">{item.description}</td>
                  <td className="py-2.5 text-center text-zinc-600">{item.qty}</td>
                  <td className="py-2.5 text-right text-zinc-600">{formatCOP(item.unitPrice)}</td>
                  <td className="py-2.5 text-right font-bold text-zinc-900">
                    {formatCOP(item.qty * item.unitPrice)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-5 flex justify-end">
          <div className="w-full max-w-xs space-y-1.5 rounded-2xl bg-zinc-50 p-4 text-xs">
            <div className="flex justify-between text-zinc-600">
              <span>Subtotal:</span>
              <span className="font-semibold">{formatCOP(subtotal)}</span>
            </div>
            {applyIva && (
              <div className="flex justify-between text-zinc-600">
                <span>IVA (19%):</span>
                <span className="font-semibold">{formatCOP(ivaAmount)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-zinc-300 pt-2 text-sm font-black text-zinc-900">
              <span>TOTAL COP:</span>
              <span className="text-blue-600">{formatCOP(grandTotal)}</span>
            </div>
          </div>
        </div>

        {notes && (
          <p className="mt-5 rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-[11px] leading-relaxed text-zinc-600">
            <strong>Observaciones:</strong> {notes}
          </p>
        )}
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-zinc-200 pt-4 print:hidden">
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-xs font-bold text-zinc-800 transition hover:bg-zinc-100"
        >
          <Printer className="h-4 w-4" /> Descargar / Imprimir PDF
        </button>

        <button
          type="button"
          onClick={onWhatsAppShare}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-500"
        >
          <MessageCircle className="h-4 w-4" /> Enviar Cotización por WhatsApp
        </button>
      </div>
    </div>
  );
}
