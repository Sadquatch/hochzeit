const CONTENT_PATH = "content/site-content.json";

const form = document.getElementById("rsvp-form");
const submitButton = document.getElementById("submit-btn");
const formStatus = document.getElementById("form-status");

const baseRequiredFields = ["first_name", "last_name", "attendance"];
const INVITE_TYPE_FULL = "full";
const INVITE_TYPE_CEREMONY = "ceremony";
const inviteType = getInviteTypeFromUrl();

function getInviteTypeFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const rawValue = (params.get("invite") || "").trim().toLowerCase();
  const normalized = rawValue.replaceAll("-", "").replaceAll("_", "").replaceAll(" ", "");

  if (
    normalized === INVITE_TYPE_CEREMONY ||
    normalized.startsWith(INVITE_TYPE_CEREMONY) ||
    normalized === "apero"
  ) {
    return INVITE_TYPE_CEREMONY;
  }
  return INVITE_TYPE_FULL;
}

function setFormStatus(message, type) {
  formStatus.textContent = message;
  formStatus.classList.remove("status-success", "status-error");
  if (type === "success") {
    formStatus.classList.add("status-success");
  }
  if (type === "error") {
    formStatus.classList.add("status-error");
  }
}

function scrollToFormStatus() {
  if (!formStatus) {
    return;
  }
  formStatus.scrollIntoView({ behavior: "smooth", block: "center" });
}

function clearErrors() {
  document.querySelectorAll(".field-error").forEach((el) => {
    el.textContent = "";
  });
  document.querySelectorAll(".input-error").forEach((el) => {
    el.classList.remove("input-error");
  });
}

function setFieldError(fieldName, message) {
  const errorEl = document.getElementById(`error-${fieldName}`);
  if (errorEl) {
    errorEl.textContent = message;
  }
  const input = form.elements[fieldName];
  if (!input) {
    return;
  }
  if (input instanceof RadioNodeList) {
    Array.from(input).forEach((radio) => radio.classList.add("input-error"));
  } else {
    input.classList.add("input-error");
  }
}

function collectPayload() {
  const data = new FormData(form);
  return {
    first_name: (data.get("first_name") || "").toString().trim(),
    last_name: (data.get("last_name") || "").toString().trim(),
    attendance: (data.get("attendance") || "").toString().trim(),
    travel_mode: (data.get("travel_mode") || "").toString().trim(),
    meal_preference: (data.get("meal_preference") || "").toString().trim(),
    dietary_notes: (data.get("dietary_notes") || "").toString().trim(),
    message: (data.get("message") || "").toString().trim(),
    invite_type: inviteType
  };
}

function validatePayload(payload) {
  const errors = {};
  for (const field of baseRequiredFields) {
    if (!payload[field]) {
      errors[field] = "Dieses Feld ist erforderlich.";
    }
  }
  const travelGroup = document.getElementById("travel-mode-group");
  const mealGroup = document.getElementById("meal-preference-group");
  const travelIsVisible = !!travelGroup && !travelGroup.classList.contains("is-hidden");
  const mealIsVisible = !!mealGroup && !mealGroup.classList.contains("is-hidden");

  const isAttending = payload.attendance === "yes";
  if (isAttending && travelIsVisible && !payload.travel_mode) {
    errors.travel_mode = "Dieses Feld ist erforderlich.";
  }
  if (isAttending && mealIsVisible && !payload.meal_preference) {
    errors.meal_preference = "Dieses Feld ist erforderlich.";
  }
  if (payload.attendance && payload.attendance !== "yes" && payload.attendance !== "no") {
    errors.attendance = "Bitte eine gültige Auswahl treffen.";
  }
  if (payload.travel_mode && payload.travel_mode !== "oev" && payload.travel_mode !== "auto") {
    errors.travel_mode = "Bitte ÖV oder Auto auswählen.";
  }
  if (
    payload.meal_preference &&
    payload.meal_preference !== "meat" &&
    payload.meal_preference !== "vegetarian" &&
    payload.meal_preference !== "vegan"
  ) {
    errors.meal_preference = "Bitte Fleisch, Vegetarisch oder Vegan auswählen.";
  }
  if (payload.first_name.length > 100) {
    errors.first_name = "Bitte maximal 100 Zeichen verwenden.";
  }
  if (payload.last_name.length > 100) {
    errors.last_name = "Bitte maximal 100 Zeichen verwenden.";
  }
  if (payload.dietary_notes.length > 1000) {
    errors.dietary_notes = "Bitte maximal 1000 Zeichen verwenden.";
  }
  if (payload.message.length > 1000) {
    errors.message = "Bitte maximal 1000 Zeichen verwenden.";
  }
  return errors;
}

