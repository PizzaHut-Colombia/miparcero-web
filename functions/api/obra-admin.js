export async function onRequestPost(context) {
  try {
    const { pin, action, payload } = await context.request.json();
    if (pin !== "2026") {
      return new Response(JSON.stringify({ error: "No autorizado" }), { status: 403 });
    }

    const sbUrl = context.env.VITE_SUPABASE_URL;
    const sbServiceKey = context.env.SUPABASE_SERVICE_ROLE_KEY;
    const sbHeaders = {
      "Content-Type": "application/json",
      apikey: sbServiceKey,
      Authorization: "Bearer " + sbServiceKey,
    };

    if (action === "update_material") {
      await fetch(`${sbUrl}/rest/v1/obra_materiales?id=eq.${payload.id}`, {
        method: "PATCH",
        headers: sbHeaders,
        body: JSON.stringify({
          unit_cost: Number(payload.unit_cost) || 0,
          ordered: Number(payload.ordered) || 0,
        }),
      });
    }

    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
}
