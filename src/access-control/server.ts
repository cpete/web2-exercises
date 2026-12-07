/**
 * Übung 4 – MUSTERLÖSUNG:  npm run access:loesung
 *
 *  1. Objekt-Autorisierung: Besitz wird in der Query geprüft (WHERE id = ? AND user_id = ?)
 *  2. Rollenprüfung per Middleware requireRole("admin")
 *  3. CSRF: SameSite=Lax + Synchronizer-Token + Origin-Prüfung
 *  4. 404 statt 403 bei fremden Objekten → verrät nicht, dass die ID existiert
 */
import { randomBytes, timingSafeEqual } from "node:crypto";
import express from "express";
import type { NextFunction, Request, Response } from "express";
import { createDb } from "../../src/lib/db.ts";
import { mountStyles, page } from "../../src/lib/html.ts";
import { currentUser, sessionId, startSession, type SessionUser } from "../../src/lib/session.ts";

const PORT = 3004;
const ALLOWED_ORIGINS = new Set([`http://localhost:${PORT}`, `http://127.0.0.1:${PORT}`]);
const db = createDb();
const app = express();
app.use(express.urlencoded({ extended: false }));
app.use(express.json());
mountStyles(app);

type OrderRow = { id: number; user_id: number; item: string; address: string; total: number };

const csrfTokens = new Map<string, string>(); // Session-ID → Token

function requireLogin(req: Request, res: Response, next: NextFunction): void {
  const user = currentUser(req);
  if (!user) {
    res.status(401).json({ error: "Nicht angemeldet" });
    return;
  }
  res.locals.user = user;
  next();
}

function requireRole(role: string) {
  return (req: Request, res: Response, next: NextFunction): void => {
    requireLogin(req, res, () => {
      if ((res.locals.user as SessionUser).role !== role) {
        res.status(403).json({ error: "Keine Berechtigung" });
        return;
      }
      next();
    });
  };
}

function verifyCsrf(req: Request, res: Response, next: NextFunction): void {
  // (a) Origin-Prüfung: Browser senden bei Cross-Origin-POSTs immer einen Origin-Header
  const origin = req.headers.origin;
  if (origin !== undefined && !ALLOWED_ORIGINS.has(origin)) {
    res.status(403).send("Ungültige Herkunft");
    return;
  }
  // (b) Synchronizer-Token: muss zum Token der Session passen
  const expected = csrfTokens.get(sessionId(req) ?? "");
  const actual = String(req.body?._csrf ?? "");
  if (!expected || expected.length !== actual.length || !timingSafeEqual(Buffer.from(expected), Buffer.from(actual))) {
    res.status(403).send("Ungültiges CSRF-Token");
    return;
  }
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
  const sid = startSession(res, user, { httpOnly: true, sameSite: "lax" /* Produktion: secure: true */ });
  csrfTokens.set(sid, randomBytes(32).toString("hex"));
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
  const token = csrfTokens.get(sessionId(req) ?? "") ?? "";
  res.send(
    page(
      `Konto von ${user.username}`,
      `<h2>Meine Bestellungen</h2>
       <ul>${orders.map((o) => `<li><a href="/api/orders/${o.id}">Bestellung #${o.id}</a> – ${o.item}</li>`).join("")}</ul>
       <h2>E-Mail-Adresse ändern</h2>
       <p>Aktuell: <strong>${email}</strong></p>
       <form method="post" action="/konto/email">
         <input type="hidden" name="_csrf" value="${token}">
         <label>Neue E-Mail <input name="email" type="email"></label>
         <button>Speichern</button>
       </form>`,
    ),
  );
});

app.get("/api/orders/:id", requireLogin, (req, res) => {
  const user = res.locals.user as SessionUser;
  const order = db
    .prepare("SELECT * FROM orders WHERE id = ? AND user_id = ?")
    .get(Number(req.params.id), user.id) as OrderRow | undefined;
  if (!order) {
    res.status(404).json({ error: "Nicht gefunden" }); // gleiche Antwort für "gibt's nicht" und "nicht deins"
    return;
  }
  res.json(order);
});

app.get("/api/admin/users", requireRole("admin"), (_req, res) => {
  res.json(db.prepare("SELECT id, username, email, role FROM users").all());
});

app.post("/konto/email", requireLogin, verifyCsrf, (req, res) => {
  const user = res.locals.user as SessionUser;
  db.prepare("UPDATE users SET email = ? WHERE id = ?").run(String(req.body.email ?? ""), user.id);
  res.redirect(303, "/konto");
});

app.listen(PORT, "127.0.0.1", () => {
  console.log(`✅ Abgesicherter Access-Control-Server (Lösung) läuft auf http://127.0.0.1:${PORT}`);
});
