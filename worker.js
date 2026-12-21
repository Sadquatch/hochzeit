const RATE_LIMIT_MAX = 8;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const rateLimitStore = new Map();

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/rsvp" && request.method === "POST") {
      return handleRsvpPost(request, env);
    }
    if (url.pathname === "/api/rsvp/export.csv" && request.method === "GET") {
      return handleRsvpExport(request, env, url);
    }
    if (env.ASSETS && typeof env.ASSETS.fetch === "function") {
      return env.ASSETS.fetch(request);
    }
    return jsonResponse({ error: "Not Found" }, 404);
  }
};

async function handleRsvpPost(request, env) {
  if (!env.DB) {
    return jsonResponse({ error: "Datenbank ist nicht konfiguriert." }, 500);
  }

  const forwardedIp = request.headers.get("X-Forwarded-For")?.split(",")[0]?.trim();
  const clientIp = request.headers.get("CF-Connecting-IP") || forwardedIp || "unknown";
  if (!checkRateLimit(clientIp)) {
    return jsonResponse(
      { error: "Zu viele Anfragen. Bitte in ein paar Minuten nochmals versuchen." },
      429
    );
  }

  let payload;
  try {
    payload = await request.json();
  } catch {
    return jsonResponse({ error: "Ungültiger JSON-Body." }, 400);
  }

  const { fieldErrors, cleaned } = validateRsvpPayload(payload);
  if (Object.keys(fieldErrors).length > 0) {
    return jsonResponse({ error: "Validierung fehlgeschlagen.", fieldErrors }, 400);
  }

  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();

  try {
    await env.DB.prepare(
      `INSERT INTO rsvps (
        id, created_at, first_name, last_name, attendance, dietary_needs,
        message, travel_mode, meal_preference, invite_type, source
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        id,
        createdAt,
        cleaned.first_name,
        cleaned.last_name,
        cleaned.attendance,
        cleaned.dietary_needs,
        cleaned.message,
        cleaned.travel_mode,
        cleaned.meal_preference,
        cleaned.invite_type,
        "web"
      )
      .run();
  } catch (error) {
    console.error("RSVP insert failed", error);
    return jsonResponse({ error: "Anmeldung konnte nicht gespeichert werden." }, 500);
  }

  return jsonResponse(
    {
      success: true,
      id,
      message: "Vielen Dank für eure Anmeldung – wir haben sie erfolgreich erhalten."
    },
    201
  );
}

async function handleRsvpExport(request, env, url) {
  if (!env.DB) {
    return jsonResponse({ error: "Datenbank ist nicht konfiguriert." }, 500);
  }
  if (!env.EXPORT_TOKEN) {
    return jsonResponse({ error: "Export-Secret ist nicht konfiguriert." }, 500);
  }

  const header = request.headers.get("Authorization");
  const bearer = header?.startsWith("Bearer ") ? header.slice("Bearer ".length).trim() : "";
  const queryToken = url.searchParams.get("token") || "";
  const suppliedToken = bearer || queryToken;

  if (suppliedToken !== env.EXPORT_TOKEN) {
    return jsonResponse({ error: "Unauthorized" }, 401);
  }

  let rows = [];
  try {
    const result = await env.DB.prepare(
      `SELECT
        created_at,
        first_name,
        last_name,
        attendance,
        travel_mode,
        meal_preference,
        invite_type,
        dietary_needs,
        message
      FROM rsvps
      ORDER BY created_at ASC`
    ).all();
    rows = result.results || [];
  } catch (error) {
    console.error("RSVP export failed", error);
    return jsonResponse({ error: "Export fehlgeschlagen." }, 500);
  }

  const headers = [
    "Zeitstempel",
    "Vorname",
    "Nachname",
    "Zusage",
    "Einladungstyp",
    "Anreise",
    "Menüwahl",
    "Allergien / Unverträglichkeiten",
    "Nachricht"
  ];
  const csvRows = [headers.join(",")];
  for (const row of rows) {
    csvRows.push(
      [
        row.created_at,
        row.first_name,
        row.last_name,
        row.attendance,
        normalizeInviteType(row.invite_type),
        normalizeTravelMode(row.travel_mode),
        normalizeMealPreference(row.meal_preference),
        row.dietary_needs || "",
        row.message || ""
      ]
        .map(csvEscape)
        .join(",")
    );
  }
  const csv = `\uFEFF${csvRows.join("\n")}`;

  return new Response(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="rsvp-export.csv"',
      "Cache-Control": "no-store"
    }
  });
}

function validateRsvpPayload(payload) {
  const legacyAllergies = sanitizeString(payload?.allergies);
  const legacyDietaryNeeds = sanitizeString(payload?.dietary_needs);
  const mergedDietaryNotes = sanitizeString(payload?.dietary_notes) || [legacyAllergies, legacyDietaryNeeds]
    .filter(Boolean)
    .join(" | ");

  const fieldErrors = {};
  const cleaned = {
    first_name: sanitizeString(payload?.first_name),
    last_name: sanitizeString(payload?.last_name),
    attendance: sanitizeString(payload?.attendance),
    invite_type: sanitizeString(payload?.invite_type) || "full",
    travel_mode: sanitizeString(payload?.travel_mode),
    meal_preference: sanitizeString(payload?.meal_preference),
    dietary_needs: mergedDietaryNotes,
    message: sanitizeString(payload?.message)
  };

  if (!cleaned.first_name) {
    fieldErrors.first_name = "Vorname ist erforderlich.";
  }
  if (!cleaned.last_name) {
    fieldErrors.last_name = "Nachname ist erforderlich.";
  }
  if (!cleaned.attendance) {
    fieldErrors.attendance = "Teilnahme ist erforderlich.";
  } else if (cleaned.attendance !== "yes" && cleaned.attendance !== "no") {
    fieldErrors.attendance = "Ungültige Teilnahme-Auswahl.";
  }
  if (cleaned.invite_type !== "full" && cleaned.invite_type !== "ceremony") {
    fieldErrors.invite_type = "Ungültiger Einladungstyp.";
  }
  if (cleaned.attendance === "yes") {
    if (!cleaned.travel_mode) {
      fieldErrors.travel_mode = "Anreise ist erforderlich.";
    } else if (cleaned.travel_mode !== "oev" && cleaned.travel_mode !== "auto") {
      fieldErrors.travel_mode = "Ungültige Anreise-Auswahl.";
    }
    if (cleaned.invite_type === "full") {
      if (!cleaned.meal_preference) {
        fieldErrors.meal_preference = "Menüwahl ist erforderlich.";
      } else if (
        cleaned.meal_preference !== "meat" &&
        cleaned.meal_preference !== "vegetarian" &&
        cleaned.meal_preference !== "vegan"
      ) {
        fieldErrors.meal_preference = "Ungültige Menüwahl.";
      }
    } else {
      cleaned.meal_preference = "";
      cleaned.dietary_needs = "";
    }
  } else {
    cleaned.travel_mode = "";
    cleaned.meal_preference = "";
  }

  enforceMaxLength(cleaned.first_name, 100, "first_name", fieldErrors, "Maximal 100 Zeichen.");
  enforceMaxLength(cleaned.last_name, 100, "last_name", fieldErrors, "Maximal 100 Zeichen.");
  enforceMaxLength(cleaned.dietary_needs, 1000, "dietary_notes", fieldErrors, "Maximal 1000 Zeichen.");
  enforceMaxLength(cleaned.message, 1000, "message", fieldErrors, "Maximal 1000 Zeichen.");

  return { fieldErrors, cleaned };
}

function enforceMaxLength(value, maxLength, key, fieldErrors, message) {
  if (value.length > maxLength) {
    fieldErrors[key] = message;
  }
}

function sanitizeString(value) {
  if (typeof value !== "string") {
    return "";
  }
  return value.trim();
}

function checkRateLimit(clientIp) {
  const now = Date.now();
  const existing = rateLimitStore.get(clientIp);

  if (!existing || now > existing.resetAt) {
    rateLimitStore.set(clientIp, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }

  if (existing.count >= RATE_LIMIT_MAX) {
    return false;
  }
  existing.count += 1;
  return true;
}

function csvEscape(value) {
  const text = String(value ?? "");
  const escaped = text.replaceAll('"', '""');
  return `"${escaped}"`;
}

function normalizeTravelMode(value) {
  if (value === "oev") {
    return "ÖV";
  }
  if (value === "auto") {
    return "Auto";
  }
  return "";
}

function normalizeMealPreference(value) {
  if (value === "meat") {
    return "Fleisch";
  }
  if (value === "vegetarian") {
    return "Vegetarisch";
  }
  if (value === "vegan") {
    return "Vegan";
  }
  return "";
}

function normalizeInviteType(value) {
  if (value === "ceremony") {
    return "Trauung & Sektempfang";
  }
  return "Trauung, Sektempfang & Fest";
}

function jsonResponse(payload, status) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}
