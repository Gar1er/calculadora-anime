function getCurrentSeasonInfo(date = new Date()) {
  const month = date.getUTCMonth() + 1; // 1..12
  const year = date.getUTCFullYear();
  if (month <= 3) return { season: "WINTER", year, label: `Invierno ${year}` };
  if (month <= 6) return { season: "SPRING", year, label: `Primavera ${year}` };
  if (month <= 9) return { season: "SUMMER", year, label: `Verano ${year}` };
  return { season: "FALL", year, label: `Otoño ${year}` };
}

async function fetchAndValidateSeasonalAnime(anilistId) {
  const numericId = Number(anilistId);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    return { ok: false, error: "ID de anime inválido." };
  }

  const query = `
    query ($id: Int) {
      Media(id: $id, type: ANIME) {
        id
        status
        format
        season
        seasonYear
        isAdult
        title {
          romaji
          english
        }
        nextAiringEpisode {
          episode
          airingAt
        }
      }
    }
  `;

  const res = await fetch("https://graphql.anilist.co", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ query, variables: { id: numericId } }),
  });

  if (!res.ok) {
    return { ok: false, error: "No se pudo validar el anime con AniList." };
  }

  const json = await res.json();
  const media = json?.data?.Media;

  if (!media) {
    return { ok: false, error: "El anime seleccionado no existe." };
  }

  if (media.isAdult) {
    return { ok: false, error: "Este título no está permitido en el ranking." };
  }

  const allowedFormats = ["TV", "TV_SHORT", "ONA"];
  if (!allowedFormats.includes(media.format)) {
    return {
      ok: false,
      error: "Solo se permiten series en emisión activa.",
    };
  }

  const currentSeason = getCurrentSeasonInfo();
  const isCurrentSeason =
    media.season === currentSeason.season &&
    media.seasonYear === currentSeason.year;

  const nowSec = Math.floor(Date.now() / 1000);
  const twoWeeksSec = 14 * 24 * 60 * 60;
  const airingAt = media.nextAiringEpisode?.airingAt;
  const isActivelyAiring =
    typeof airingAt === "number" &&
    airingAt >= nowSec - 86400 &&
    airingAt <= nowSec + twoWeeksSec;

  if (media.status !== "RELEASING" || (!isCurrentSeason && !isActivelyAiring)) {
    return {
      ok: false,
      error: "Este anime está en pausa o no pertenece a la temporada activa.",
    };
  }

  const displayTitle = (
    media.title?.english ||
    media.title?.romaji ||
    "Anime en emisión"
  ).slice(0, 80);

  return {
    ok: true,
    media: {
      anilistId: media.id,
      title: displayTitle,
      subtitle: currentSeason.label,
    },
  };
}

