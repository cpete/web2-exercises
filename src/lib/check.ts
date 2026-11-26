/**
 * Mini-Testrunner für die Exploit-Skripte.
 *
 *  kind "angriff":  run() liefert true, wenn der Angriff GEKLAPPT hat (= verwundbar)
 *  kind "funktion": run() liefert true, wenn die normale Funktion noch geht
 *                   (damit niemand "absichert", indem er einfach alles abschaltet 😉)
 */
export type Check = {
  name: string;
  kind: "angriff" | "funktion";
  run: () => Promise<boolean>;
};

export async function runChecks(title: string, base: string, checks: Check[]): Promise<void> {
  console.log(`\n🔎 ${title}  →  ${base}\n`);

  try {
    await fetch(base, { redirect: "manual" });
  } catch {
    console.error(`❗ Server unter ${base} nicht erreichbar. Läuft er in einem zweiten Terminal?`);
    process.exitCode = 2;
    return;
  }

  let failed = 0;
  for (const check of checks) {
    try {
      const result = await check.run();
      const ok = check.kind === "angriff" ? !result : result;
      const label =
        check.kind === "angriff" ? (result ? "VERWUNDBAR" : "geschützt") : result ? "funktioniert" : "KAPUTT";
      if (!ok) failed++;
      console.log(`${ok ? "✅" : "❌"} ${label.padEnd(13)} ${check.name}`);
    } catch (err) {
      failed++;
      console.log(`⚠️  Fehler bei "${check.name}": ${(err as Error).message}`);
    }
  }

  console.log(failed === 0 ? "\n🎉 Alle Prüfungen bestanden.\n" : `\n${failed} Prüfung(en) nicht bestanden.\n`);
  process.exitCode = failed === 0 ? 0 : 1;
}