async function submitRsvp(payload) {
  const response = await fetch("/api/rsvp", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || "Die Anmeldung konnte nicht gesendet werden.");
    error.fieldErrors = data.fieldErrors || {};
    throw error;
  }
  return data;
}

function mapSectionText(content) {
  setText("hero-couple", content.coupleNames);
  setText("hero-date", content.weddingDateLabel);
  setText("hero-text", content.heroText);
  setText("hero-deadline-note", content.heroDeadlineNote);
  setText("hotel-note-text", content.hotelNoteText);
  setText("locations-intro", content.locationsIntro);
  setText("rsvp-intro", content.rsvpIntro);
  setText("update-note-text", content.updateNoteText);
  setText("dresscode-text", content.dresscodeText);
  setText("team-intro", content.teamIntro);
  setText("footer-text", content.footerText);
  applyInviteTypeCopy(content);
  emphasizeDateInElement("hero-deadline-note", content.rsvpDeadline);
  emphasizeDateInElement("rsvp-intro", content.rsvpDeadline);
}

function applyInviteTypeCopy(content) {
  if (inviteType === INVITE_TYPE_CEREMONY) {
    setText(
      "rsvp-intro",
      content.rsvpIntroCeremony ||
        "Ihr seid zur Trauung und zum Sektempfang eingeladen. Bitte gebt uns Bescheid, ob ihr dabei seid."
    );
    setText(
      "locations-intro",
      content.locationsIntroCeremony ||
        "Für eure Einladung relevant sind die Infos zur Trauung in Leissigen."
    );
    return;
  }

  setText("rsvp-intro", content.rsvpIntroFull || content.rsvpIntro);
  setText("locations-intro", content.locationsIntro);
}

function setText(id, value) {
  const el = document.getElementById(id);
  if (el) {
    el.textContent = value || "";
  }
}

function emphasizeDateInElement(id, dateText) {
  if (!dateText) {
    return;
  }
  const el = document.getElementById(id);
  if (!el) {
    return;
  }
  const text = el.textContent || "";
  if (!text.includes(dateText)) {
    return;
  }

  const parts = text.split(dateText);
  const fragment = document.createDocumentFragment();
  for (let index = 0; index < parts.length; index += 1) {
    fragment.append(parts[index]);
    if (index < parts.length - 1) {
      const strong = document.createElement("strong");
      strong.textContent = dateText;
      fragment.append(strong);
    }
  }
  el.replaceChildren(fragment);
}

function setRadioGroupRequired(fieldName, isRequired) {
  const radioGroup = form.elements[fieldName];
  if (!(radioGroup instanceof RadioNodeList)) {
    return;
  }
  Array.from(radioGroup).forEach((radio) => {
    radio.required = isRequired;
  });
}

function clearFieldError(fieldName) {
  const errorEl = document.getElementById(`error-${fieldName}`);
  if (errorEl) {
    errorEl.textContent = "";
  }
}

