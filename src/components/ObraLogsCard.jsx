import { Receipt, AlertTriangle, FileCode2, CheckCircle2, Download } from "lucide-react";
import { formatCOP } from "../lib/supabaseClient";

// Utilidad para escapar caracteres especiales en XML
function escapeXml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

// Genera y descarga archivo XML contable estándar (compatible con Siigo / Alegra / World Office)
function downloadInvoiceXML(registrosList, projectName = "Mirador del Magdalena") {
  const facturas = registrosList.filter((r) => r.tipo === "factura" || r.total_cop > 0);
  if (facturas.length === 0) return;

  const xmlItems = facturas
    .map((f) => {
      const lineas = Array.isArray(f.items_json)
        ? f.items_json
            .map(
              (it, i) => `
      <LineaDetalle numero="${i + 1}">
        <Descripcion>${escapeXml(it.name)}</Descripcion>
        <Unidad>${escapeXml(it.unit || "UND")}</Unidad>
        <Cantidad>${Number(it.qty) || 1}</Cantidad>
        <ValorUnitario>${Number(it.unitPrice) || 0}</ValorUnitario>
        <Subtotal>${Number(it.subtotal) || 0}</Subtotal>
      </LineaDetalle>`
            )
            .join("")
        : "";

      return `
  <ComprobanteCompra id="${f.id}">
    <Proyecto>${escapeXml(projectName)}</Proyecto>
    <FaseConstructiva>${escapeXml(f.fase_id || f.fase || "General")}</FaseConstructiva>
    <Proveedor>${escapeXml(f.proveedor || "Proveedor General")}</Proveedor>
    <NumeroFactura>${escapeXml(f.numero_factura || `REG-${f.id}`)}</NumeroFactura>
    <ResponsableReporte>${escapeXml(f.autor)}</ResponsableReporte>
    <Moneda>COP</Moneda>
    <TotalComprobante>${Number(f.total_cop) || 0}</TotalComprobante>
    <DetalleItems>${lineas}
    </DetalleItems>
  </ComprobanteCompra>`;
    })
    .join("\n");

  const fullXml = `<?xml version="1.0" encoding="UTF-8"?>
<ExportacionContableObra fechaGeneracion="${new Date().toISOString()}" pais="CO">
${xmlItems}
</ExportacionContableObra>`;

  const blob = new Blob([fullXml], { type: "application/xml;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = facturas.length === 1
    ? `Factura_${facturas[0].numero_factura || facturas[0].id}.xml`
    : `Consolidado_Compras_Obra_${new Date().toISOString().slice(0, 10)}.xml`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function ObraLogsCard({ registros, isDirector, canSeeUnitCosts, onAuditRegistro }) {
  const tieneFacturas = registros.some((r) => r.tipo === "factura" || r.total_cop > 0);

  return (
    <div className="space-y-4 rounded-3xl border border-zinc-800 bg-zinc-900/50 p-5 lg:col-span-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-bold text-white">
          <Receipt className="h-4 w-4 text-emerald-400" />
          Bitácora de Campo y Facturas IA
        </h2>

        {isDirector && tieneFacturas && (
          <button
            type="button"
            onClick={() => downloadInvoiceXML(registros)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/25"
            title="Exportar todas las facturas filtradas en XML contable"
          >
            <Download className="h-3.5 w-3.5" /> Exportar XML ({registros.filter((r) => r.total_cop > 0).length})
          </button>
        )}
      </div>

      <div className="max-h-[540px] space-y-3 overflow-y-auto pr-1">
        {registros.length === 0 ? (
          <p className="py-12 text-center text-xs text-zinc-500">
            No hay movimientos registrados para este filtro. Envía un reporte o foto de factura por WhatsApp.
          </p>
        ) : (
          registros.map((reg) => (
            <div key={reg.id} className="rounded-2xl border border-zinc-800 bg-zinc-950 p-3.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-white">{reg.autor}</span>
                  <span className="ml-2 rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] uppercase text-zinc-300">
                    {reg.fase_id || reg.fase || "General"}
                  </span>
                </div>
                <span className="rounded-full bg-violet-500/15 px-2 py-0.5 text-[10px] font-bold uppercase text-violet-300">
                  {reg.tipo}
                </span>
              </div>

              <p className="mt-0.5 text-[11px] text-zinc-400">{reg.rol}</p>
              <p className="mt-2 text-zinc-200">{reg.resumen}</p>

              {/* Totales y botón XML individual (visible para Ingeniero / Inversionista según nivel) */}
              {canSeeUnitCosts && reg.total_cop > 0 && (
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <p className="font-extrabold text-emerald-400">
                    Total: {formatCOP(reg.total_cop)}
                    {reg.proveedor ? ` • ${reg.proveedor}` : ""}
                  </p>

                  {isDirector && (
                    <button
                      type="button"
                      onClick={() => downloadInvoiceXML([reg])}
                      className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-2 py-1 text-[10px] font-semibold text-cyan-300 hover:border-cyan-500"
                    >
                      <FileCode2 className="h-3 w-3" /> XML
                    </button>
                  )}
                </div>
              )}

              {/* Desglose de ítems (visible solo para Dirección/Ingeniero) */}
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

              {/* Alerta de auditoría con opción de aprobación para el Ingeniero */}
              {reg.alerta && (
                <div className="mt-2 flex items-start justify-between gap-2 rounded-lg bg-rose-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-rose-300">
                  <div className="flex items-start gap-1.5">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{reg.alerta}</span>
                  </div>
                  {isDirector && onAuditRegistro && (
                    <button
                      type="button"
                      onClick={() => onAuditRegistro(reg.id, { clearAlerta: true })}
                      className="shrink-0 inline-flex items-center gap-1 rounded bg-rose-500/20 px-2 py-0.5 text-[10px] text-rose-100 hover:bg-emerald-500/30 hover:text-emerald-200"
                      title="Aprobar y cerrar alerta"
                    >
                      <CheckCircle2 className="h-3 w-3" /> Aprobar
                    </button>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