export async function onRequestPost(context) {
  const { request, env } = context;

  try {
    const body = await request.json();
    const { animeId, anilistId, turnstileToken } = body;

    if ((!animeId && !anilistId) || !turnstileToken) {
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

    const supabaseHeaders = {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
      "Content-Type": "application/json",
    };

    let targetAnimeId = animeId || null;

    // 2. Si viene por búsqueda (anilistId), validar en servidor que sea de temporada actual
    if (!targetAnimeId && anilistId) {
      const validation = await fetchAndValidateSeasonalAnime(anilistId);
      if (!validation.ok) {
        return new Response(JSON.stringify({ error: validation.error }), {
          status: 400,
          headers: { "Content-Type": "application/json" },
        });
      }

      const { media } = validation;

      // Buscar si ya existe por anilist_id
      const existingByAniListRes = await fetch(
        `${env.SUPABASE_URL}/rest/v1/weekly_ranking?anilist_id=eq.${media.anilistId}&select=id,votes`,
        { headers: supabaseHeaders },
      );
      const existingByAniList = await existingByAniListRes.json();

      if (Array.isArray(existingByAniList) && existingByAniList.length > 0) {
        targetAnimeId = existingByAniList[0].id;
      } else {
        // Buscar por título similar para evitar duplicados con animes cargados a mano
        const existingByTitleRes = await fetch(
          `${env.SUPABASE_URL}/rest/v1/weekly_ranking?title=ilike.${encodeURIComponent(media.title)}&select=id,votes`,
          { headers: supabaseHeaders },
        );
        const existingByTitle = await existingByTitleRes.json();

        if (Array.isArray(existingByTitle) && existingByTitle.length > 0) {
          targetAnimeId = existingByTitle[0].id;
          await fetch(
            `${env.SUPABASE_URL}/rest/v1/weekly_ranking?id=eq.${encodeURIComponent(targetAnimeId)}`,
            {
              method: "PATCH",
              headers: { ...supabaseHeaders, Prefer: "return=minimal" },
              body: JSON.stringify({
                anilist_id: media.anilistId,
                is_active: true,
              }),
            },
          );
        } else {
          // Insertar nuevo anime de temporada en weekly_ranking con 0 votos iniciales
          const insertRes = await fetch(
            `${env.SUPABASE_URL}/rest/v1/weekly_ranking`,
            {
              method: "POST",
              headers: { ...supabaseHeaders, Prefer: "return=representation" },
              body: JSON.stringify({
                anilist_id: media.anilistId,
                title: media.title,
                subtitle: media.subtitle,
                votes: 0,
                is_active: true,
              }),
            },
          );

          if (!insertRes.ok) {
            const insertErr = await insertRes.text();
            return new Response(
              JSON.stringify({
                error: `No se pudo agregar el anime: ${insertErr}`,
              }),
              { status: 500, headers: { "Content-Type": "application/json" } },
            );
          }

          const insertedRows = await insertRes.json();
          targetAnimeId = insertedRows?.[0]?.id;
        }
      }
    }

    if (!targetAnimeId) {
      return new Response(
        JSON.stringify({ error: "No se pudo identificar el anime a votar." }),
        { status: 400, headers: { "Content-Type": "application/json" } },
      );
    }

    // 3. Generar hash anónimo de IP + fecha diaria (YYYY-MM-DD)
    const msgBuffer = new TextEncoder().encode(
      ip + (env.VOTE_SALT || "_calculadora_anime_salt"),
    );
    const hashBuffer = await crypto.subtle.digest("SHA-256", msgBuffer);
    const voterHash = Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");

    const dayKey = new Date().toISOString().slice(0, 10);

    // 4. Registrar voto único diario en vote_logs
    const logRes = await fetch(`${env.SUPABASE_URL}/rest/v1/vote_logs`, {
      method: "POST",
      headers: { ...supabaseHeaders, Prefer: "return=minimal" },
      body: JSON.stringify({
        anime_id: targetAnimeId,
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

    // 5. Obtener votos actuales del anime en weekly_ranking
    const getRes = await fetch(
      `${env.SUPABASE_URL}/rest/v1/weekly_ranking?id=eq.${encodeURIComponent(targetAnimeId)}&select=votes`,
      { headers: supabaseHeaders },
    );
    const rows = await getRes.json();
    const newVotes = (rows?.[0]?.votes || 0) + 1;

    // 6. Actualizar contador semanal en weekly_ranking
    await fetch(
      `${env.SUPABASE_URL}/rest/v1/weekly_ranking?id=eq.${encodeURIComponent(targetAnimeId)}`,
      {
        method: "PATCH",
        headers: { ...supabaseHeaders, Prefer: "return=minimal" },
        body: JSON.stringify({ votes: newVotes, is_active: true }),
      },
    );

    return new Response(
      JSON.stringify({
        success: true,
        animeId: targetAnimeId,
        votes: newVotes,
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      },
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: `Detalle: ${err.message || err}` }),
      { status: 500, headers: { "Content-Type": "application/json" } },
    );
  }
}
