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
    const error = new Error(data.error || "Die Rückmeldung konnte nicht gesendet werden.");
    error.fieldErrors = data.fieldErrors || {};
    throw error;
  }
  return data;
}

function mapSectionText(content) {
  document.getElementById("hero-couple").textContent = content.coupleNames;
  document.getElementById("hero-date").textContent = content.weddingDateLabel;
  document.getElementById("hero-text").textContent = content.heroText;
  document.getElementById("locations-intro").textContent = content.locationsIntro;
  document.getElementById("timeline-intro").textContent = content.timelineIntro;
  document.getElementById("rsvp-intro").textContent = content.rsvpIntro;
  document.getElementById("rsvp-deadline").textContent = `Rückmeldung bis ${content.rsvpDeadline}.`;
  document.getElementById("no-kids-text").textContent = content.noKidsText;
  document.getElementById("dresscode-text").textContent = content.dresscodeText;
  document.getElementById("team-intro").textContent = content.teamIntro;
  document.getElementById("footer-text").textContent = content.footerText;
}

function renderLocations(content) {
  const root = document.getElementById("location-cards");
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

function renderTimeline(content) {
  const root = document.getElementById("timeline-list");
  root.innerHTML = "";
  for (const step of content.timeline) {
    const li = document.createElement("li");
    li.className = "timeline-item";
    li.innerHTML = `
      <div class="timeline-row">
        <span>${step.icon}</span>
        <h3>${step.title}</h3>
      </div>
      <p class="timeline-time">${step.time || "--:--"}</p>
      <p>${step.description}</p>
    `;
    root.appendChild(li);
  }
}

function renderTeam(content) {
  const root = document.getElementById("team-cards");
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
  const sections = document.querySelectorAll("main section[id]");
  const links = Array.from(document.querySelectorAll(".nav-link"));
  const linkById = new Map(links.map((link) => [link.getAttribute("href").slice(1), link]));

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) {
          continue;
        }
        links.forEach((link) => link.classList.remove("active"));
        const activeLink = linkById.get(entry.target.id);
        if (activeLink) {
          activeLink.classList.add("active");
        }
      }
    },
    {
      threshold: 0.35,
      rootMargin: "-30% 0px -50% 0px"
    }
  );

  sections.forEach((section) => observer.observe(section));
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
    renderTimeline(content);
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
      result.message || "Vielen Dank für eure Rückmeldung – wir haben sie erfolgreich erhalten.",
      "success"
    );
    form.reset();
  } catch (error) {
    const fieldErrors = error.fieldErrors || {};
    Object.entries(fieldErrors).forEach(([field, message]) => setFieldError(field, message));
    setFormStatus(error.message || "Senden fehlgeschlagen. Bitte später nochmals versuchen.", "error");
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "Rückmeldung senden";
  }
});

void initContent();
setupSectionHighlight();
