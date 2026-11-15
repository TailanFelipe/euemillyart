// Gera portfolio.pdf (A4) a partir do index.html e tira capturas de conferência em _previa/.
// Uso: node gerar.mjs   (rode de novo sempre que mudar algo no index.html ou em assets/)
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const RAIZ = path.dirname(fileURLToPath(import.meta.url));
const INDEX = path.join(RAIZ, "index.html");
const PDF = path.join(RAIZ, "portfolio.pdf");
const PREVIA = path.join(RAIZ, "_previa");

const browser = await chromium.launch();

// 1. Capturas de página inteira no desktop e no celular, com tudo já revelado
fs.mkdirSync(PREVIA, { recursive: true });
for (const [nome, viewport] of [["desktop", { width: 1440, height: 900 }], ["celular", { width: 390, height: 844 }]]) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
  await page.goto(pathToFileURL(INDEX).href, { waitUntil: "networkidle" });
  await page.evaluate(async () => {
    document.querySelectorAll(".reveal").forEach((el) => el.classList.add("in"));
    document.querySelectorAll("img[loading=lazy]").forEach((img) => (img.loading = "eager"));
    await document.fonts.ready;
    await Promise.all([...document.images].map((i) => i.complete ? 0 : new Promise((r) => (i.onload = i.onerror = r))));
  });
  await page.waitForTimeout(900);
  await page.screenshot({ path: path.join(PREVIA, nome + ".png"), fullPage: true });
  await page.close();
}

// 2. PDF A4
const page = await browser.newPage();
await page.goto(pathToFileURL(INDEX).href, { waitUntil: "networkidle" });
await page.evaluate(async () => {
  document.querySelectorAll("img[loading=lazy]").forEach((img) => (img.loading = "eager"));
  await Promise.all([...document.images].map((i) => i.complete ? 0 : new Promise((r) => (i.onload = i.onerror = r))));
});
await page.emulateMedia({ media: "print" });
await page.evaluate(() => document.fonts.ready);
await page.pdf({ path: PDF, format: "A4", printBackground: true, preferCSSPageSize: true });
await browser.close();
console.log("portfolio.pdf e _previa/ gerados");
