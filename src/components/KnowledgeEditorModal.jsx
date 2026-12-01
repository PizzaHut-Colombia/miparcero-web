import { useState } from "react";
import { FileText, Upload, Check, RotateCcw, X } from "lucide-react";

export default function KnowledgeEditorModal({
  isOpen,
  onClose,
  knowledgeText,
  onSaveKnowledge,
  onResetDefault,
}) {
  const [draft, setDraft] = useState(knowledgeText);
  const [fileName, setFileName] = useState("");

  if (!isOpen) return null;

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (ev) => {
      const content = String(ev.target?.result || "");
      setDraft(content);
    };
    reader.readAsText(file, "UTF-8");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-2xl sm:p-6">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
          <div className="flex items-center gap-2.5">
            <FileText className="h-5 w-5 text-violet-400" />
            <div>
              <h3 className="text-base font-bold text-white">Base de Conocimiento IA (.TXT)</h3>
              <p className="text-xs text-zinc-400">
                Sube un archivo de texto desde tu celular/PC o edita precios y reglas en vivo.
              </p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-900 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Subir documento .txt */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-zinc-700 bg-zinc-900/50 p-3.5">
          <div className="text-xs text-zinc-300">
            {fileName ? (
              <span>Archivo cargado: <strong className="text-emerald-400">{fileName}</strong></span>
            ) : (
              <span>Carga un archivo <strong>.txt</strong> o <strong>.md</strong> con tu menú, tarifas y tono</span>
            )}
          </div>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-violet-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-violet-500">
            <Upload className="h-3.5 w-3.5" />
            Subir .TXT
            <input type="file" accept=".txt,.md,text/plain" onChange={handleFileUpload} className="hidden" />
          </label>
        </div>

        {/* Editor móvil / web en vivo */}
        <textarea
          rows={11}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          className="mt-4 w-full flex-1 rounded-2xl border border-zinc-800 bg-zinc-900 p-3.5 font-mono text-xs leading-relaxed text-zinc-200 focus:border-violet-500 focus:outline-none"
        />

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800 pt-4">
          <button
            type="button"
            onClick={() => {
              const resetText = onResetDefault();
              setDraft(resetText);
              setFileName("");
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 px-3.5 py-2 text-xs text-zinc-400 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Restaurar original
          </button>

          <button
            type="button"
            onClick={() => {
              onSaveKnowledge(draft);
              onClose();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-2.5 text-xs font-semibold text-white shadow-lg shadow-violet-600/20 hover:brightness-110"
          >
            <Check className="h-4 w-4" /> Aplicar a la IA ahora
          </button>
        </div>
      </div>
    </div>
  );
}