function toggleAttendanceDependentFields() {
  const attendanceValue = form.elements.attendance.value;
  const isAttending = attendanceValue === "yes";
  const showMealAndDietary = isAttending && inviteType === INVITE_TYPE_FULL;
  const travelGroup = document.getElementById("travel-mode-group");
  const mealGroup = document.getElementById("meal-preference-group");
  const dietaryGroup = document.getElementById("dietary-notes-group");

  if (travelGroup) {
    travelGroup.classList.toggle("is-hidden", !isAttending);
    travelGroup.setAttribute("aria-hidden", String(!isAttending));
  }
  if (mealGroup) {
    mealGroup.classList.toggle("is-hidden", !showMealAndDietary);
    mealGroup.setAttribute("aria-hidden", String(!showMealAndDietary));
  }
  if (dietaryGroup) {
    dietaryGroup.classList.toggle("is-hidden", !showMealAndDietary);
    dietaryGroup.setAttribute("aria-hidden", String(!showMealAndDietary));
  }

  setRadioGroupRequired("travel_mode", isAttending);
  setRadioGroupRequired("meal_preference", showMealAndDietary);

  if (!isAttending || !showMealAndDietary) {
    const travelRadios = form.elements.travel_mode;
    if (!isAttending && travelRadios instanceof RadioNodeList) {
      Array.from(travelRadios).forEach((radio) => {
        radio.checked = false;
        radio.classList.remove("input-error");
      });
    }
    const mealRadios = form.elements.meal_preference;
    if (mealRadios instanceof RadioNodeList) {
      Array.from(mealRadios).forEach((radio) => {
        radio.checked = false;
        radio.classList.remove("input-error");
      });
    }
    if (!isAttending) {
      clearFieldError("travel_mode");
    }
    clearFieldError("meal_preference");
    form.elements.dietary_notes.value = "";
    form.elements.dietary_notes.classList.remove("input-error");
    clearFieldError("dietary_notes");
  }
}

function setupAttendanceFieldVisibility() {
  const attendanceRadios = form.elements.attendance;
  if (!(attendanceRadios instanceof RadioNodeList)) {
    return;
  }
  Array.from(attendanceRadios).forEach((radio) => {
    radio.addEventListener("change", toggleAttendanceDependentFields);
  });
  toggleAttendanceDependentFields();
}

function launchConfettiOnLoad() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return;
  }

  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, {
    position: "fixed",
    inset: "0",
    width: "100%",
    height: "100%",
    pointerEvents: "none",
    zIndex: "9999"
  });
  document.body.appendChild(canvas);

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    canvas.remove();
    return;
  }

  const colors = ["#c9a86a", "#a8b8a0", "#5e6e59", "#ffffff", "#e7d8c0"];
  const pieces = [];
  const totalPieces = Math.min(180, Math.max(90, Math.floor(window.innerWidth / 6)));
  const durationMs = 5200;
  const gravity = 0.075;
  const drag = 0.997;
  let animationId = 0;
  let startTime = 0;

  const resize = () => {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.floor(window.innerWidth * ratio);
    canvas.height = Math.floor(window.innerHeight * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  };

  const spawn = () => {
    pieces.length = 0;
    const leftOrigin = { x: -18, y: window.innerHeight * (0.25 + Math.random() * 0.2) };
    const rightOrigin = { x: window.innerWidth + 18, y: window.innerHeight * (0.25 + Math.random() * 0.2) };

    for (let i = 0; i < totalPieces; i += 1) {
      const fromLeft = i % 2 === 0;
      const origin = fromLeft ? leftOrigin : rightOrigin;
      const horizontalDirection = fromLeft ? 1 : -1;
      const speedX = 2.2 + Math.random() * 3.2;
      const speedY = -(2.8 + Math.random() * 3.4);
      const shapeRoll = Math.random();

      pieces.push({
        x: origin.x + (fromLeft ? Math.random() * 24 : -Math.random() * 24),
        y: origin.y + (Math.random() - 0.5) * 28,
        vx: horizontalDirection * speedX,
        vy: speedY,
        size: 4 + Math.random() * 8,
        rotation: Math.random() * Math.PI * 2,
        vr: -0.09 + Math.random() * 0.18,
        color: colors[Math.floor(Math.random() * colors.length)],
        shape: shapeRoll > 0.66 ? "streamer" : shapeRoll > 0.33 ? "rect" : "circle",
        sway: 0.6 + Math.random() * 1.4,
        swaySpeed: 0.02 + Math.random() * 0.03
      });
    }
  };

  const drawPiece = (piece, alpha) => {
    ctx.save();
    ctx.translate(piece.x, piece.y);
    ctx.rotate(piece.rotation);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = piece.color;
    if (piece.shape === "circle") {
      ctx.beginPath();
      ctx.arc(0, 0, piece.size * 0.45, 0, Math.PI * 2);
      ctx.fill();
    } else if (piece.shape === "streamer") {
      ctx.fillRect(-piece.size * 0.22, -piece.size, piece.size * 0.44, piece.size * 2);
    } else {
      ctx.fillRect(-piece.size / 2, -piece.size / 2, piece.size, piece.size * 0.65);
    }
    ctx.restore();
  };

  const tick = (timestamp) => {
    if (!startTime) {
      startTime = timestamp;
    }
    const elapsed = timestamp - startTime;
    const fadeStart = durationMs - 1400;
    const alpha = elapsed >= fadeStart ? Math.max(0, 1 - (elapsed - fadeStart) / 1400) : 1;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    for (const piece of pieces) {
      piece.vy += gravity;
      piece.vx *= drag;
      piece.vy *= drag;
      piece.x += Math.sin(elapsed * piece.swaySpeed + piece.rotation) * piece.sway;
      piece.x += piece.vx;
      piece.y += piece.vy;
      piece.rotation += piece.vr;
      drawPiece(piece, alpha);
    }

    if (elapsed < durationMs) {
      animationId = window.requestAnimationFrame(tick);
      return;
    }

    window.cancelAnimationFrame(animationId);
    window.removeEventListener("resize", resize);
    canvas.remove();
  };

  resize();
  spawn();
  window.addEventListener("resize", resize);
  animationId = window.requestAnimationFrame(tick);
}

