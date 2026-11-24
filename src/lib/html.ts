import type { Express } from "express";

const CSS = `
  * { box-sizing: border-box; }
  body { margin: 0; font-family: "Segoe UI", system-ui, sans-serif; background: #f4f6fa; color: #1b1f2a; }
  header { background: #1b1f2a; color: #fff; padding: 12px 24px; display: flex; gap: 16px; align-items: baseline; }
  header em { margin-left: auto; color: #ffb74d; font-size: 0.85rem; }
  main { max-width: 820px; margin: 24px auto; padding: 0 16px; }
  form { background: #fff; border: 1px solid #dde1ea; border-radius: 8px; padding: 16px; display: grid; gap: 10px; margin-bottom: 16px; }
  label { display: grid; gap: 4px; font-size: 0.9rem; }
  input, textarea { font: inherit; padding: 6px 8px; border: 1px solid #b8bfcc; border-radius: 4px; }
  button { justify-self: start; font: inherit; padding: 6px 16px; background: #1565c0; color: #fff; border: 0; border-radius: 4px; cursor: pointer; }
  table { border-collapse: collapse; width: 100%; background: #fff; }
  th, td { border: 1px solid #dde1ea; padding: 6px 10px; text-align: left; }
  .comment { background: #fff; border-left: 4px solid #1565c0; padding: 8px 12px; margin: 8px 0; }
  .ok { color: #2e7d32; font-weight: 600; } .error { color: #c62828; font-weight: 600; }
  pre { background: #1e2230; color: #e8eaf0; padding: 12px; border-radius: 6px; white-space: pre-wrap; }
  .hint { color: #5b6475; font-size: 0.9rem; }
`;

/** Liefert das Stylesheet unter /style.css aus (externes CSS -> CSP-freundlich). */
export function mountStyles(app: Express): void {
  app.get("/style.css", (_req, res) => {
    res.type("css").send(CSS);
  });
}

/** Minimales HTML-Layout. ACHTUNG: title und body werden NICHT escaped. */
export function page(title: string, body: string): string {
  return `<!doctype html>
<html lang="de">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>CampusShop – ${title}</title>
  <link rel="stylesheet" href="/style.css">
</head>
<body>
  <header><strong>🎓 CampusShop</strong><span>${title}</span><em>Übungsumgebung – nur lokal betreiben</em></header>
  <main>${body}</main>
</body>
</html>`;
}
