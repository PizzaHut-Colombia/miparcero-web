// 1. VERIFICACIÓN DEL WEBHOOK (GET): Meta llama aquí una sola vez al configurar el enlace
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

// 2. RECEPCIÓN DE MENSAJES DE WHATSAPP (POST)
export async function onRequestPost(context) {
  try {
    const body = await context.request.json();
    const value = body.entry?.at(0)?.changes?.at(0)?.value;
    const messageObj = value?.messages?.at(0);

    // Ignorar notificaciones de estado (entregado, leído) para no procesar doble
    if (!messageObj) {
      return new Response("OK", { status: 200 });
    }

    // Extraer datos del remitente y contenido
    const fromPhone = messageObj.from;
    const msgType = messageObj.type;
    const userText = messageObj.text?.body || messageObj.image?.caption || "";
    const imageId = messageObj.image?.id || null;

    // Cargar llaves desde Cloudflare y limpiar /rest/v1 o barra final si existieran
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

    // Consultar en paralelo el rol del usuario, las fases y el inventario actual en Supabase
    const [teamRes, fasesRes, matRes] = await Promise.all([
      fetch(`${sbUrl}/rest/v1/obra_equipo?phone=eq.${fromPhone}&select=*`, { headers: sbHeaders }),
      fetch(`${sbUrl}/rest/v1/obra_fases?select=*`, { headers: sbHeaders }),
      fetch(`${sbUrl}/rest/v1/obra_materiales?select=*`, { headers: sbHeaders }),
    ]);

    // Leer cada respuesta JSON una sola vez y registrar si hubo error
    const teamData = await teamRes.json();
    if (!teamRes.ok) console.error("ERROR_SB_EQUIPO:", teamData);

    const fases = await fasesRes.json();
    const materiales = await matRes.json();
    const member = Array.isArray(teamData) ? teamData.at(0) : null;

    // Definir identidad y permisos según si está registrado en obra_equipo
    const senderName = member ? member.name : value?.contacts?.at(0)?.profile?.name || "Cliente Nuevo";
    const senderRole = member ? `${member.role} (${member.specialty})` : "Cliente / Prospecto";
    const permiso = member ? member.permiso : "cliente";

    // 3. DESCARGA DE IMAGEN: Si el mensaje trae foto, bajarla desde Meta y pasarla a Base64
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

    // 4. INSTRUCCIONES PARA LA IA (System Prompt con contexto de la obra)
    const systemPrompt = `Eres el Asistente Ejecutivo IA de la obra "Conjunto Residencial Mirador del Magdalena" (Flandes, Tolima, precios en $ COP).
Remitente actual en WhatsApp: ${senderName} | Rol: ${senderRole} | Nivel de permiso: ${permiso}.

ESTADO REAL EN BASE DE DATOS:
- Fases: ${JSON.stringify(fases)}
- Inventario: ${JSON.stringify(materiales)}

REGLAS SEGÚN PERMISO Y CONTENIDO:
1. Si permiso es "inversionista": solo informa avances generales sin revelar costos internos ni permitir cambios.
2. Si permiso es "cliente": cotiza obra nueva ($1.950.000 COP/m²) o remodelación ($980.000 COP/m²), pide área en m² y datos de contacto, y devuelve "quoteData".
3. Si permiso es "ingeniero", "maestro" o "submaestro":
   - Si envía IMAGEN: verifica si es factura/remisión de compra. Si NO es factura, explica qué ves y pide foto clara. Si SÍ es factura, extrae proveedor, número, ítems y calcula el precio unitario exacto (subtotal / cantidad). Compara contra unit_cost del inventario y marca alerta si subió >5%.
   - Si reporta avance de fase, uso de material, pedido nuevo o jornada de cuadrilla, devuelve las actualizaciones exactas.

Responde SIEMPRE en JSON puro:
{
  "reply": "Respuesta natural y clara para WhatsApp",
  "tipoRegistro": "avance|factura|pedido|nomina|cotizacion|consulta",
  "resumen": "Resumen corto de 1 línea para bitácora o null",
  "alerta": "Texto de alerta si hay sobrecosto o stock bajo, o null",
  "phaseUpdate": null o { "id": "cimentacion|estructura|mamposteria|acabados", "progress": 90 },
  "materialUpdate": null o { "name": "Cemento Gris 50kg", "usedDelta": 10, "orderedDelta": 0 },
  "invoiceData": null o { "supplier": "Proveedor", "invoiceNumber": "FAC-01", "total": 500000, "items": [{"name":"Item","qty":10,"unitPrice":50000,"subtotal":500000}] },
  "quoteData": null o { "cliente": "${senderName}", "proyecto": "Obra", "area_m2": 80, "total_cop": 156000000 }
}`;

    // 5. LLAMADA A INTELIGENCIA ARTIFICIAL (Gemini 3.8 Flash para fotos, Groq Llama 3.3 para texto)
    let aiRaw = "{}";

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
          model: "meta-llama/llama-4-scout-17b-16e-instruct",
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
      } else {
        console.error("ERROR_GROQ:", await qRes.text());
      }
    }

    // Imprimir estado en consola de Cloudflare para diagnóstico en tiempo real
    console.log("DIAGNOSTICO:", {
      fromPhone,
      permiso,
      aiOk: aiRaw !== "{}",
      hasToken: Boolean(waToken),
      phoneNumberId,
    });
    // 6. PROCESAR RESPUESTA DE LA IA Y GUARDAR EN SUPABASE
    const parsed = JSON.parse(aiRaw);

    // Actualizar porcentaje de avance de fase si aplica
    if (parsed.phaseUpdate?.id) {
      await fetch(`${sbUrl}/rest/v1/obra_fases?id=eq.${parsed.phaseUpdate.id}`, {
        method: "PATCH",
        headers: sbHeaders,
        body: JSON.stringify({ progress: Number(parsed.phaseUpdate.progress) }),
      });
    }

    // Descontar o sumar materiales en inventario si aplica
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

    // Guardar evento o factura en la bitácora general (obra_registros)
    if (parsed.resumen) {
      const regRes = await fetch(`${sbUrl}/rest/v1/obra_registros`, {
        method: "POST",
        headers: sbHeaders,
        body: JSON.stringify({
          tipo: parsed.tipoRegistro || "avance",
          autor: senderName,
          rol: senderRole,
          fase: parsed.phaseUpdate?.id || "General",
          resumen: parsed.resumen,
          proveedor: parsed.invoiceData?.supplier || null,
          numero_factura: parsed.invoiceData?.invoiceNumber || null,
          total_cop: Number(parsed.invoiceData?.total) || 0,
          alerta: parsed.alerta || null,
          items_json: parsed.invoiceData?.items || null,
        }),
      });
      if (!regRes.ok) console.error("ERROR_SB_REGISTROS:", await regRes.text());
    }

    // Guardar cotización si escribió un cliente nuevo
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

    // 7. RESPONDER AL USUARIO POR WHATSAPP
    if (waToken && phoneNumberId && parsed.reply) {
      const waRes = await fetch(`${graphBase}/${phoneNumberId}/messages`, {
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
      if (!waRes.ok) console.error("ERROR_META_REPLY:", await waRes.text());
    }

    return new Response("EVENT_RECEIVED", { status: 200 });
  } catch (err) {
    console.error("ERROR_FATAL:", err.message);
    return new Response("Error: " + err.message, { status: 200 });
  }
}
