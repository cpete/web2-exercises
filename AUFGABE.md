# Übung – Broken Access Control + CSRF

```powershell
cd src/access-control
npm run access          # Terminal 1 → http://localhost:3004
npm run check:access    # Terminal 2
```

Test-Accounts: `alice / alice2026` · `bob / bob2026`

## Teil A – Angreifen

1. Meldet euch als **bob** an und öffnet eine eurer Bestellungen. Schaut euch die URL an.
   Könnt ihr **alices Lieferadresse** lesen?
2. Ruft als bob **`/api/admin/users`** auf. Was seht ihr?

## Teil B – Absichern

3. `/api/orders/:id`: Gebt eine Bestellung nur zurück, wenn sie der angemeldeten Person
   gehört. *Tipp:* Die Prüfung gehört direkt in die SQL-Abfrage.
4. Schreibt eine Middleware `requireRole("admin")` und schützt damit den Admin-Endpunkt.
5. `npm run check:access` – die ersten vier Zeilen sollten jetzt ✅ sein.

## Teil C – CSRF

6. Startet zusätzlich `npm run attacker`, meldet euch im Browser als bob an und öffnet
   **innerhalb von zwei Minuten** `http://127.0.0.1:4000`. Was passiert mit bobs E-Mail-Adresse?
   > Chrome behandelt Cookies ohne `SameSite` standardmäßig als `Lax`, macht aber für frisch
   > gesetzte Cookies 2 Minuten lang eine Ausnahme bei Top-Level-POSTs. Firefox setzt diese
   > Voreinstellung nicht. → **Verlasst euch nie auf Browser-Defaults!**
7. Schützt `/konto/email` mit
   - `sameSite: "lax"` (oder `"strict"`) am Session-Cookie,
   - einem **CSRF-Token** pro Session (verstecktes Formularfeld `_csrf`, serverseitig prüfen),
   - einer Prüfung des **`Origin`-Headers**.
8. `npm run check:access` → alles ✅?
