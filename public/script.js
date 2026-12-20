const CONTENT_PATH = "content/site-content.json";

const form = document.getElementById("rsvp-form");
const submitButton = document.getElementById("submit-btn");
const formStatus = document.getElementById("form-status");

const requiredFields = ["first_name", "last_name", "attendance", "travel_mode", "meal_preference"];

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
    message: (data.get("message") || "").toString().trim()
  };
}

function validatePayload(payload) {
  const errors = {};
  for (const field of requiredFields) {
    if (!payload[field]) {
      errors[field] = "Dieses Feld ist erforderlich.";
    }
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
  setText("hero-hotel-note", content.heroHotelNote);
  setText("locations-intro", content.locationsIntro);
  setText("rsvp-intro", content.rsvpIntro);
  setText("update-note-text", content.updateNoteText);
  setText("no-kids-text", content.noKidsText);
  setText("dresscode-text", content.dresscodeText);
  setText("team-intro", content.teamIntro);
  setText("footer-text", content.footerText);
}

function setText(id, value) {
  const el = document.getElementById(id);
  if (el) {
    el.textContent = value || "";
  }
}

function renderLocations(content) {
  const root = document.getElementById("location-cards");
  if (!root) {
    return;
  }
  root.innerHTML = "";
  for (const location of content.locations) {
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
    const card = document.createElement("article");
    card.className = "card";
    card.innerHTML = `
      <h3>${member.name}</h3>
      <p class="meta">${member.role}</p>
      <ul>${tasks}</ul>
      <p><a class="text-link" href="tel:${member.phoneRaw}">${member.phoneDisplay}</a></p>
      <p><a class="text-link" href="${member.whatsapp}" target="_blank" rel="noopener noreferrer">WhatsApp schreiben</a></p>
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
    form.reset();
  } catch (error) {
    const fieldErrors = error.fieldErrors || {};
    Object.entries(fieldErrors).forEach(([field, message]) => setFieldError(field, message));
    setFormStatus(error.message || "Senden fehlgeschlagen. Bitte später nochmals versuchen.", "error");
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "Anmeldung senden";
  }
});

void initContent();
setupSectionHighlight();
setupMobileNav();
