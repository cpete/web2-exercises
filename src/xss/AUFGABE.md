# Übung – Cross-Site Scripting

```powershell
npm run xss          # Terminal 1 → http://localhost:3003 (im Browser öffnen!)
npm run check:xss    # Terminal 2
```

## Teil A – Angreifen

Ziel ist jeweils ein `alert(document.cookie)` im Browser.

1. **Reflected:** über die Produktsuche. Warum ist ein `<script>`-Tag hier nicht unbedingt nötig?
   *Tipp:* `<img src=x onerror=…>`
2. **Stored:** über das Gästebuch. Wer ist von diesem Angriff betroffen – und wie lange?
3. **DOM-based:** über `/welcome#…`. Schaut in den Netzwerk-Tab der DevTools: Kommt euer
   Payload überhaupt beim Server an?
4. Überlegt: Was könnte ein echter Angreifer statt `alert()` tun?

## Teil B – Absichern

5. Nutzt DOMPurify (von npm) als Sanitizer und wendet ihn an **jeder** Ausgabestelle an (Output Encoding).
6. DOM-XSS: Ersetzt `innerHTML` durch `textContent`.
7. Setzt das Session-Cookie mit `httpOnly: true` und `sameSite: "lax"`.
8. Setzt einen **Content-Security-Policy**-Header, der Inline-Skripte verbietet
   (`script-src 'self'`). Was passiert jetzt mit der Begrüßungsseite – und wie behebt ihr das?
9. `npm run check:xss` → alles ✅?
