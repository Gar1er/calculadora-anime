// functions/api/vote.js
import { createClient } from "@supabase/supabase-js";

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
      }
    );

    const verifyData = await verifyRes.json();
    if (!verifyData.success) {
      return new Response(
        JSON.stringify({ error: "Verificación anti-bots fallida." }),
        { status: 403, headers: { "Content-Type": "application/json" } }
      );
    }

    // 2. Conectar a Supabase con Service Role (solo en servidor)
    const supabase = createClient(
      env.SUPABASE_URL,
      env.SUPABASE_SERVICE_ROLE_KEY
    );

    // 3. Huella única por semana (IP + deviceId + año-semana)
    const now = new Date();
    const weekNumber = Math.ceil(
      ((now - new Date(now.getFullYear(), 0, 1)) / 86400000 + 1) / 7
    );
    const weekKey = `${now.getFullYear()}-W${weekNumber}`;

    const encoder = new TextEncoder();
    const hashBuffer = await crypto.subtle.digest(
      "SHA-256",
      encoder.encode(`${clientIp || "unknown"}:${deviceId || "anon"}`)
    );
    const voterHash = Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");

    // 4. Registrar en vote_logs (falla si ya votó por ese anime esta semana)
    const { error: logError } = await supabase
      .from("vote_logs")
      .insert([{ anime_id: animeId, voter_hash: voterHash, week_key: weekKey }]);

    if (logError) {
      return new Response(
        JSON.stringify({ error: "Ya votaste por este anime esta semana." }),
        { status: 409, headers: { "Content-Type": "application/json" } }
      );
    }

    // 5. Incrementar contador en weekly_ranking
    const { data: current } = await supabase
      .from("weekly_ranking")
      .select("votes")
      .eq("id", animeId)
      .single();

    const newVotes = (current?.votes || 0) + 1;

    await supabase
      .from("weekly_ranking")
      .update({ votes: newVotes })
      .eq("id", animeId);

    return new Response(JSON.stringify({ success: true, votes: newVotes }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch {
    return new Response(
      JSON.stringify({ error: "Error interno del servidor." }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}