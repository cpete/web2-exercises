/**
 * Übung – Broken Access Control (IDOR, fehlende Rollenprüfung) + CSRF
 * ⚠️  ABSICHTLICH VERWUNDBAR – nur lokal starten:  npm run access
 *
 * Test-Accounts: alice / alice2026   ·   bob / bob2026   ·   admin / S3cr3t-Admin!
 */
import express from "express";
import type { NextFunction, Request, Response } from "express";
import { createDb } from "../lib/db.ts";
import { mountStyles, page } from "../lib/html.ts";
import { currentUser, startSession, type SessionUser } from "../lib/session.ts";

const PORT = 3004;
const db = createDb();
const app = express();
app.use(express.urlencoded({ extended: false }));
app.use(express.json());
mountStyles(app);

type OrderRow = { id: number; user_id: number; item: string; address: string; total: number };

/** Prüft nur: Ist überhaupt jemand angemeldet? */
function requireLogin(req: Request, res: Response, next: NextFunction): void {
  const user = currentUser(req);
  if (!user) {
    res.status(401).json({ error: "Nicht angemeldet" });
    return;
  }
  res.locals.user = user;
  next();
}

app.get("/", (_req, res) => {
  res.send(
    page(
      "Login",
      `<form method="post" action="/login">
         <label>Benutzername <input name="username"></label>
         <label>Passwort <input name="password" type="password"></label>
         <button>Anmelden</button>
       </form>
       <p class="hint">Test-Accounts: alice / alice2026 · bob / bob2026</p>`,
    ),
  );
});

app.post("/login", (req, res) => {
  const user = db
    .prepare("SELECT id, username, role FROM users WHERE username = ? AND password = ?")
    .get(String(req.body.username ?? ""), String(req.body.password ?? "")) as SessionUser | undefined;
  if (!user) {
    res.status(401).send(page("Login", `<p class="error">Login fehlgeschlagen.</p><a href="/">Zurück</a>`));
    return;
  }
  startSession(res, user, { httpOnly: true }); // ⚠️ kein SameSite-Attribut gesetzt
  res.redirect(303, "/konto");
});

app.get("/konto", (req, res) => {
  const user = currentUser(req);
  if (!user) {
    res.redirect(303, "/");
    return;
  }
  const { email } = db.prepare("SELECT email FROM users WHERE id = ?").get(user.id) as { email: string };
  const orders = db.prepare("SELECT id, item FROM orders WHERE user_id = ?").all(user.id) as Pick<OrderRow, "id" | "item">[];
  res.send(
    page(
      `Konto von ${user.username}`,
      `<h2>Meine Bestellungen</h2>
       <ul>${orders.map((o) => `<li><a href="/api/orders/${o.id}">Bestellung #${o.id}</a> – ${o.item}</li>`).join("")}</ul>
       <h2>E-Mail-Adresse ändern</h2>
       <p>Aktuell: <strong>${email}</strong></p>
       <form method="post" action="/konto/email">
         <label>Neue E-Mail <input name="email" type="email"></label>
         <button>Speichern</button>
       </form>
       <p class="hint">Admin-Bereich: <a href="/api/admin/users">/api/admin/users</a> (nur für Admins … angeblich)</p>`,
    ),
  );
});

// ⚠️ IDOR: Jede angemeldete Person kann JEDE Bestellung lesen
app.get("/api/orders/:id", requireLogin, (req, res) => {
  const order = db.prepare("SELECT * FROM orders WHERE id = ?").get(Number(req.params.id)) as OrderRow | undefined;
  if (!order) {
    res.status(404).json({ error: "Nicht gefunden" });
    return;
  }
  res.json(order);
});

// ⚠️ Fehlende Rollenprüfung: "angemeldet" ≠ "Admin"
app.get("/api/admin/users", requireLogin, (_req, res) => {
  res.json(db.prepare("SELECT id, username, email, role FROM users").all());
});

// ⚠️ CSRF: zustandsändernder Request ohne Token / Origin-Prüfung
app.post("/konto/email", requireLogin, (req, res) => {
  const user = res.locals.user as SessionUser;
  db.prepare("UPDATE users SET email = ? WHERE id = ?").run(String(req.body.email ?? ""), user.id);
  res.redirect(303, "/konto");
});

app.listen(PORT, "127.0.0.1", () => {
  console.log(`⚠️  Verwundbarer Access-Control-Server läuft auf http://127.0.0.1:${PORT}`);
});
