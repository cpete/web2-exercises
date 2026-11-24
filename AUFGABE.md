# Übung – SQL Injection

```powershell
cd src/sqli
npm run sqli          # Terminal 1: verwundbaren Server starten → http://localhost:3002
npm run check:sqli    # Terminal 2: automatische Prüfung
```

## Teil A – Angreifen

1. Meldet euch **ohne Passwort als `admin`** an. Schaut im Server-Terminal, welches SQL
   tatsächlich ausgeführt wurde. Warum funktioniert euer Angriff?
2. Bringt die **Produktsuche** dazu, alle **Benutzernamen und Passwörter** auszugeben.
   *Tipp:* `UNION SELECT` – wie viele Spalten liefert die ursprüngliche Abfrage?
3. Gebt nur ein einzelnes `'` in die Suche ein. Welche Informationen erhaltet ihr – und
   warum hilft das einem Angreifer?

## Teil B – Absichern

4. Schreibt beide Abfragen auf **parametrisierte Queries** um
   (`db.prepare("... WHERE username = ?").get(username)`).
   *Achtung beim LIKE:* Wo gehören die `%` hin?
5. Ersetzt die detaillierten Fehlermeldungen durch eine **generische Meldung**;
   die Details gehören ins Server-Log.
6. Startet den Server neu und führt `npm run check:sqli` aus, bis alles ✅ ist.
