# Agent-Hinweis: DB-/Pipeline-Konsistenz (verbindlich)

Bei **jeder** Änderung an RSVP-Datenmodell, Feldern, Validierung oder Export gilt zwingend:

1. **Code & Schema zusammen anpassen**
   - `worker.js` (POST/Export/Validierung)
   - Frontend (`public/index.html`, `public/script.js`, `public/styles.css`, `public/content/*`, `public/pictures/*`)
   - neue Migration unter `migrations/*.sql`

2. **Cloudflare synchronisieren**
   - Migration remote anwenden: `npm run db:migrate:remote`
   - Worker neu deployen: `npm run deploy`
   - Endpunkte live prüfen (`POST /api/rsvp`, `GET /api/rsvp/export.csv`)

3. **GitHub synchronisieren**
   - Änderungen committen und pushen (Code + Migration + Doku)
   - Falls Secrets genutzt werden: GitHub Actions Secrets mit Cloudflare-Secrets abgleichen
     (insb. `RSVP_EXPORT_TOKEN` == Worker `EXPORT_TOKEN`)

4. **Google Sheets / Pipeline prüfen**
   - GitHub Action `sync-rsvp-to-google-sheets` manuell ausführen
   - auf 200/Erfolg prüfen und kontrollieren, dass neue/umbenannte Spalten korrekt im Sheet ankommen

Ziel: **Keine Teil-Updates** mehr. Jede DB-Änderung ist erst abgeschlossen, wenn Cloudflare, GitHub und Sync-Pipeline konsistent und verifiziert sind.

## Aktueller Automations-Status

Die Automatisierung ist eingerichtet:

- **GitHub Actions Deploy-Pipeline** ist aktiv und deployt den Worker sowie D1-Migrationen automatisiert bei Push auf `main`.
- **Cloudflare-Anbindung** (Account/Token + Worker/D1) ist für die Pipeline konfiguriert.
- **Google-Sheets-Sync** läuft über die Action `sync-rsvp-to-google-sheets` (manuell + geplant) und zieht die RSVP-Daten aus dem CSV-Export.

Wichtige Arbeitsregel:

- **Kein manuelles Deploy** per `npm run deploy` für normale Änderungen.
- Deployments erfolgen standardmäßig **ausschließlich über GitHub Actions** via Push auf `main`.

Wichtige Voraussetzung bleibt: benötigte Secrets in GitHub und Cloudflare müssen aktuell und konsistent gehalten werden.
