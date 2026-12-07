// Fige le <h1> des 21 pages exportées au départ du tour RP (8e34d4a, avant R1) : attributs bruts, contenu brut et texte
// décodé. Lu par tests/rp1-titre-insecable.test.ts (une fois les enveloppes anti-coupure admises retirées, le <h1> doit
// être identique) et par tmp/refonte-arbre/verif-8/verif.mjs (texte et nom accessible du titre).
// Usage, depuis site/, sur l'export de départ : node --experimental-strip-types tests/fixtures/figer-h1-rp.ts [--dist <export>]
import { writeFileSync } from 'node:fs';
import { ALL_PAGES, readRoute } from '../helpers-4.ts';
import { H1_FIXTURE, h1sOf } from '../helpers-rp.ts';
import { distDir } from '../helpers.ts';

const i = process.argv.indexOf('--dist');
const dist = i > 0 ? (process.argv[i + 1] as string) : distDir;
const pages: Record<string, unknown> = {};
for (const route of ALL_PAGES) {
  const html = readRoute(dist, route);
  if (!html) throw new Error(`${route} : page absente de ${dist}`);
  const h = h1sOf(html);
  if (h.length !== 1) throw new Error(`${route} : ${h.length} <h1>`);
  pages[route] = h[0];
}
writeFileSync(H1_FIXTURE, JSON.stringify({ commit: '8e34d4a', commande: 'node --experimental-strip-types tests/fixtures/figer-h1-rp.ts', pages }, null, 1) + '\n');
console.log(`écrit : ${H1_FIXTURE} (${Object.keys(pages).length} pages)`);
