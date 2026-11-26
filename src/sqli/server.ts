/**
 * Übung 2 – MUSTERLÖSUNG:  npm run sqli:loesung
 *
 * Änderungen gegenüber der verwundbaren Version:
 *  1. Parametrisierte Queries (Platzhalter ?) statt String-Verkettung
 *  2. Wildcards (%) werden an den PARAMETER angehängt, nicht in den SQL-Code geschrieben
 *  3. Generische Fehlermeldungen an den Client, Details nur ins Server-Log
 *  (4. In echten Systemen zusätzlich: Passwörter hashen, DB-User mit minimalen Rechten)
 */
import express from "express";
import { createDb } from "../../src/lib/db.ts";
import { mountStyles, page } from "../../src/lib/html.ts";

const PORT = 3002;
const db = createDb();
const app = express();
app.use(express.urlencoded({ extended: false }));
mountStyles(app);

type LoginRow = { id: number; username: string; role: string };
type ProductRow = { name: string; price: number };

// Statements einmal vorbereiten – der SQL-Code steht fest, Eingaben sind nur noch DATEN.
const findUser = db.prepare("SELECT id, username, role FROM users WHERE username = ? AND password = ?");
const searchProducts = db.prepare("SELECT name, price FROM products WHERE name LIKE ? ESCAPE '\\'");

/** % und _ im Suchbegriff sollen wörtlich gemeint sein und keine Wildcards sein. */
function escapeLike(s: string): string {
  return s.replace(/[\\%_]/g, (c) => "\\" + c);
}

app.get("/", (_req, res) => {
  res.send(
    page(
      "Login & Produktsuche",
      `<h2>Login</h2>
       <form method="post" action="/login">
         <label>Benutzername <input name="username" autocomplete="off"></label>
         <label>Passwort <input name="password" type="password"></label>
         <button>Anmelden</button>
       </form>
       <h2>Produktsuche</h2>
       <form method="get" action="/search">
         <label>Suchbegriff <input name="q" placeholder="z. B. Hoodie"></label>
         <button>Suchen</button>
       </form>`,
    ),
  );
});

app.post("/login", (req, res) => {
  const username = String(req.body.username ?? "");
  const password = String(req.body.password ?? "");
  try {
    const user = findUser.get(username, password) as LoginRow | undefined;
    if (user) {
      res.send(page("Login", `<p class="ok">Willkommen, ${user.username}! (Rolle: ${user.role})</p><a href="/">Zurück</a>`));
    } else {
      res.status(401).send(page("Login", `<p class="error">Login fehlgeschlagen.</p><a href="/">Zurück</a>`));
    }
  } catch (err) {
    console.error("[login]", err); // Details nur ins Log
    res.status(500).send(page("Fehler", `<p class="error">Es ist ein Fehler aufgetreten.</p>`));
  }
});

app.get("/search", (req, res) => {
  const q = String(req.query.q ?? "").slice(0, 100); // zusätzlich: Länge begrenzen
  try {
    const rows = searchProducts.all(`%${escapeLike(q)}%`) as ProductRow[];
    const tableRows = rows.map((r) => `<tr><td>${r.name}</td><td>${r.price}</td></tr>`).join("");
    res.send(
      page(
        "Suche",
        `<p>${rows.length} Treffer</p>
         <table><tr><th>Produkt</th><th>Preis (€)</th></tr>${tableRows}</table>
         <p><a href="/">Zurück</a></p>`,
      ),
    );
  } catch (err) {
    console.error("[search]", err);
    res.status(500).send(page("Fehler", `<p class="error">Es ist ein Fehler aufgetreten.</p>`));
  }
});

app.listen(PORT, "127.0.0.1", () => {
  console.log(`✅ Abgesicherter SQLi-Server (Lösung) läuft auf http://127.0.0.1:${PORT}`);
});
