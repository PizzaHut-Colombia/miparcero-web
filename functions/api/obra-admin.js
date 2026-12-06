// API ADMINISTRATIVA DE OBRA: Login seguro + SuperAdmin + Gestión CRUD completa
export async function onRequestPost(context) {
  try {
    const { pin, action, payload } = await context.request.json();

    // Cargar llaves desde Cloudflare y limpiar URL de Supabase
    const sbUrl = (context.env.VITE_SUPABASE_URL || "")
      .replace(/\/rest\/v1\/?$/, "")
      .replace(/\/$/, "");
    const sbServiceKey = context.env.SUPABASE_SERVICE_ROLE_KEY;
    const sbHeaders = {
      "Content-Type": "application/json",
      apikey: sbServiceKey,
      Authorization: "Bearer " + sbServiceKey,
      Prefer: "return=representation",
    };

    const cleanPin = String(pin || "").trim();

    // 1. INICIO DE SESIÓN SEGURO (Valida PIN en servidor contra obra_equipo)
    if (action === "login") {
      if (!cleanPin) {
        return new Response(JSON.stringify({ error: "Ingresa un PIN válido" }), { status: 400 });
      }

      const eqRes = await fetch(
        `${sbUrl}/rest/v1/obra_equipo?pin=eq.${encodeURIComponent(cleanPin)}&activo=eq.true&select=id,name,role,specialty,permiso,fase_id,obra_id,arl_vigente`,
        { headers: sbHeaders }
      );
      const eqData = await eqRes.json();
      const member = Array.isArray(eqData) ? eqData.at(0) : null;

      if (member) {
        return new Response(JSON.stringify({ ok: true, user: member }), { status: 200 });
      }

      // Accesos maestros iniciales (respaldo si aún no tienen fila con ese PIN en obra_equipo)
      if (cleanPin === "9999") {
        return new Response(
          JSON.stringify({
            ok: true,
            user: { id: 0, name: "Super Admin MIPARCERO", role: "Gerencia General", permiso: "superadmin", obra_id: 1, fase_id: null, arl_vigente: true },
          }),
          { status: 200 }
        );
      }
      if (cleanPin === "2026") {
        return new Response(
          JSON.stringify({
            ok: true,
            user: { id: 0, name: "Ing. Director de Obra", role: "Ingeniero Residente", permiso: "ingeniero", obra_id: 1, fase_id: null, arl_vigente: true },
          }),
          { status: 200 }
        );
      }
      if (cleanPin === "1111") {
        return new Response(
          JSON.stringify({
            ok: true,
            user: { id: 0, name: "Socio Inversionista", role: "Inversionista", permiso: "inversionista", obra_id: 1, fase_id: null, arl_vigente: true },
          }),
          { status: 200 }
        );
      }

      return new Response(JSON.stringify({ error: "PIN incorrecto o usuario inactivo" }), { status: 403 });
    }

    // 2. VALIDACIÓN DE AUTORIZACIÓN PARA OPERACIONES DE ESCRITURA
    const authRes = await fetch(
      `${sbUrl}/rest/v1/obra_equipo?pin=eq.${encodeURIComponent(cleanPin)}&activo=eq.true&select=id,name,permiso,obra_id`,
      { headers: sbHeaders }
    );
    const authData = await authRes.json();
    const actor = Array.isArray(authData) ? authData.at(0) : null;

    const isSuperAdmin = cleanPin === "9999" || actor?.permiso === "superadmin";
    const isDirector = isSuperAdmin || cleanPin === "2026" || actor?.permiso === "ingeniero";
    const isMaestro = actor?.permiso === "maestro" || actor?.permiso === "submaestro";

    // Acciones exclusivas de SuperAdmin (crear obras o gestionar ingenieros)
    const superAdminOnly = action === "upsert_obra" || (action === "upsert_equipo" && payload?.permiso === "ingeniero");
    if (superAdminOnly && !isSuperAdmin) {
      return new Response(JSON.stringify({ error: "Solo el Super Administrador puede gestionar obras o ingenieros" }), { status: 403 });
    }

    // Permitir a maestros registrar jornales diarios o avances de contrato
    if (!isDirector && !(isMaestro && (action === "create_jornal" || action === "update_contrato_avance"))) {
      return new Response(JSON.stringify({ error: "No autorizado para esta operación" }), { status: 403 });
    }

    // 3. EJECUCIÓN DE ACCIONES EN BASE DE DATOS
    let result = null;

    // A) Gestión de Obras / Proyectos (Exclusivo SuperAdmin)
    if (action === "upsert_obra") {
      const isEdit = Boolean(payload.id);
      const url = isEdit
        ? `${sbUrl}/rest/v1/obras?id=eq.${payload.id}`
        : `${sbUrl}/rest/v1/obras`;
      const res = await fetch(url, {
        method: isEdit ? "PATCH" : "POST",
        headers: sbHeaders,
        body: JSON.stringify({
          nombre: payload.nombre,
          ubicacion: payload.ubicacion || "Flandes, Tolima",
          cliente: payload.cliente || "Cliente Directo",
          presupuesto_total: Number(payload.presupuesto_total) || 0,
          estado: payload.estado || "activa",
        }),
      });
      result = await res.json();

    // B) Materiales e Inventario
    } else if (action === "update_material") {
      const res = await fetch(`${sbUrl}/rest/v1/obra_materiales?id=eq.${payload.id}`, {
        method: "PATCH",
        headers: sbHeaders,
        body: JSON.stringify({
          unit_cost: Number(payload.unit_cost) || 0,
          ordered: Number(payload.ordered) || 0,
          used: payload.used !== undefined ? Number(payload.used) : undefined,
          budgeted: payload.budgeted !== undefined ? Number(payload.budgeted) : undefined,
          fase_id: payload.fase_id || undefined,
        }),
      });
      result = await res.json();
    } else if (action === "create_material") {
      const res = await fetch(`${sbUrl}/rest/v1/obra_materiales`, {
        method: "POST",
        headers: sbHeaders,
        body: JSON.stringify({
          name: payload.name,
          unit: payload.unit || "Unidad",
          budgeted: Number(payload.budgeted) || 0,
          used: Number(payload.used) || 0,
          ordered: Number(payload.ordered) || 0,
          unit_cost: Number(payload.unit_cost) || 0,
          fase_id: payload.fase_id || "General",
        }),
      });
      result = await res.json();

    // C) Fases Constructivas
    } else if (action === "upsert_fase") {
      const method = payload.isNew ? "POST" : "PATCH";
      const url = payload.isNew
        ? `${sbUrl}/rest/v1/obra_fases`
        : `${sbUrl}/rest/v1/obra_fases?id=eq.${encodeURIComponent(payload.id)}`;
      const res = await fetch(url, {
        method,
        headers: sbHeaders,
        body: JSON.stringify({
          id: payload.id,
          name: payload.name,
          budget: Number(payload.budget) || 0,
          spent: Number(payload.spent) || 0,
          progress: Number(payload.progress) || 0,
        }),
      });
      result = await res.json();

    // D) Mano de Obra: Contratos por m² / obra (con retegarantía)
    } else if (action === "create_contrato") {
      const res = await fetch(`${sbUrl}/rest/v1/obra_contratos`, {
        method: "POST",
        headers: sbHeaders,
        body: JSON.stringify({
          fase_id: payload.fase_id || "cimentacion",
          encargado: payload.encargado,
          descripcion: payload.descripcion,
          unidad: payload.unidad || "m²",
          cantidad_total: Number(payload.cantidad_total) || 0,
          cantidad_ejecutada: Number(payload.cantidad_ejecutada) || 0,
          valor_unitario: Number(payload.valor_unitario) || 0,
          pagado_cop: Number(payload.pagado_cop) || 0,
          retegarantia_pct: Number(payload.retegarantia_pct ?? 5),
          estado: "activo",
        }),
      });
      result = await res.json();
    } else if (action === "update_contrato_avance") {
      const res = await fetch(`${sbUrl}/rest/v1/obra_contratos?id=eq.${payload.id}`, {
        method: "PATCH",
        headers: sbHeaders,
        body: JSON.stringify({
          cantidad_ejecutada: Number(payload.cantidad_ejecutada) || 0,
          pagado_cop: payload.pagado_cop !== undefined ? Number(payload.pagado_cop) : undefined,
        }),
      });
      result = await res.json();

    // E) Mano de Obra: Jornales Diarios
    } else if (action === "create_jornal") {
      const res = await fetch(`${sbUrl}/rest/v1/obra_jornales`, {
        method: "POST",
        headers: sbHeaders,
        body: JSON.stringify({
          fase_id: payload.fase_id || "cimentacion",
          fecha: payload.fecha || new Date().toISOString().slice(0, 10),
          maestro_reporta: payload.maestro_reporta || actor?.name || "Campo",
          oficiales: Number(payload.oficiales) || 0,
          ayudantes: Number(payload.ayudantes) || 0,
          tarifa_oficial: Number(payload.tarifa_oficial) || 90000,
          tarifa_ayudante: Number(payload.tarifa_ayudante) || 55000,
          observacion: payload.observacion || null,
        }),
      });
      result = await res.json();

    // F) Equipo, Ingenieros, Encargados, PINs y SST (ARL)
    } else if (action === "upsert_equipo") {
      const isEdit = Boolean(payload.id);
      const url = isEdit
        ? `${sbUrl}/rest/v1/obra_equipo?id=eq.${payload.id}`
        : `${sbUrl}/rest/v1/obra_equipo`;
      const bodyData = {
        name: payload.name,
        phone: String(payload.phone || "").replace(/\D/g, ""),
        role: payload.role || "Maestro",
        specialty: payload.specialty || "Obra General",
        permiso: payload.permiso || "maestro",
        obra_id: Number(payload.obra_id) || 1,
        fase_id: payload.fase_id || null,
        arl_vigente: Boolean(payload.arl_vigente ?? true),
        activo: Boolean(payload.activo ?? true),
        documento_id: payload.documento_id || null,
      };
      if (payload.pin) bodyData.pin = String(payload.pin).trim();

      const res = await fetch(url, {
        method: isEdit ? "PATCH" : "POST",
        headers: sbHeaders,
        body: JSON.stringify(bodyData),
      });
      result = await res.json();

    // G) Auditoría de Registros y Facturas
    } else if (action === "audit_registro") {
      const res = await fetch(`${sbUrl}/rest/v1/obra_registros?id=eq.${payload.id}`, {
        method: "PATCH",
        headers: sbHeaders,
        body: JSON.stringify({
          alerta: payload.clearAlerta ? null : payload.alerta,
          tipo: payload.tipo || undefined,
        }),
      });
      result = await res.json();
    }

    return new Response(JSON.stringify({ ok: true, data: result }), { status: 200 });
  } catch (err) {
    console.error("ERROR_OBRA_ADMIN:", err.message);
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
}

