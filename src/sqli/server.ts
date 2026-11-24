/**
 * Übung – SQL Injection
 * ⚠️  ABSICHTLICH VERWUNDBAR – nur lokal starten:  npm run sqli
 */
import express from "express";
import { createDb } from "../lib/db.ts";
import { mountStyles, page } from "../lib/html.ts";

const PORT = 3002;
const db = createDb();
const app = express();
app.use(express.urlencoded({ extended: false }));
mountStyles(app);

type LoginRow = { id: number; username: string; role: string };
type ProductRow = { name: string; price: number };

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
       </form>
       <p class="hint">Die ausgeführten SQL-Statements erscheinen im Terminal des Servers.</p>`,
    ),
  );
});

app.post("/login", (req, res) => {
  const username = String(req.body.username ?? "");
  const password = String(req.body.password ?? "");

  // ⚠️ VERWUNDBAR: Benutzereingaben werden per String-Verkettung Teil des SQL-Codes
  const sql = `SELECT id, username, role FROM users WHERE username = '${username}' AND password = '${password}'`;
  console.log("[SQL]", sql);

  try {
    const user = db.prepare(sql).get() as LoginRow | undefined;
    if (user) {
      res.send(page("Login", `<p class="ok">Willkommen, ${user.username}! (Rolle: ${user.role})</p><a href="/">Zurück</a>`));
    } else {
      res.status(401).send(page("Login", `<p class="error">Login fehlgeschlagen.</p><a href="/">Zurück</a>`));
    }
  } catch (err) {
    // ⚠️ Ebenfalls problematisch: interne Fehlerdetails landen beim Client
    res.status(500).send(page("Fehler", `<pre>${(err as Error).message}\n\n${sql}</pre>`));
  }
});

app.get("/search", (req, res) => {
  const q = String(req.query.q ?? "");

  // ⚠️ VERWUNDBAR
  const sql = `SELECT name, price FROM products WHERE name LIKE '%${q}%'`;
  console.log("[SQL]", sql);

  try {
    const rows = db.prepare(sql).all() as ProductRow[];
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
    res.status(500).send(page("Fehler", `<pre>${(err as Error).message}\n\n${sql}</pre>`));
  }
});

app.listen(PORT, "127.0.0.1", () => {
  console.log(`⚠️  Verwundbarer SQLi-Server läuft auf http://127.0.0.1:${PORT}`);
});
