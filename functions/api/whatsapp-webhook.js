// 1. VERIFICACIÓN DEL WEBHOOK (GET): Meta valida el enlace una sola vez
export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");

  const expectedToken = context.env.WHATSAPP_VERIFY_TOKEN || "miparcero_webhook_2026";

  if (mode === "subscribe" && token === expectedToken) {
    return new Response(challenge, { status: 200 });
  }
  return new Response("Forbidden", { status: 403 });
}

// 2. RECEPCIÓN DE MENSAJES (POST): Responde 200 OK inmediato y procesa en segundo plano
export async function onRequestPost(context) {
  try {
    const body = await context.request.json();
    const value = body.entry?.at(0)?.changes?.at(0)?.value;
    const messageObj = value?.messages?.at(0);

    if (!messageObj) {
      return new Response("OK", { status: 200 });
    }

    context.waitUntil(procesarMensajeEnSegundoPlano(context, value, messageObj));

    return new Response("EVENT_RECEIVED", { status: 200 });
  } catch (err) {
    console.error("ERROR_RECEPCION:", err.message);
    return new Response("OK", { status: 200 });
  }
}

// 3. PROCESAMIENTO EN SEGUNDO PLANO (Deduplicación + Contexto Obra + IA + Kardex)
async function procesarMensajeEnSegundoPlano(context, value, messageObj) {
  try {
    const messageId = messageObj.id;
    const fromPhone = messageObj.from;
    const msgType = messageObj.type;
    const userText = messageObj.text?.body || messageObj.image?.caption || "";
    const imageId = messageObj.image?.id || null;

    const sbUrl = (context.env.VITE_SUPABASE_URL || "")
      .replace(/\/rest\/v1\/?$/, "")
      .replace(/\/$/, "");
    const sbServiceKey = context.env.SUPABASE_SERVICE_ROLE_KEY;
    const waToken = context.env.WHATSAPP_ACCESS_TOKEN;
    const phoneNumberId = value?.metadata?.phone_number_id || context.env.WHATSAPP_PHONE_NUMBER_ID;
    const geminiKey = context.env.GEMINI_API_KEY;
    const groqKey = context.env.GROQ_API_KEY;

    const graphBase = atob("aHR0cHM6Ly9ncmFwaC5mYWNlYm9vay5jb20vdjIyLjA=");
    const sbHeaders = {
      "Content-Type": "application/json",
      apikey: sbServiceKey,
      Authorization: "Bearer " + sbServiceKey,
    };

    // Candado anti-duplicados por wa_message_id
    if (messageId) {
      const dupCheck = await fetch(
        `${sbUrl}/rest/v1/obra_registros?wa_message_id=eq.${encodeURIComponent(messageId)}&select=id`,
        { headers: sbHeaders }
      );
      const dupData = await dupCheck.json();
      if (Array.isArray(dupData) && dupData.length > 0) {
        return;
      }
    }

    // Consultar usuario, fases, materiales y contratos activos en paralelo
    const [teamRes, fasesRes, matRes, contRes] = await Promise.all([
      fetch(`${sbUrl}/rest/v1/obra_equipo?phone=eq.${fromPhone}&select=*`, { headers: sbHeaders }),
      fetch(`${sbUrl}/rest/v1/obra_fases?select=*`, { headers: sbHeaders }),
      fetch(`${sbUrl}/rest/v1/obra_materiales?select=*`, { headers: sbHeaders }),
      fetch(`${sbUrl}/rest/v1/obra_contratos?select=*`, { headers: sbHeaders }),
    ]);

    const teamData = await teamRes.json();
    const fases = await fasesRes.json();
    const materiales = await matRes.json();
    const contratos = await contRes.json();
    const member = Array.isArray(teamData) ? teamData.at(0) : null;

    const senderName = member ? member.name : value?.contacts?.at(0)?.profile?.name || "Cliente Nuevo";
    const senderRole = member ? `${member.role} (${member.specialty})` : "Cliente / Prospecto";
    const permiso = member ? member.permiso : "cliente";
    const defaultFase = member?.fase_id || "cimentacion";
    // 4. DESCARGA DE IMAGEN DESDE META
    let imageBase64 = null;
    let imageMime = "image/jpeg";

    if (msgType === "image" && imageId && waToken) {
      const mediaMetaRes = await fetch(`${graphBase}/${imageId}`, {
        headers: { Authorization: "Bearer " + waToken },
      });
      const mediaMeta = await mediaMetaRes.json();
      if (mediaMeta.url) {
        imageMime = mediaMeta.mime_type || "image/jpeg";
        const binRes = await fetch(mediaMeta.url, {
          headers: { Authorization: "Bearer " + waToken },
        });
        const arrayBuf = await binRes.arrayBuffer();
        const bytes = new Uint8Array(arrayBuf);
        let binary = "";
        for (let i = 0; i < bytes.byteLength; i++) {
          binary += String.fromCharCode(bytes.at(i));
        }
        imageBase64 = btoa(binary);
      }
    }

    // 5. INSTRUCCIONES DE AUDITORÍA, KARDEX Y MANO DE OBRA
    const systemPrompt = `Eres el Asistente Ejecutivo IA de la obra "Conjunto Residencial Mirador del Magdalena" (Flandes, Tolima, precios en $ COP).
Remitente: ${senderName} | Rol: ${senderRole} | Permiso: ${permiso} | Fase asignada: ${defaultFase}.

ESTADO ACTUAL EN BASE DE DATOS:
- Fases disponibles: ${JSON.stringify(fases)}
- Inventario actual: ${JSON.stringify(materiales)}
- Contratos activos: ${JSON.stringify(contratos)}

REGLAS SEGÚN PERMISO:
1. "inversionista": solo informa avances físicos y presupuesto macro sin revelar tarifas internas ni modificar datos.
2. "cliente": cotiza obra nueva ($1.950.000 COP/m²) o remodelación ($980.000 COP/m²), pide área en m² y devuelve "quoteData".
3. "superadmin", "ingeniero", "maestro" o "submaestro":
   - Determina siempre a qué "faseId" pertenece el reporte (cimentacion|estructura|mamposteria|acabados).
   - Si envía IMAGEN: verifica si es factura/remisión. Extrae proveedor, número, total e ítems (nombre, unidad, qty, unitPrice, subtotal). Compara cada unitPrice contra unit_cost del inventario y alerta si subió >5%.
   - Si reporta consumo o pedido de material: devuelve "materialUpdate".
   - Si reporta cuadrilla diaria (oficiales/ayudantes): devuelve "jornalUpdate".
   - Si reporta avance de un contrato por m²/ml: devuelve "contratoUpdate".

Responde SIEMPRE en JSON puro:
{
  "reply": "Respuesta clara y profesional para WhatsApp",
  "tipoRegistro": "avance|factura|pedido|nomina|cotizacion|clima_paro|consulta",
  "faseId": "${defaultFase}",
  "resumen": "Resumen de 1 línea para bitácora o null",
  "alerta": "Alerta de sobrecosto, stock bajo o discrepancia, o null",
  "phaseUpdate": null o { "id": "cimentacion", "progress": 90 },
  "materialUpdate": null o { "name": "Cemento Gris 50kg", "usedDelta": 10, "orderedDelta": 0 },
  "jornalUpdate": null o { "oficiales": 2, "ayudantes": 3, "observacion": "Fundida zapatas" },
  "contratoUpdate": null o { "id": 1, "avanceDelta": 25 },
  "invoiceData": null o { "supplier": "Ferretería", "invoiceNumber": "FAC-01", "total": 500000, "items": [{"name":"Item","unit":"Unidad","qty":10,"unitPrice":50000,"subtotal":500000}] },
  "quoteData": null o { "cliente": "${senderName}", "proyecto": "Obra", "area_m2": 80, "total_cop": 156000000 }
}`;

    // 6. LLAMADA A MODELOS DE IA Y CONTEO DE TOKENS
    let aiRaw = "{}";
    let tokensUsados = 0;

    if (imageBase64 && geminiKey) {
      const geminiUrl = atob(
        "aHR0cHM6Ly9nZW5lcmF0aXZlbGFuZ3VhZ2UuZ29vZ2xlYXBpcy5jb20vdjFiZXRhL21vZGVscy9nZW1pbmktMy44LWZsYXNoOmdlbmVyYXRlQ29udGVudA=="
      );
      const gRes = await fetch(geminiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": geminiKey.trim() },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [
            {
              role: "user",
              parts: [
                { text: userText || "Analiza esta foto enviada a WhatsApp." },
                { inlineData: { mimeType: imageMime, data: imageBase64 } },
              ],
            },
          ],
          generationConfig: { temperature: 0.2, responseMimeType: "application/json" },
        }),
      });
      if (gRes.ok) {
        const gData = await gRes.json();
        aiRaw = (gData.candidates || []).at(0)?.content?.parts?.at(0)?.text || "{}";
        tokensUsados = gData.usageMetadata?.totalTokenCount || 0;
      } else {
        console.error("ERROR_GEMINI:", await gRes.text());
      }
    } else if (groqKey) {
      const groqBase = atob("aHR0cHM6Ly9hcGkuZ3JvcS5jb20vb3BlbmFpL3Yx");
      const qRes = await fetch(groqBase + "/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "User-Agent": "MIPARCERO-Webhook/1.0",
          Authorization: "Bearer " + groqKey.trim(),
        },
        body: JSON.stringify({
          model: "openai/gpt-oss-120b",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userText || "Hola" },
          ],
          temperature: 0.3,
          response_format: { type: "json_object" },
        }),
      });
      if (qRes.ok) {
        const qData = await qRes.json();
        aiRaw = (qData.choices || []).at(0)?.message?.content || "{}";
        tokensUsados = qData.usage?.total_tokens || 0;
      } else {
        console.error("ERROR_GROQ:", await qRes.text());
      }
    }
    // 7. ACTUALIZACIÓN AUTOMÁTICA DE KARDEX, FASES, MANO DE OBRA Y BITÁCORA
    const parsed = JSON.parse(aiRaw);
    const faseActiva = parsed.faseId || parsed.phaseUpdate?.id || defaultFase;
    let gastoAdicionalFase = 0;

    // A) Si llega FACTURA: crear ítems nuevos en inventario o sumar stock/costo a los existentes
    if (Array.isArray(parsed.invoiceData?.items) && parsed.invoiceData.items.length > 0) {
      gastoAdicionalFase += Number(parsed.invoiceData.total) || 0;

      for (const item of parsed.invoiceData.items) {
        const cleanName = String(item.name || "").trim();
        if (!cleanName) continue;

        const existingMat = materiales.find((m) =>
          m.name.toLowerCase().includes(cleanName.toLowerCase().slice(0, 10)) ||
          cleanName.toLowerCase().includes(m.name.toLowerCase().slice(0, 10))
        );

        const qtyBought = Number(item.qty) || 0;
        const unitCost = Number(item.unitPrice) || 0;

        if (existingMat) {
          // Sumar al stock comprado (budgeted) y descontar de pedidos pendientes (ordered)
          const newBudgeted = Number(existingMat.budgeted) + qtyBought;
          const newOrdered = Math.max(0, Number(existingMat.ordered) - qtyBought);
          await fetch(`${sbUrl}/rest/v1/obra_materiales?id=eq.${existingMat.id}`, {
            method: "PATCH",
            headers: sbHeaders,
            body: JSON.stringify({
              budgeted: newBudgeted,
              ordered: newOrdered,
              unit_cost: unitCost > 0 ? unitCost : existingMat.unit_cost,
            }),
          });
        } else {
          // Crear ítem nuevo automáticamente en inventario vinculado a su fase
          await fetch(`${sbUrl}/rest/v1/obra_materiales`, {
            method: "POST",
            headers: sbHeaders,
            body: JSON.stringify({
              name: cleanName,
              unit: item.unit || "Unidad",
              budgeted: qtyBought,
              used: 0,
              ordered: 0,
              unit_cost: unitCost,
              fase_id: faseActiva,
            }),
          });
        }
      }
    }

    // B) Si reportan consumo o pedido manual por texto
    if (parsed.materialUpdate?.name) {
      const targetMat = materiales.find((m) =>
        m.name.toLowerCase().includes(parsed.materialUpdate.name.toLowerCase().slice(0, 8))
      );
      if (targetMat) {
        const newUsed = Number(targetMat.used) + (Number(parsed.materialUpdate.usedDelta) || 0);
        const newOrdered = Number(targetMat.ordered) + (Number(parsed.materialUpdate.orderedDelta) || 0);
        await fetch(`${sbUrl}/rest/v1/obra_materiales?id=eq.${targetMat.id}`, {
          method: "PATCH",
          headers: sbHeaders,
          body: JSON.stringify({ used: newUsed, ordered: newOrdered }),
        });
      }
    }

    // C) Si reportan JORNAL DIARIO (Oficiales + Ayudantes)
    if (parsed.jornalUpdate && (parsed.jornalUpdate.oficiales > 0 || parsed.jornalUpdate.ayudantes > 0)) {
      const oficiales = Number(parsed.jornalUpdate.oficiales) || 0;
      const ayudantes = Number(parsed.jornalUpdate.ayudantes) || 0;
      gastoAdicionalFase += oficiales * 90000 + ayudantes * 55000;

      await fetch(`${sbUrl}/rest/v1/obra_jornales`, {
        method: "POST",
        headers: sbHeaders,
        body: JSON.stringify({
          fase_id: faseActiva,
          maestro_reporta: senderName,
          oficiales,
          ayudantes,
          observacion: parsed.jornalUpdate.observacion || parsed.resumen || null,
        }),
      });
    }

    // D) Si reportan AVANCE DE CONTRATO (m², ml, etc.)
    if (parsed.contratoUpdate?.id && parsed.contratoUpdate?.avanceDelta) {
      const targetCont = contratos.find((c) => Number(c.id) === Number(parsed.contratoUpdate.id));
      if (targetCont) {
        const delta = Number(parsed.contratoUpdate.avanceDelta) || 0;
        const nuevaCant = Number(targetCont.cantidad_ejecutada) + delta;
        gastoAdicionalFase += delta * Number(targetCont.valor_unitario);

        await fetch(`${sbUrl}/rest/v1/obra_contratos?id=eq.${targetCont.id}`, {
          method: "PATCH",
          headers: sbHeaders,
          body: JSON.stringify({ cantidad_ejecutada: nuevaCant }),
        });
      }
    }

    // E) Actualizar progreso y/o gasto ejecutado (spent) de la fase
    const targetFase = fases.find((f) => f.id === faseActiva);
    if (targetFase && (parsed.phaseUpdate?.progress !== undefined || gastoAdicionalFase > 0)) {
      const updatedProgress =
        parsed.phaseUpdate?.progress !== undefined ? Number(parsed.phaseUpdate.progress) : Number(targetFase.progress);
      const updatedSpent = Number(targetFase.spent) + gastoAdicionalFase;

      await fetch(`${sbUrl}/rest/v1/obra_fases?id=eq.${targetFase.id}`, {
        method: "PATCH",
        headers: sbHeaders,
        body: JSON.stringify({ progress: updatedProgress, spent: updatedSpent }),
      });
    }

    // F) Guardar registro en Bitácora General con tokens usados
    if (parsed.resumen) {
      await fetch(`${sbUrl}/rest/v1/obra_registros`, {
        method: "POST",
        headers: sbHeaders,
        body: JSON.stringify({
          wa_message_id: messageId,
          tipo: parsed.tipoRegistro || "avance",
          autor: senderName,
          rol: senderRole,
          fase: faseActiva,
          fase_id: faseActiva,
          resumen: parsed.resumen,
          proveedor: parsed.invoiceData?.supplier || null,
          numero_factura: parsed.invoiceData?.invoiceNumber || null,
          total_cop: Number(parsed.invoiceData?.total) || gastoAdicionalFase || 0,
          alerta: parsed.alerta || null,
          items_json: parsed.invoiceData?.items || null,
          tokens_usados: tokensUsados,
        }),
      });
    }

    // G) Guardar cotización si escribió un cliente externo
    if (parsed.quoteData?.total_cop) {
      await fetch(`${sbUrl}/rest/v1/obra_cotizaciones`, {
        method: "POST",
        headers: sbHeaders,
        body: JSON.stringify({
          cliente: parsed.quoteData.cliente || senderName,
          telefono: fromPhone,
          proyecto: parsed.quoteData.proyecto || "Cotización WhatsApp",
          area_m2: Number(parsed.quoteData.area_m2) || 0,
          total_cop: Number(parsed.quoteData.total_cop) || 0,
        }),
      });
    }

    // 8. ENVIAR RESPUESTA POR WHATSAPP
    if (waToken && phoneNumberId && parsed.reply) {
      await fetch(`${graphBase}/${phoneNumberId}/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + waToken,
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: fromPhone,
          type: "text",
          text: { body: parsed.reply },
        }),
      });
    }
  } catch (err) {
    console.error("ERROR_SEGUNDO_PLANO:", err.message);
  }
}
