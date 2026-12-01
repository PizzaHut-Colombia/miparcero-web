import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Layers, FileText } from "lucide-react";
import { businessRubros, statusCustomerNotifications } from "../data/pizzaBotData";
import defaultKnowledgeText from "../knowledge/napoliBase.txt?raw";
import WhatsappClientCard from "../components/WhatsappClientCard";
import BusinessOrdersCard from "../components/BusinessOrdersCard";
import KnowledgeEditorModal from "../components/KnowledgeEditorModal";

export default function AiAssistantDemoPage() {
  const [selectedRubro, setSelectedRubro] = useState("pizzeria");
  const rubroData = businessRubros[selectedRubro];

  const [messages, setMessages] = useState([
    { id: 1, sender: "bot", text: rubroData.welcome, time: "Ahora" },
  ]);
  const [orders, setOrders] = useState(rubroData.initialOrders);
  const [isLoading, setIsLoading] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [customKnowledge, setCustomKnowledge] = useState(() => {
    return localStorage.getItem("miparcero_ai_knowledge_v2") || defaultKnowledgeText;
  });

  const handleSaveKnowledge = (newText) => {
    setCustomKnowledge(newText);
    localStorage.setItem("miparcero_ai_knowledge_v2", newText);
  };

  const handleResetKnowledge = () => {
    localStorage.removeItem("miparcero_ai_knowledge_v2");
    setCustomKnowledge(defaultKnowledgeText);
    return defaultKnowledgeText;
  };

  const handleChangeRubro = (rubroKey) => {
    const next = businessRubros[rubroKey];
    setSelectedRubro(rubroKey);
    setMessages([{ id: Date.now(), sender: "bot", text: next.welcome, time: "Ahora" }]);
    setOrders(next.initialOrders);
  };

  const getNowTime = () =>
    new Date().toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" });

  const handleSendMessage = async (textToSend) => {
    const cleanText = textToSend.trim();
    if (!cleanText || isLoading) return;

    const updatedMessages = [
      ...messages,
      { id: Date.now(), sender: "user", text: cleanText, time: getNowTime() },
    ];
    setMessages(updatedMessages);
    setIsLoading(true);

    try {
      const [res] = await Promise.all([
        fetch("/api/pizza-ai", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: updatedMessages,
            customKnowledge,
          }),
        }),
        new Promise((resolve) => setTimeout(resolve, 1400)),
      ]);

      const data = await res.json();

      setMessages((prev) => [
        ...prev,
        { id: Date.now() + 1, sender: "bot", text: data.reply, time: getNowTime(), tokenStats: data.tokenStats },
      ]);

      if (data.confirmedOrder && data.confirmedOrder.items) {
        const newOrder = {
          id: "ORD-" + Math.floor(105 + Math.random() * 890),
          customer: data.confirmedOrder.customer || "Cliente WhatsApp",
          items: data.confirmedOrder.items,
          address: data.confirmedOrder.address || "Por confirmar",
          total: Number(data.confirmedOrder.total) || 45000,
          status: "Nuevo",
          time: "Recién llegado",
        };
        setOrders((prev) => [newOrder, ...prev]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          sender: "bot",
          text: "No se pudo conectar con el motor de IA. Verifica tu servidor.",
          time: getNowTime(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAdvanceStatus = (orderId, nextStage) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: nextStage } : o))
    );

    const notifText = statusCustomerNotifications[nextStage];
    if (notifText) {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now(),
          sender: "bot",
          isSystemStatus: true,
          text: `[${orderId}] ${notifText}`,
          time: getNowTime(),
        },
      ]);
    }
  };

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100">
      <div className="border-b border-violet-500/20 bg-violet-950/20 px-4 py-2.5 text-center text-xs text-violet-200">
        Flujo Ecosistema <strong>MIPARCERO.</strong> — El cliente pide por WhatsApp IA (izquierda) y el negocio gestiona en tiempo real (derecha).
      </div>

      <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6">
        <div className="flex flex-col justify-between gap-4 border-b border-zinc-800 pb-5 md:flex-row md:items-center">
          <div>
            <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white">
              <ArrowLeft className="h-3.5 w-3.5" /> Volver a MIPARCERO.
            </Link>
            <h1 className="mt-1.5 text-2xl font-extrabold text-white">
              Simulador en Vivo: WhatsApp IA + Control de Pedidos
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-violet-500/40 bg-violet-500/15 px-3 py-1.5 text-xs font-semibold text-violet-200 transition hover:bg-violet-500/25"
            >
              <FileText className="h-3.5 w-3.5" /> Cerebro IA (.TXT)
            </button>

            <span className="ml-1 inline-flex items-center gap-1 text-xs text-zinc-400">
              <Layers className="h-3.5 w-3.5 text-violet-400" /> Rubro:
            </span>
            {Object.values(businessRubros).map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => handleChangeRubro(r.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  selectedRubro === r.id
                    ? "bg-violet-600 text-white"
                    : "border border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-white"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <WhatsappClientCard
            rubroData={rubroData}
            messages={messages}
            isLoading={isLoading}
            onSendMessage={handleSendMessage}
          />
          <BusinessOrdersCard
            rubroData={rubroData}
            orders={orders}
            onAdvanceStatus={handleAdvanceStatus}
          />
        </div>
      </div>

      <KnowledgeEditorModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        knowledgeText={customKnowledge}
        onSaveKnowledge={handleSaveKnowledge}
        onResetDefault={handleResetKnowledge}
      />
    </div>
  );
}
