const form = document.getElementById("rsvp-form");
const statusText = document.getElementById("status");

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const formData = new FormData(form);
  const payload = Object.fromEntries(formData.entries());

  console.log("Anmeldung erfasst:", payload);
  statusText.textContent = "Danke! Deine Anmeldung wurde lokal erfasst.";
  form.reset();
});
