import defaultKnowledge from "../../src/knowledge/napoliBase.txt?raw";

export async function onRequestPost(context) {
  try {
    const { messages, customKnowledge } = await context.request.json();
    const geminiKey = context.env.GEMINI_API_KEY;
    const groqKey = context.env.GROQ_API_KEY;

    const businessManual = (customKnowledge && customKnowledge.trim()) || defaultKnowledge;

    const systemPrompt = `${businessManual}

REGLAS DE CONTROL Y REGISTRO:
1. NUNCA aceptes ni registres productos o tamaños que no estén en la carta oficial. Si piden algo fuera de carta, sugiere la opción más parecida de la carta con su precio.
2. Mantén una conversación natural, clara y completa en español de Colombia. Haz una sola pregunta por turno.
3. ÚNICAMENTE cuando el cliente haya elegido productos REALES de la carta y confirmado su pedido o dirección, agrega al final en una línea aparte:
||ORDEN:{"customer":"Nombre o Cliente WhatsApp","items":"productos reales de la carta","address":"dirección o Por confirmar","total":58000}||`;

    const firstUserIdx = messages.findIndex((m) => m.sender === "user");
    const validHistory = (firstUserIdx >= 0 ? messages.slice(firstUserIdx) : messages).slice(-10);
    const commonHeaders = {
      "Content-Type": "application/json",
      "User-Agent": "MIPARCERO-App/1.0",
    };

    let fullText = "";
    let tokenStats = null;

    // 1. Intentar Groq con protección ante microcortes de red
    if (groqKey) {
      try {
        const groqBase = atob("aHR0cHM6Ly9hcGkuZ3JvcS5jb20vb3BlbmFpL3Yx");
        const authHeader = { ...commonHeaders, Authorization: "Bearer " + groqKey.trim() };

        const modelsRes = await fetch(groqBase + "/models", {
          headers: authHeader,
          signal: AbortSignal.timeout(5000),
        });

        if (modelsRes.ok) {
          const mData = await modelsRes.json();
          const allIds = (mData.data || [])
            .map((m) => m.id)
            .filter((id) => !id.includes("whisper") && !id.includes("guard") && !id.includes("tts"));

          const sortedModels = [
            ...allIds.filter((id) => id.includes("70b") || id.includes("32b") || id.includes("20b")),
            ...allIds.filter((id) => !id.includes("70b") && !id.includes("32b") && !id.includes("20b")),
          ];

          const openAiMessages = [
            { role: "system", content: systemPrompt },
            ...validHistory.map((m) => ({
              role: m.sender === "user" ? "user" : "assistant",
              content: m.text,
            })),
          ];

          for (const modelId of sortedModels.slice(0, 2)) {
            const qRes = await fetch(groqBase + "/chat/completions", {
              method: "POST",
              signal: AbortSignal.timeout(7000),
              headers: authHeader,
              body: JSON.stringify({
                model: modelId,
                messages: openAiMessages,
                temperature: 0.55,
                max_tokens: 750,
              }),
            });

            if (qRes.ok) {
              const qData = await qRes.json();
              fullText = (qData.choices || []).at(0)?.message?.content || "";
              const u = qData.usage || {};
              tokenStats = {
                provider: "Groq (" + modelId.split("/").pop() + ")",
                prompt: u.prompt_tokens || 0,
                completion: u.completion_tokens || 0,
                total: u.total_tokens || 0,
              };
              break;
            }
          }
        }
      } catch {
        // Si Groq sufre microcorte TLS o timeout, pasa silenciosamente a Gemini
      }
    }

    // 2. Respaldo Gemini 3.8 Flash
    if (!fullText && geminiKey) {
      try {
        const geminiUrl = atob(
          "aHR0cHM6Ly9nZW5lcmF0aXZlbGFuZ3VhZ2UuZ29vZ2xlYXBpcy5jb20vdjFiZXRhL21vZGVscy9nZW1pbmktMy44LWZsYXNoOmdlbmVyYXRlQ29udGVudA=="
        );
        const gRes = await fetch(geminiUrl, {
          method: "POST",
          signal: AbortSignal.timeout(9000),
          headers: { ...commonHeaders, "x-goog-api-key": geminiKey.trim() },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: validHistory.map((m) => ({
              role: m.sender === "user" ? "user" : "model",
              parts: [{ text: m.text }],
            })),
            generationConfig: { temperature: 0.55, maxOutputTokens: 750 },
          }),
        });

        if (gRes.ok) {
          const gData = await gRes.json();
          fullText = (gData.candidates || []).at(0)?.content?.parts?.at(0)?.text || "";
          const u = gData.usageMetadata || {};
          tokenStats = {
            provider: "Gemini 3.8",
            prompt: u.promptTokenCount || 0,
            completion: u.candidatesTokenCount || 0,
            total: u.totalTokenCount || 0,
          };
        }
      } catch {
        // Continúa al mensaje amable si ambos fallan por red
      }
    }

    if (!fullText) {
      return new Response(
        JSON.stringify({
          reply: "¡Hola! Tuve un microcorte de señal por acá 😅 ¿Me repites porfa qué te provoca pedir?",
          confirmedOrder: null,
          tokenStats: null,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }

    let confirmedOrder = null;
    let cleanReply = fullText;

    const orderMatch = fullText.match(/\|\|ORDEN:(\{[\s\S]*?\})\|\|/);
    if (orderMatch) {
      cleanReply = fullText.replace(orderMatch.at(0), "").trim();
      try {
        confirmedOrder = JSON.parse(orderMatch.at(1));
      } catch {
        confirmedOrder = null;
      }
    }

    return new Response(
      JSON.stringify({ reply: cleanReply, confirmedOrder, tokenStats }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ reply: "Dame un segundo porfa, ¿me repites tu mensaje?", confirmedOrder: null, tokenStats: null }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  }
}
