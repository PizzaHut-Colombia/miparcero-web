export async function onRequestPost(context) {
  try {
    const { messages, rubro = "pizzeria" } = await context.request.json();
    const geminiKey = context.env.GEMINI_API_KEY;
    const groqKey = context.env.GROQ_API_KEY;

    const catalogs = {
      pizzeria: `Negocio: "Napoli Woodfire Pizza" (Colombia, precios en COP).
Carta: Pepperoni Crunch (Mediana $32.000 | Familiar $46.000), Hawaiana Caramelizada (Mediana $30.000 | Familiar $44.000), Carnes Maduradas (Mediana $36.000 | Familiar $52.000), 4 Quesos (Mediana $33.000 | Familiar $47.000). Gaseosa 1.5L ($7.000), Limonada Coco ($9.500). Promo 2 Medianas + Gaseosa ($58.000). Domicilio $4.000.`,
      ferreteria: `Negocio: "Ferretería El Constructor" (Colombia, precios en COP).
Catálogo: Bulto Cemento Gris 50kg ($32.000), Galón Pintura Vinilo Blanco ($48.000), Taladro Percutor ($185.000), Caja Tornillos Drywall ($14.000). Domicilio urbano $8.000.`,
      consultorio: `Negocio: "Clínica Dental Sonrisa" (Colombia, precios en COP).
Servicios: Valoración + Limpieza Ultrasónica ($95.000), Blanqueamiento LED ($280.000), Resina Estética ($110.000). Horario 8am a 6pm.`,
    };

    const systemPrompt = `Eres un asistente virtual comercial con IA en WhatsApp.
${catalogs[rubro] || catalogs.pizzeria}

REGLAS ESTRICTAS:
1. Responde natural, amable y breve (máximo 3 líneas).
2. Si el cliente pide un producto o cita, calcula el total exacto en COP (incluyendo domicilio si aplica). Si no dio dirección, pídela amablemente o asume "Por confirmar en WhatsApp".
3. Devuelve SIEMPRE JSON puro con esta estructura exacta:
{
  "reply": "respuesta para el chat de WhatsApp",
  "confirmedOrder": null o {
    "customer": "Nombre del cliente o Cliente WhatsApp",
    "items": "resumen corto de lo pedido",
    "address": "dirección o modalidad",
    "total": 48000
  }
}
IMPORTANTE: Llena "confirmedOrder" como objeto con número entero en "total" tan pronto como el cliente exprese intención clara de pedir o agendar algo.`;

    const firstUserIdx = messages.findIndex((m) => m.sender === "user");
    const validHistory = firstUserIdx >= 0 ? messages.slice(firstUserIdx) : messages;
    const commonHeaders = {
      "Content-Type": "application/json",
      "User-Agent": "MIPARCERO-App/1.0",
    };

    if (groqKey) {
      const groqBase = atob("aHR0cHM6Ly9hcGkuZ3JvcS5jb20vb3BlbmFpL3Yx");
      const authHeader = { ...commonHeaders, Authorization: "Bearer " + groqKey.trim() };

      const modelsRes = await fetch(groqBase + "/models", { headers: authHeader });
      if (modelsRes.ok) {
        const mData = await modelsRes.json();
        const candidateModels = (mData.data || [])
          .map((m) => m.id)
          .filter((id) => !id.includes("whisper") && !id.includes("guard") && !id.includes("tts"));

        const openAiMessages = [
          { role: "system", content: systemPrompt },
          ...validHistory.map((m) => ({
            role: m.sender === "user" ? "user" : "assistant",
            content: m.text,
          })),
        ];

        for (const modelId of candidateModels.slice(0, 3)) {
          const qRes = await fetch(groqBase + "/chat/completions", {
            method: "POST",
            headers: authHeader,
            body: JSON.stringify({
              model: modelId,
              messages: openAiMessages,
              temperature: 0.4,
              response_format: { type: "json_object" },
            }),
          });

          if (qRes.ok) {
            const qData = await qRes.json();
            const content = (qData.choices || []).at(0)?.message?.content || "{}";
            return new Response(content, { headers: { "Content-Type": "application/json" } });
          }
        }
      }
    }

    if (geminiKey) {
      const geminiUrl = atob(
        "aHR0cHM6Ly9nZW5lcmF0aXZlbGFuZ3VhZ2UuZ29vZ2xlYXBpcy5jb20vdjFiZXRhL21vZGVscy9nZW1pbmktMy44LWZsYXNoOmdlbmVyYXRlQ29udGVudA=="
      );
      const gRes = await fetch(geminiUrl, {
        method: "POST",
        signal: AbortSignal.timeout(8000),
        headers: { ...commonHeaders, "x-goog-api-key": geminiKey.trim() },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: validHistory.map((m) => ({
            role: m.sender === "user" ? "user" : "model",
            parts: [{ text: m.text }],
          })),
          generationConfig: { temperature: 0.4, responseMimeType: "application/json" },
        }),
      });

      if (gRes.ok) {
        const gData = await gRes.json();
        const rawText = (gData.candidates || []).at(0)?.content?.parts?.at(0)?.text || "{}";
        return new Response(rawText, { headers: { "Content-Type": "application/json" } });
      }
    }

    return new Response(
      JSON.stringify({ reply: "Servicio temporalmente ocupado. Intenta de nuevo.", confirmedOrder: null }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ reply: "Error interno: " + error.message, confirmedOrder: null }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  }
}
