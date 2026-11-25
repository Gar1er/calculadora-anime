// functions/api/vote.js
export async function onRequestPost(context) {
  const { request, env } = context;

  try {
    const { animeId, turnstileToken, deviceId } = await request.json();

    if (!animeId || !turnstileToken) {
      return new Response(JSON.stringify({ error: "Datos incompletos." }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    // 1. Verificar token anti-bots con Cloudflare Turnstile
    const clientIp = request.headers.get("CF-Connecting-IP") || "";
    const verifyRes = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          secret: env.TURNSTILE_SECRET_KEY,
          response: turnstileToken,
          remoteip: clientIp,
        }),
      },
    );

    const verifyData = await verifyRes.json();
    if (!verifyData.success) {
      return new Response(
        JSON.stringify({ error: "Verificación anti-bots fallida." }),
        { status: 403, headers: { "Content-Type": "application/json" } },
      );
    }

    // 2. Huella única por semana (IP + deviceId + año-semana)
    const now = new Date();
    const weekNumber = Math.ceil(
      ((now - new Date(now.getFullYear(), 0, 1)) / 86400000 + 1) / 7,
    );
    const weekKey = `${now.getFullYear()}-W${weekNumber}`;

    const encoder = new TextEncoder();
    const hashBuffer = await crypto.subtle.digest(
      "SHA-256",
      encoder.encode(`${clientIp || "unknown"}:${deviceId || "anon"}`),
    );
    const voterHash = Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");

    const supabaseHeaders = {
      "Content-Type": "application/json",
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
    };

    // 3. Registrar en vote_logs via REST API (falla con 409 si ya votó esta semana)
    const logRes = await fetch(`${env.SUPABASE_URL}/rest/v1/vote_logs`, {
      method: "POST",
      headers: { ...supabaseHeaders, Prefer: "return=minimal" },
      body: JSON.stringify({
        anime_id: animeId,
        voter_hash: voterHash,
        week_key: weekKey,
      }),
    });

    if (!logRes.ok) {
      return new Response(
        JSON.stringify({ error: "Ya votaste por este anime esta semana." }),
        { status: 409, headers: { "Content-Type": "application/json" } },
      );
    }

    // 4. Obtener votos actuales en weekly_ranking
    const getRes = await fetch(
      `${env.SUPABASE_URL}/rest/v1/weekly_ranking?id=eq.${encodeURIComponent(animeId)}&select=votes`,
      { headers: supabaseHeaders },
    );
    const rows = await getRes.json();
    const newVotes = (rows?.[0]?.votes || 0) + 1;

    // 5. Actualizar contador de votos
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
      JSON.stringify({ error: `Error: ${err.message || err}` }),
      { status: 500, headers: { "Content-Type": "application/json" } },
    );
  }
}
