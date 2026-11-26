/**
 * Übung – MUSTERLÖSUNG:  npm run xss
 *
 *  1. Sanitizing mit DOMPurify (sanitizeHtml()) an jeder Ausgabestelle
 *  2. DOM: textContent statt innerHTML, Skript in externe Datei ausgelagert
 *  3. Content-Security-Policy ohne 'unsafe-inline' (zweite Verteidigungslinie)
 *  4. Session-Cookie mit HttpOnly + SameSite
 *  5. Eingaben in der Länge begrenzt (Validierung ≠ Encoding, aber sinnvoll)
 */
import { randomUUID } from "node:crypto";
import createDOMPurify from "dompurify";
import express from "express";
import { JSDOM } from "jsdom";
import { mountStyles, page } from "../../src/lib/html.ts";
import { parseCookies } from "../../src/lib/session.ts";

const PORT = 3003;
const app = express();
app.use(express.urlencoded({ extended: false }));

// DOMPurify braucht ein DOM – serverseitig stellt jsdom das window bereit.
const DOMPurify = createDOMPurify(new JSDOM("").window);

/**
 * Kontext: HTML-Text (Element-Inhalt). Gefährliche Tags/Attribute (script, onerror, javascript:-URLs …)
 * werden entfernt, harmlose Formatierung bleibt erhalten.
 * ACHTUNG: Das Ergebnis ist NICHT für Attributwerte, <script> oder URLs gedacht!
 */
function sanitizeHtml(s: string): string {
  return DOMPurify.sanitize(s);
}

// Sicherheits-Header für alle Antworten
app.use((_req, res, next) => {
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
  );
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  next();
});
mountStyles(app);

type Comment = { author: string; text: string };
const comments: Comment[] = [
  { author: "alice", text: "Der Hoodie ist super bequem!" },
  { author: "bob", text: "Lieferung kam schon nach zwei Tagen 👍" },
];

app.use((req, res, next) => {
  if (!parseCookies(req)["sid"]) {
    res.cookie("sid", randomUUID(), { httpOnly: true, sameSite: "lax" /* in Produktion zusätzlich: secure: true */ });
  }
  next();
});

app.get("/", (_req, res) => {
  const list = comments
    .map((c) => `<div class="comment"><strong>${sanitizeHtml(c.author)}:</strong> ${sanitizeHtml(c.text)}</div>`)
    .join("");
  res.send(
    page(
      "Gästebuch",
      `<form method="get" action="/search">
         <label>Produktsuche <input name="q"></label><button>Suchen</button>
       </form>
       <h2>Gästebuch</h2>
       ${list}
       <form method="post" action="/comments">
         <label>Name <input name="author" maxlength="40"></label>
         <label>Kommentar <textarea name="text" rows="3" maxlength="500"></textarea></label>
         <button>Eintragen</button>
       </form>
       <p><a href="/welcome#Gast">Zur persönlichen Begrüßung</a></p>`,
    ),
  );
});

app.post("/comments", (req, res) => {
  const author = String(req.body.author ?? "").trim().slice(0, 40) || "anonym";
  const text = String(req.body.text ?? "").trim().slice(0, 500);
  if (text) comments.push({ author, text }); // gespeichert wird der ROHE Text – kodiert wird bei der Ausgabe
  res.redirect(303, "/");
});

app.get("/search", (req, res) => {
  const q = String(req.query.q ?? "");
  res.send(page("Suche", `<p>Leider keine Treffer für „${sanitizeHtml(q)}“.</p><a href="/">Zurück</a>`));
});

app.get("/welcome", (_req, res) => {
  res.send(
    page(
      "Begrüßung",
      `<h2 id="greeting"></h2>
       <p class="hint">Probiert: /welcome#Ada</p>
       <script src="/welcome.js"></script>`,
    ),
  );
});

// Externes Skript statt Inline-Skript → mit script-src 'self' erlaubt
app.get("/welcome.js", (_req, res) => {
  res.type("js").send(`
    const name = decodeURIComponent(location.hash.slice(1));
    document.getElementById("greeting").textContent = "Hallo " + name + "!";
  `);
});

app.listen(PORT, "127.0.0.1", () => {
  console.log(`✅ Abgesicherter XSS-Server (Lösung) läuft auf http://127.0.0.1:${PORT}`);
});
