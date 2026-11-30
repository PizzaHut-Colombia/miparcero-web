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
    const commonHeaders = {
      "Content-Type": "application/json",
      "User-Agent": "MIPARCERO-App/1.0",
    };
    let debugLog = [];

    // 1. Motor Principal: Groq con autodescubrimiento de modelo activo + User-Agent
    if (groqKey) {
      const groqBase = atob("aHR0cHM6Ly9hcGkuZ3JvcS5jb20vb3BlbmFpL3Yx");
      const authHeader = { ...commonHeaders, Authorization: "Bearer " + groqKey.trim() };

      const modelsRes = await fetch(groqBase + "/models", { headers: authHeader });
      let candidateModels = [];
      if (modelsRes.ok) {
        const mData = await modelsRes.json();
        candidateModels = (mData.data || [])
          .map((m) => m.id)
          .filter((id) => !id.includes("whisper") && !id.includes("guard") && !id.includes("tts"));
      } else {
        debugLog.push("Groq Models " + modelsRes.status);
      }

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
            temperature: 0.5,
            response_format: { type: "json_object" },
          }),
        });

        const qRaw = await qRes.text();
        if (qRes.ok) {
          const qData = JSON.parse(qRaw);
          const content = (qData.choices || []).at(0)?.message?.content || "{}";
          return new Response(content, { headers: { "Content-Type": "application/json" } });
        }
        debugLog.push("Groq " + modelId + " (" + qRes.status + "): " + qRaw.slice(0, 60));
      }
    } else {
      debugLog.push("Sin GROQ_API_KEY");
    }

    // 2. Respaldo: Gemini 3.8 Flash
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
          generationConfig: { temperature: 0.5, responseMimeType: "application/json" },
        }),
      });

      const gRaw = await gRes.text();
      if (gRes.ok) {
        const gData = JSON.parse(gRaw);
        const rawText = (gData.candidates || []).at(0)?.content?.parts?.at(0)?.text || "{}";
        return new Response(rawText, { headers: { "Content-Type": "application/json" } });
      }
      debugLog.push("Gemini " + gRes.status + ": " + gRaw.slice(0, 60));
    }

    return new Response(
      JSON.stringify({ reply: "Diagnóstico: " + debugLog.join(" | "), orderSummary: null }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ reply: "Error interno: " + error.message, orderSummary: null }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  }
}
