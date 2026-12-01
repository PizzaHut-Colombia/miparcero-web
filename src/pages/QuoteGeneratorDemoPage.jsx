import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, FileSpreadsheet, Sparkles } from "lucide-react";
import { quoteTemplates, formatCOP } from "../data/quoteDemoData";
import { getWhatsAppUrl } from "../config/siteConfig";
import QuoteFormCard from "../components/QuoteFormCard";
import QuotePreviewCard from "../components/QuotePreviewCard";

export default function QuoteGeneratorDemoPage() {
  const [quoteNumber] = useState(() => "COT-" + Math.floor(202601 + Math.random() * 899));
  const [issuerName, setIssuerName] = useState(quoteTemplates.at(0).issuerName);
  const [issuerNit, setIssuerNit] = useState(quoteTemplates.at(0).issuerNit);
  const [clientName, setClientName] = useState(quoteTemplates.at(0).clientName);
  const [clientContact, setClientContact] = useState(quoteTemplates.at(0).clientContact);
  const [projectTitle, setProjectTitle] = useState(quoteTemplates.at(0).projectTitle);
  const [validityDays, setValidityDays] = useState(quoteTemplates.at(0).validityDays);
  const [applyIva, setApplyIva] = useState(quoteTemplates.at(0).applyIva);
  const [notes, setNotes] = useState(quoteTemplates.at(0).notes);
  const [items, setItems] = useState(quoteTemplates.at(0).items);

  const loadTemplate = (tpl) => {
    setIssuerName(tpl.issuerName);
    setIssuerNit(tpl.issuerNit);
    setClientName(tpl.clientName);
    setClientContact(tpl.clientContact);
    setProjectTitle(tpl.projectTitle);
    setValidityDays(tpl.validityDays);
    setApplyIva(tpl.applyIva);
    setNotes(tpl.notes);
    setItems(tpl.items.map((i) => ({ ...i })));
  };

  const handleAddItem = () => {
    setItems((prev) => [
      ...prev,
      { id: Date.now(), description: "Nuevo producto o servicio", qty: 1, unitPrice: 50000 },
    ]);
  };

  const handleUpdateItem = (id, field, value) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, [field]: field === "description" ? value : Number(value) || 0 }
          : item
      )
    );
  };

  const handleRemoveItem = (id) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const subtotal = items.reduce((acc, item) => acc + item.qty * item.unitPrice, 0);
  const ivaAmount = applyIva ? Math.round(subtotal * 0.19) : 0;
  const grandTotal = subtotal + ivaAmount;

  const handleWhatsAppShare = () => {
    const lines = items
      .map((i) => `• ${i.qty}x ${i.description}: ${formatCOP(i.qty * i.unitPrice)}`)
      .join("\n");

    const text =
      `Hola *${clientContact || clientName}*, te compartimos la cotización *${quoteNumber}* de *${issuerName}*:\n\n` +
      `📌 *Proyecto:* ${projectTitle}\n` +
      `${lines}\n\n` +
      `Subtotal: ${formatCOP(subtotal)}\n` +
      (applyIva ? `IVA (19%): ${formatCOP(ivaAmount)}\n` : "") +
      `*TOTAL COTIZADO: ${formatCOP(grandTotal)}*\n` +
      `⏳ Validez: ${validityDays} días calendario.`;

    window.open(getWhatsAppUrl(text), "_blank", "noopener,noreferrer");
  };

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 print:bg-white print:text-black">
      <div className="border-b border-blue-500/20 bg-blue-950/20 px-4 py-2.5 text-center text-xs text-blue-200 print:hidden">
        Demostración Interactiva <strong>MIPARCERO.</strong> — Cotizaciones comerciales instantáneas listas para PDF y WhatsApp.
      </div>

      <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 print:max-w-none print:p-0">
        <div className="flex flex-col justify-between gap-4 border-b border-zinc-800 pb-5 md:flex-row md:items-center print:hidden">
          <div>
            <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white">
              <ArrowLeft className="h-3.5 w-3.5" /> Volver a MIPARCERO.
            </Link>
            <h1 className="mt-1.5 flex items-center gap-2 text-2xl font-extrabold text-white">
              <FileSpreadsheet className="h-6 w-6 text-blue-400" />
              Generador Automático de Cotizaciones
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs text-zinc-400">
              <Sparkles className="h-3.5 w-3.5 text-blue-400" /> Plantillas:
            </span>
            {quoteTemplates.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => loadTemplate(tpl)}
                className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-zinc-300 transition hover:border-blue-500 hover:text-white"
              >
                {tpl.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-12 print:mt-0 print:block">
          <QuoteFormCard
            issuerName={issuerName}
            setIssuerName={setIssuerName}
            issuerNit={issuerNit}
            setIssuerNit={setIssuerNit}
            clientName={clientName}
            setClientName={setClientName}
            clientContact={clientContact}
            setClientContact={setClientContact}
            projectTitle={projectTitle}
            setProjectTitle={setProjectTitle}
            validityDays={validityDays}
            setValidityDays={setValidityDays}
            applyIva={applyIva}
            setApplyIva={setApplyIva}
            notes={notes}
            setNotes={setNotes}
            items={items}
            onAddItem={handleAddItem}
            onUpdateItem={handleUpdateItem}
            onRemoveItem={handleRemoveItem}
          />

          <QuotePreviewCard
            quoteNumber={quoteNumber}
            issuerName={issuerName}
            issuerNit={issuerNit}
            clientName={clientName}
            clientContact={clientContact}
            projectTitle={projectTitle}
            validityDays={validityDays}
            applyIva={applyIva}
            notes={notes}
            items={items}
            subtotal={subtotal}
            ivaAmount={ivaAmount}
            grandTotal={grandTotal}
            onWhatsAppShare={handleWhatsAppShare}
          />
        </div>
      </div>
    </div>
  );
}
