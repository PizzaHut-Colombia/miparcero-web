import { useState } from "react";
import { Send, Sparkles, Loader2, CheckCheck, Phone } from "lucide-react";

export default function WhatsappClientCard({
  rubroData,
  messages,
  isLoading,
  onSendMessage,
}) {
  const [input, setInput] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    onSendMessage(input);
    setInput("");
  };

  return (
    <div className="flex flex-col overflow-hidden rounded-3xl border border-zinc-800 bg-[#0b141a] shadow-2xl">
      {/* Cabecera estilo WhatsApp Business */}
      <div className="flex items-center justify-between border-b border-zinc-800/90 bg-[#1f2c34] px-4 py-3.5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500/20 text-sm font-bold text-emerald-300">
            IA
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h2 className="text-sm font-bold text-white">{rubroData.shopName}</h2>
              <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                WhatsApp IA
              </span>
            </div>
            <p className="text-[11px] text-emerald-400">
              {isLoading ? "escribiendo..." : "en línea • Atención automática 24/7"}
            </p>
          </div>
        </div>
        <span className="rounded-full bg-zinc-800/80 p-2 text-zinc-400">
          <Phone className="h-4 w-4" />
        </span>
      </div>

      {/* Área de mensajes */}
      <div className="h-[360px] space-y-3 overflow-y-auto bg-[#0b141a] p-4">
        {messages.map((m) => {
          const isUser = m.sender === "user";
          const isStatusUpdate = m.isSystemStatus;

          return (
            <div key={m.id} className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[84%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow ${
                  isUser
                    ? "rounded-tr-none bg-[#005c4b] text-white"
                    : isStatusUpdate
                    ? "border border-emerald-500/30 bg-emerald-950/50 text-emerald-200"
                    : "rounded-tl-none bg-[#1f2c34] text-zinc-100"
                }`}
              >
                <p className="whitespace-pre-line">{m.text}</p>
                {m.tokenStats && (
  <div className="mt-1.5 border-t border-zinc-700/60 pt-1 text-[10px] text-emerald-400/90">
    ⚡ {m.tokenStats.provider} • {m.tokenStats.total} tokens ({m.tokenStats.prompt} entrada / {m.tokenStats.completion} salida)
  </div>
)}
                <div className="mt-1 flex items-center justify-end gap-1 text-[10px] text-zinc-400">
                  <span>{m.time || "Ahora"}</span>
                  {isUser && <CheckCheck className="h-3 w-3 text-sky-400" />}
                </div>
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div className="inline-flex items-center gap-2 rounded-2xl bg-[#1f2c34] px-3.5 py-2 text-xs text-emerald-300">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Procesando pedido con IA...
          </div>
        )}
      </div>

      {/* Sugerencias rápidas */}
      <div className="border-t border-zinc-800/80 bg-[#111b21] px-3 py-2.5">
        <div className="flex flex-wrap gap-1.5">
          {rubroData.quickPrompts.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => onSendMessage(prompt)}
              disabled={isLoading}
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-[11px] text-zinc-300 transition hover:border-emerald-500/50 hover:text-white disabled:opacity-40"
            >
              <Sparkles className="h-2.5 w-2.5 text-emerald-400" />
              {prompt}
            </button>
          ))}
        </div>
      </div>

      {/* Input de mensaje */}
      <form onSubmit={handleSubmit} className="flex items-center gap-2 bg-[#1f2c34] p-3">
        <input
          type="text"
          placeholder="Escribe tu pedido como cliente en WhatsApp..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={isLoading}
          className="flex-1 rounded-xl border border-zinc-700 bg-[#2a3942] px-3.5 py-2.5 text-xs text-white placeholder-zinc-400 focus:border-emerald-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={isLoading}
          className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500 text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-40"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
