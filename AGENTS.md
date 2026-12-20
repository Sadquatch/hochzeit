# Agent-Hinweis: DB-/Pipeline-Konsistenz (verbindlich)

Bei **jeder** Änderung an RSVP-Datenmodell, Feldern, Validierung oder Export gilt zwingend:

1. **Code & Schema zusammen anpassen**
   - `worker.js` (POST/Export/Validierung)
   - Frontend (`index.html`, `script.js`, ggf. `public/*`)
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