function renderLocations(content) {
  const root = document.getElementById("location-cards");
  if (!root) {
    return;
  }
  root.innerHTML = "";
  const filteredLocations = content.locations.filter((location) => {
    if (!Array.isArray(location.inviteTypes) || location.inviteTypes.length === 0) {
      return true;
    }
    return location.inviteTypes.includes(inviteType);
  });

  for (const location of filteredLocations) {
    const card = document.createElement("article");
    card.className = "card";
    card.innerHTML = `
      <h3>${location.title}</h3>
      <p class="meta">${location.address}</p>
      <p>${location.travelHint}</p>
      <p class="actions">
        <a class="text-link" href="${location.mapLink}" target="_blank" rel="noopener noreferrer">Route öffnen</a>
      </p>
    `;
    root.appendChild(card);
  }
}

function renderTeam(content) {
  const root = document.getElementById("team-cards");
  if (!root) {
    return;
  }
  root.innerHTML = "";
  for (const member of content.team) {
    const tasks = member.tasks.map((task) => `<li>${task}</li>`).join("");
    const initials = member.name
      .split(" ")
      .filter(Boolean)
      .map((part) => part[0]?.toUpperCase() || "")
      .slice(0, 2)
      .join("");
    const avatar = member.image
      ? `<div class="person-avatar-wrap"><img class="person-avatar" src="${member.image}" alt="${member.name}"></div>`
      : `<div class="person-avatar-wrap"><div class="person-avatar person-avatar-placeholder" aria-hidden="true">${initials}</div></div>`;
    const phone = member.phoneRaw && member.phoneDisplay
      ? `<p><a class="text-link" href="tel:${member.phoneRaw}">${member.phoneDisplay}</a></p>`
      : "";
    const whatsapp = member.whatsapp
      ? `<p><a class="text-link" href="${member.whatsapp}" target="_blank" rel="noopener noreferrer">WhatsApp schreiben</a></p>`
      : "";
    const card = document.createElement("article");
    card.className = "card";
    card.innerHTML = `
      <div class="person-header">
        ${avatar}
        <div class="person-title">
          <h3>${member.name}</h3>
          <p class="meta">${member.role}</p>
        </div>
      </div>
      <ul>${tasks}</ul>
      ${phone}
      ${whatsapp}
    `;
    root.appendChild(card);
  }
}

function setupSectionHighlight() {
  const sections = Array.from(document.querySelectorAll("main section[id]"));
  const links = Array.from(document.querySelectorAll(".nav-link"));
  if (sections.length === 0 || links.length === 0) {
    return;
  }

  const linkById = new Map(links.map((link) => [link.getAttribute("href").slice(1), link]));
  const header = document.querySelector(".site-header");

  const setActiveLink = (sectionId) => {
    links.forEach((link) => link.classList.remove("active"));
    const activeLink = linkById.get(sectionId);
    if (activeLink) {
      activeLink.classList.add("active");
    }
  };

  const updateActiveLink = () => {
    const headerOffset = (header?.offsetHeight || 0) + 24;
    const scrollPosition = window.scrollY + headerOffset;
    let activeSectionId = sections[0].id;

    for (const section of sections) {
      if (section.offsetTop <= scrollPosition) {
        activeSectionId = section.id;
      } else {
        break;
      }
    }

    const nearBottom =
      window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
    if (nearBottom) {
      activeSectionId = sections[sections.length - 1].id;
    }

    setActiveLink(activeSectionId);
  };

  window.addEventListener("scroll", updateActiveLink, { passive: true });
  window.addEventListener("resize", updateActiveLink);
  updateActiveLink();
}

