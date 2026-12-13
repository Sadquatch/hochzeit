# Hochzeitswebseite

Onepager für die Hochzeit von Nathalie Buchser & Dominic Künzi mit:

- Sektionen für Start, Locations, Tagesablauf, RSVP, Infos, Team
- zentraler Inhaltskonfiguration über `content/site-content.json`
- RSVP-API mit Cloudflare Worker + D1
- CSV-Export über geschützten Endpunkt

## Struktur

- `index.html` – Seitenstruktur (Onepager)
- `styles.css` – Designsystem (Creme/Salbei/Gold, responsive)
- `script.js` – Rendering aus Content-JSON, Nav-Highlight, RSVP-Clientlogik
- `content/site-content.json` – alle editierbaren Inhalte
- `worker.js` – API (`POST /api/rsvp`, `GET /api/rsvp/export.csv`)
- `migrations/0001_create_rsvps.sql` – D1-Schema

## Lokal starten

1. Abhängigkeiten installieren:
   ```bash
   npm install
   ```
2. D1 ist in `wrangler.toml` bereits auf `hochzeit-db` konfiguriert.
3. Optional für Exportschutz ein Secret setzen:
   ```bash
   wrangler secret put EXPORT_TOKEN
   ```
4. Migration lokal anwenden:
   ```bash
   npm run db:migrate:local
   ```
5. Worker lokal starten:
   ```bash
   npm run dev
   ```

Danach ist die Seite über Wrangler lokal erreichbar; das Formular sendet an `/api/rsvp`.

## API

- `POST /api/rsvp`
  - erwartet JSON mit `first_name`, `last_name`, `attendance` (`yes`/`no`)
  - optional: `dietary_notes`, `message`
  - validiert serverseitig und speichert in D1
- `GET /api/rsvp/export.csv`
  - Zugriff nur mit `Authorization: Bearer <token>` oder `?token=<token>`
  - liefert CSV-Download mit allen RSVP-Einträgen

