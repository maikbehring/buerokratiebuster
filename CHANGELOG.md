# Changelog

## 1.0.1 – 2026-12-01

### Security

- Static server lehnt jetzt jede Pfadkomponente mit führendem `.` ab. `/.git/**`,
  `/.env` und vergleichbare Pfade sind nicht mehr erreichbar.
- Static server löst Pfade mit `fs.realpath` auf und liefert keine Symlink-Ziele
  außerhalb von `ROOT` aus.
- `POST /api/chat` akzeptiert nur noch `Content-Type: application/json`.
- `POST /api/chat` prüft `Origin` und `Sec-Fetch-Site` auf Same-Origin.
- API-Routen prüfen den `Host`-Header gegen `ALLOWED_HOSTS`; Loopback-Hosts werden
  automatisch eingetragen.
- Ein Nicht-Loopback-Start ohne `ALLOWED_HOSTS` wird verweigert.

### Tests

- `npm test` mit acht Regressionstests für Pfad-Exposure, Symlinks, Content-Type,
  Origin, Sec-Fetch-Site und Host-Bindung.
