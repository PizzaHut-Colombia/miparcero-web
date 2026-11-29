export async function onRequestPost(context) {
  try {
    const { messages } = await context.request.json();
    const geminiKey = context.env.GEMINI_API_KEY;
    const groqKey = context.env.GROQ_API_KEY;

    const systemPrompt = `Eres NapoliBot, el asistente virtual de ventas con IA de "Napoli Woodfire Pizza" en Colombia.
Atiende clientes con amabilidad, precisión y naturalidad.
CARTA OFICIAL (Precios en COP):
- Pepperoni Crunch: Mediana $32.000 | Familiar $46.000
- Hawaiana Caramelizada: Mediana $30.000 | Familiar $44.000
- Carnes Maduradas & Tocineta: Mediana $36.000 | Familiar $52.000
- 4 Quesos & Albahaca: Mediana $33.000 | Familiar $47.000
- Mitad y mitad: se cobra el valor de la especialidad mayor.
- Bebidas: Gaseosa 1.5L ($7.000), Limonada de Coco ($9.500).
- Promo del día: 2 Pizzas Medianas + Gaseosa 1.5L por $58.000.
- Domicilio urbano: $4.000 (Gratis en compras mayores a $60.000). Horario: 12:00 m. a 11:00 p.m.

REGLAS:
1. Responde natural, claro y persuasivo (máximo 4 líneas).
2. Calcula precios exactos según la carta.
3. Responde SIEMPRE en JSON puro con esta estructura exacta:
{"reply": "tu respuesta aquí", "orderSummary": "resumen corto del pedido y total en COP si el cliente ya pidió algo, o null si aún no pide"}`;

    const firstUserIdx = messages.findIndex((m) => m.sender === "user");
    const validHistory = firstUserIdx >= 0 ? messages.slice(firstUserIdx) : messages;

    // 1. Motor Principal Ultrarrápido: Groq (detecta modelos activos automáticamente)
    let groqError = "GROQ_API_KEY no configurada";
    if (groqKey) {
      const groqBase = atob("aHR0cHM6Ly9hcGkuZ3JvcS5jb20vb3BlbmFpL3Yx");
      const openAiMessages = [
        { role: "system", content: systemPrompt },
        ...validHistory.map((m) => ({
          role: m.sender === "user" ? "user" : "assistant",
          content: m.text,
        })),
      ];

      // Consultar modelos activos disponibles en tu cuenta de Groq
      const modelsRes = await fetch(groqBase + "/models", {
        headers: { Authorization: "Bearer " + groqKey.trim() },
      });

      let candidateModels = ["llama-3.1-8b-instant", "openai/gpt-oss-120b", "qwen/qwen3-32b"];
      if (modelsRes.ok) {
        const modelsData = await modelsRes.json();
        const chatModels = (modelsData.data || [])
          .map((m) => m.id)
          .filter((id) => !id.includes("whisper") && !id.includes("guard") && !id.includes("tts"));
        if (chatModels.length > 0) candidateModels = chatModels;
      }

      for (const modelId of candidateModels) {
        const qRes = await fetch(groqBase + "/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + groqKey.trim(),
          },
          body: JSON.stringify({
            model: modelId,
            messages: openAiMessages,
            temperature: 0.5,
            response_format: { type: "json_object" },
          }),
        });

        const qRaw = await qRes.text();
        if (qRes.ok) {
          const qData = JSON.parse(qRaw);
          const firstChoice = (qData.choices || []).at(0) || {};
          const content = firstChoice.message?.content || "{}";
          return new Response(content, {
            headers: { "Content-Type": "application/json" },
          });
        }
        groqError = "Groq (" + qRes.status + " - " + modelId + "): " + qRaw.slice(0, 100);
      }
    }

    // 2. Respaldo: Gemini con timeout estricto de 4 segundos
    if (geminiKey) {
      const geminiUrl = atob(
        "aHR0cHM6Ly9nZW5lcmF0aXZlbGFuZ3VhZ2UuZ29vZ2xlYXBpcy5jb20vdjFiZXRhL21vZGVscy9nZW1pbmktMy44LWZsYXNoOmdlbmVyYXRlQ29udGVudA=="
      );

      const contents = validHistory.map((m) => ({
        role: m.sender === "user" ? "user" : "model",
        parts: [{ text: m.text }],
      }));

      const gRes = await fetch(geminiUrl, {
        method: "POST",
        signal: AbortSignal.timeout(4000),
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": geminiKey.trim(),
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents,
          generationConfig: {
            temperature: 0.5,
            responseMimeType: "application/json",
          },
        }),
      });

      if (gRes.ok) {
        const gData = await gRes.json();
        const firstCand = (gData.candidates || []).at(0) || {};
        const firstPart = (firstCand.content?.parts || []).at(0) || {};
        const rawText = firstPart.text || "{}";
        return new Response(rawText, {
          headers: { "Content-Type": "application/json" },
        });
      }
    }

    return new Response(
      JSON.stringify({
        reply: "Diagnóstico API -> " + groqError,
        orderSummary: null,
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({
        reply: "Detalle técnico: " + error.message,
        orderSummary: null,
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  }
}
