# Hochzeitswebseite

Onepager für die Hochzeit von Nathalie & Dominic mit:

- Sektionen für Start, Anmeldung, Infos, Locations, Team
- zentraler Inhaltskonfiguration über `public/content/site-content.json`
- RSVP-API mit Cloudflare Worker + D1
- CSV-Export über geschützten Endpunkt

## Struktur

- `public/index.html` – Seitenstruktur (Onepager)
- `public/styles.css` – Designsystem (Creme/Salbei/Gold, responsive)
- `public/script.js` – Rendering aus Content-JSON, Nav-Highlight, Formularlogik
- `public/content/site-content.json` – alle editierbaren Inhalte
- `public/pictures/*` – Bilder
- `worker.js` – API (`POST /api/rsvp`, `GET /api/rsvp/export.csv`)
- `migrations/*.sql` – D1-Schema/Migrationen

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
  - erwartet JSON mit `first_name`, `last_name`, `attendance` (`yes`/`no`) und `invite_type` (`full`/`ceremony`)
  - `travel_mode` (`oev`/`auto`) ist nur bei `attendance = "yes"` erforderlich
  - `meal_preference` (`meat`/`vegetarian`/`vegan`) ist nur bei `attendance = "yes"` und `invite_type = "full"` erforderlich
  - optional: `dietary_notes`, `message`
  - validiert serverseitig und speichert in D1
- `GET /api/rsvp/export.csv`
  - Zugriff nur mit `Authorization: Bearer <token>` oder `?token=<token>`
  - liefert CSV-Download mit allen RSVP-Einträgen

## Einladungs-Typen per URL

Die gleiche Website kann in zwei Modi geöffnet werden:

- `/?invite=full` → Einladung für Trauung, Apéro und Festessen
- `/?invite=ceremony` → Einladung für Trauung und Apéro

Der Modus steuert die sichtbaren Inhalte und die RSVP-Validierung.

## Google Sheets Automatisierung

Eine GitHub Action synchronisiert die RSVP-Daten automatisch aus dem CSV-Export in ein Google Sheet:

- Workflow: `.github/workflows/sync-rsvp-to-google-sheets.yml`
- Script: `scripts/sync_rsvp_to_sheets.py`
- Zeitplan: täglich um `06:00 UTC` (zusätzlich manuell per `Run workflow`)

### Einmalige Einrichtung

1. In Google Cloud ein Service Account für die Sheets API erstellen und JSON-Key herunterladen.
2. In Google Sheet die Service-Account-E-Mail als Editor freigeben.
3. In GitHub unter **Settings → Secrets and variables → Actions** folgende **Repository Secrets** setzen:
   - `RSVP_EXPORT_URL`  
     z. B. `https://hochzeit-rsvp.<subdomain>.workers.dev/api/rsvp/export.csv`
   - `RSVP_EXPORT_TOKEN`
   - `GOOGLE_SHEETS_SERVICE_ACCOUNT_JSON` (kompletter JSON-Inhalt in einer Zeile)
   - `GOOGLE_SHEETS_SPREADSHEET_ID` (aus der Sheet-URL)
   - optional: `GOOGLE_SHEETS_TAB_NAME` (Default ist `RSVP`)

Danach kannst du den Workflow manuell starten oder auf den täglichen Lauf warten.

## Auto-Deploy bei Push auf `main`

Workflow: `.github/workflows/deploy-worker.yml`

- Läuft bei jedem Push auf `main` (zusätzlich manuell via `workflow_dispatch`)
- Führt zuerst `npm run db:migrate:remote` aus
- Deployt danach den Worker mit `npm run deploy`

Benötigte GitHub Repository Secrets:

- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`