function setupMobileNav() {
  const nav = document.getElementById("primary-nav");
  const toggle = document.getElementById("nav-toggle");
  if (!nav || !toggle) {
    return;
  }

  const closeNav = () => {
    nav.classList.remove("open");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Menü öffnen");
  };

  toggle.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(isOpen));
    toggle.setAttribute("aria-label", isOpen ? "Menü schliessen" : "Menü öffnen");
  });

  nav.querySelectorAll(".nav-link").forEach((link) => {
    link.addEventListener("click", () => {
      if (window.innerWidth < 768) {
        closeNav();
      }
    });
  });
}

function setupSaveTheDateDownload() {
  const saveDateButton = document.getElementById("save-date-btn");
  if (!saveDateButton) {
    return;
  }

  saveDateButton.addEventListener("click", () => {
    const now = new Date();
    const dtStamp = now.toISOString().replaceAll("-", "").replaceAll(":", "").replace(/\.\d{3}Z$/, "Z");
    const uid = `save-the-date-20270612-${crypto.randomUUID()}@kuenzis-hochzeit.ch`;
    const icsLines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Künzis Hochzeit//DE",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "BEGIN:VEVENT",
      `UID:${uid}`,
      `DTSTAMP:${dtStamp}`,
      "DTSTART;VALUE=DATE:20270612",
      "DTEND;VALUE=DATE:20270613",
      "SUMMARY:Save the Date – Hochzeit Nathalie & Dominic",
      "DESCRIPTION:Wir heiraten am 12.06.2027 und freuen uns auf euch.",
      "LOCATION:Leissigen / Spiez",
      "END:VEVENT",
      "END:VCALENDAR"
    ];
    const icsContent = `${icsLines.join("\r\n")}\r\n`;
    const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
    const downloadUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = downloadUrl;
    link.download = "save-the-date-kuenzis-hochzeit-2027.ics";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(downloadUrl);
  });
}

async function initContent() {
  try {
    const response = await fetch(CONTENT_PATH, { cache: "no-cache" });
    if (!response.ok) {
      throw new Error("Inhaltsdatei konnte nicht geladen werden.");
    }
    const content = await response.json();
    mapSectionText(content);
    renderLocations(content);
    renderTeam(content);
  } catch (error) {
    console.error(error);
    setFormStatus("Inhalte konnten nicht vollständig geladen werden.", "error");
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearErrors();
  setFormStatus("", "");

  const payload = collectPayload();
  const localErrors = validatePayload(payload);
  if (Object.keys(localErrors).length > 0) {
    Object.entries(localErrors).forEach(([field, message]) => setFieldError(field, message));
    setFormStatus("Bitte korrigiert die markierten Felder.", "error");
    scrollToFormStatus();
    return;
  }

  submitButton.disabled = true;
  submitButton.textContent = "Wird gesendet ...";

  try {
    const result = await submitRsvp(payload);
    setFormStatus(
      result.message || "Vielen Dank für eure Anmeldung – wir haben sie erfolgreich erhalten.",
      "success"
    );
    scrollToFormStatus();
    form.reset();
    toggleAttendanceDependentFields();
  } catch (error) {
    const fieldErrors = error.fieldErrors || {};
    Object.entries(fieldErrors).forEach(([field, message]) => setFieldError(field, message));
    setFormStatus(error.message || "Senden fehlgeschlagen. Bitte später nochmals versuchen.", "error");
    scrollToFormStatus();
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "Anmeldung senden";
  }
});

void initContent();
setupSectionHighlight();
setupMobileNav();
setupAttendanceFieldVisibility();
launchConfettiOnLoad();
setupSaveTheDateDownload();
