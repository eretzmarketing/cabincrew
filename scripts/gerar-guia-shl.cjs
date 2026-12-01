// Gera materiais/guia-testes-shl.pdf a partir de materiais/fonte/guia-testes-shl.html
// e a capa usada na página /materiais (public/img/materiais/guia-testes-shl.jpg).
// Uso: node scripts/gerar-guia-shl.cjs   (precisa do Playwright com Chromium)
const { chromium } = require("playwright");
const path = require("node:path");
const { mkdirSync } = require("node:fs");

const raiz = path.resolve(__dirname, "..");
(async () => {
const html = path.join(raiz, "materiais/fonte/guia-testes-shl.html");
const b = await chromium.launch();
const p = await b.newPage();
await p.goto(`file://${html}`);
await p.evaluate(() => document.fonts.ready);
await p.pdf({ path: path.join(raiz, "materiais/guia-testes-shl.pdf"), format: "A4", printBackground: true, preferCSSPageSize: true });
mkdirSync(path.join(raiz, "public/img/materiais"), { recursive: true });
await p.setViewportSize({ width: 794, height: 1123 });
await p.locator("section.pg").first().screenshot({ path: path.join(raiz, "public/img/materiais/guia-testes-shl.jpg"), type: "jpeg", quality: 82 });
await b.close();
console.log("ok");
})();
