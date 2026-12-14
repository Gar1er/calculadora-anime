export async function onRequestPost(context) {
  const { request, env } = context;

  try {
    const body = await request.json();
    const { animeId, turnstileToken } = body;

    if (!animeId || !turnstileToken) {
      return new Response(
        JSON.stringify({ error: "Faltan datos requeridos." }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    const ip = request.headers.get("CF-Connecting-IP") || "0.0.0.0";

    // 1. Validar token con Cloudflare Turnstile
    const formData = new FormData();
    formData.append("secret", env.TURNSTILE_SECRET_KEY);
    formData.append("response", turnstileToken);
    formData.append("remoteip", ip);

    const turnstileRes = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      { method: "POST", body: formData },
    );
    const turnstileData = await turnstileRes.json();

    if (!turnstileData.success) {
      return new Response(
        JSON.stringify({ error: "Verificación anti-bot fallida." }),
        { status: 403, headers: { "Content-Type": "application/json" } },
      );
    }

    // 2. Generar hash anónimo de IP + fecha diaria (YYYY-MM-DD)
    const msgBuffer = new TextEncoder().encode(
      ip + (env.VOTE_SALT || "_calculadora_anime_salt"),
    );
    const hashBuffer = await crypto.subtle.digest("SHA-256", msgBuffer);
    const voterHash = Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");

    const dayKey = new Date().toISOString().slice(0, 10); // Ej. "2026-11-25"

    const supabaseHeaders = {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
      "Content-Type": "application/json",
    };

    // 3. Registrar voto único diario en vote_logs (columnas: anime_id, voter_hash, week_key)
    const logRes = await fetch(`${env.SUPABASE_URL}/rest/v1/vote_logs`, {
      method: "POST",
      headers: { ...supabaseHeaders, Prefer: "return=minimal" },
      body: JSON.stringify({
        anime_id: animeId,
        voter_hash: voterHash,
        week_key: dayKey,
      }),
    });

    if (!logRes.ok) {
      if (logRes.status === 409) {
        return new Response(
          JSON.stringify({
            error:
              "Ya usaste tu voto diario. Vuelve mañana para votar de nuevo.",
          }),
          { status: 409, headers: { "Content-Type": "application/json" } },
        );
      }
      const errDetail = await logRes.text();
      return new Response(JSON.stringify({ error: `Error BD: ${errDetail}` }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }

    // 4. Obtener votos actuales del anime en weekly_ranking
    const getRes = await fetch(
      `${env.SUPABASE_URL}/rest/v1/weekly_ranking?id=eq.${encodeURIComponent(animeId)}&select=votes`,
      { headers: supabaseHeaders },
    );
    const rows = await getRes.json();
    const newVotes = (rows?.[0]?.votes || 0) + 1;

    // 5. Actualizar contador semanal en weekly_ranking
    await fetch(
      `${env.SUPABASE_URL}/rest/v1/weekly_ranking?id=eq.${encodeURIComponent(animeId)}`,
      {
        method: "PATCH",
        headers: { ...supabaseHeaders, Prefer: "return=minimal" },
        body: JSON.stringify({ votes: newVotes }),
      },
    );

    return new Response(JSON.stringify({ success: true, votes: newVotes }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: `Detalle: ${err.message || err}` }),
      { status: 500, headers: { "Content-Type": "application/json" } },
    );
  }
}
