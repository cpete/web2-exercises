/**
 * Übung 3 – Cross-Site Scripting (Reflected, Stored, DOM-based)
 * ⚠️  ABSICHTLICH VERWUNDBAR – nur lokal starten:  npm run xss
 */
import { randomUUID } from "node:crypto";
import express from "express";
import { mountStyles, page } from "../lib/html.ts";
import { parseCookies } from "../lib/session.ts";

const PORT = 3003;
const app = express();
app.use(express.urlencoded({ extended: false }));
mountStyles(app);

type Comment = { author: string; text: string };
const comments: Comment[] = [
  { author: "alice", text: "Der Hoodie ist super bequem!" },
  { author: "bob", text: "Lieferung kam schon nach zwei Tagen 👍" },
];

// Jede:r Besucher:in bekommt eine "Session" – ⚠️ Cookie ohne HttpOnly
app.use((req, res, next) => {
  if (!parseCookies(req)["sid"]) {
    res.cookie("sid", randomUUID());
  }
  next();
});

// Gästebuch – ⚠️ Stored XSS
app.get("/", (_req, res) => {
  const list = comments.map((c) => `<div class="comment"><strong>${c.author}:</strong> ${c.text}</div>`).join("");
  res.send(
    page(
      "Gästebuch",
      `<form method="get" action="/search">
         <label>Produktsuche <input name="q"></label><button>Suchen</button>
       </form>
       <h2>Gästebuch</h2>
       ${list}
       <form method="post" action="/comments">
         <label>Name <input name="author"></label>
         <label>Kommentar <textarea name="text" rows="3"></textarea></label>
         <button>Eintragen</button>
       </form>
       <p><a href="/welcome#Gast">Zur persönlichen Begrüßung</a></p>`,
    ),
  );
});

app.post("/comments", (req, res) => {
  comments.push({ author: String(req.body.author ?? "anonym"), text: String(req.body.text ?? "") });
  res.redirect(303, "/");
});

// Suche – ⚠️ Reflected XSS
app.get("/search", (req, res) => {
  const q = String(req.query.q ?? "");
  res.send(page("Suche", `<p>Leider keine Treffer für „${q}“.</p><a href="/">Zurück</a>`));
});

// Begrüßung – ⚠️ DOM-based XSS (der Server sieht den #Fragment-Teil nie!)
app.get("/welcome", (_req, res) => {
  res.send(
    page(
      "Begrüßung",
      `<h2 id="greeting"></h2>
       <p class="hint">Probiert: /welcome#Ada</p>
       <script>
         const name = decodeURIComponent(location.hash.slice(1));
         document.getElementById("greeting").innerHTML = "Hallo " + name + "!";
       </script>`,
    ),
  );
});

app.listen(PORT, "127.0.0.1", () => {
  console.log(`⚠️  Verwundbarer XSS-Server läuft auf http://127.0.0.1:${PORT}`);
});
