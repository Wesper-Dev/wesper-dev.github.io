// Tour RP, R1 (tmp/refonte-arbre/contrat-recette-publique-r.md ; défaut D1 de la recette du site public, 7/12/2026) :
// dans le <h1> d'un récit, le nom « droit-de-retard » ne se coupe jamais au trait d'union ; même garantie pour tout autre
// <h1> de page intérieure qui contient un nom à traits d'union (aujourd'hui aussi « Croix-Rouge », /fr/projects/croix-rouge/).
// Partie statique, sur l'export : balisage anti-coupure par le mécanisme EXISTANT (NoBreak, <span class="tree-nowrap">,
// ou l'attribut de la FAQ, <span data-faq-nowrap="">), autour du nom entier, et rien d'autre ; texte du titre inchangé
// d'un caractère (référence 8e34d4a : fixtures/h1-rp.json) ; règle CSS qui rend l'enveloppe insécable dans un <h1>.
// Les lignes réellement rendues (Chromium et WebKit, 360, 390 et 1440 px, FR et EN), le nom accessible et l'absence de
// débordement à 360 px sont mesurés par tmp/refonte-arbre/verif-8/verif.mjs (R1).
// Noms protégés : les mots à traits d'union des noms du contenu (projets, hackathons, entrées de l'arbre ; helpers-rp.ts,
// contentNames). « first-aiders » (/projects/croix-rouge/) n'est pas un nom : il reste sécable.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ALL_PAGES, readRoute } from './helpers-4.ts';
import { cssRules, h1Errors, h1sOf, nameHits, nowrapApplies, NAMES_RP, readH1Fixture, unwrapNowrap } from './helpers-rp.ts';
import type { H1 } from './helpers-rp.ts';
import { assertDistExists, distDir } from './helpers.ts';
import { exportCss } from './helpers-home.ts';

const page = (route: string): string => {
  const html = readRoute(distDir, route);
  if (!html) throw new Error(`${route} : page absente de l'export (${distDir})`);
  return html;
};
// Pages dont le <h1> de référence contient un nom à traits d'union.
const namedPages = (): string[] => {
  const ref = readH1Fixture();
  return ALL_PAGES.filter((r) => nameHits((ref[r] as H1).text, NAMES_RP()).length > 0);
};

test('R1 (témoin) : les noms protégés comprennent droit-de-retard et Croix-Rouge ; à 8e34d4a, trois <h1> en contiennent un (droit-de-retard FR et EN, Croix-Rouge FR)', () => {
  const names = NAMES_RP();
  assert.ok(names.includes('droit-de-retard') && names.includes('Croix-Rouge'), `noms lus dans le contenu : ${JSON.stringify(names)}`);
  assert.ok(!names.includes('first-aiders'), '« first-aiders » pris pour un nom');
  assert.deepEqual(namedPages(), ['/projects/droit-de-retard/', '/fr/projects/droit-de-retard/', '/fr/projects/croix-rouge/']);
});

test('R1 : dans le <h1> des 21 pages exportées, chaque nom à traits d\'union est enveloppé entier dans <span class="tree-nowrap"> ou <span data-faq-nowrap="">, et le <h1>, enveloppes retirées, est celui de 8e34d4a à l\'octet (texte inchangé d\'un caractère)', () => {
  assertDistExists();
  const ref = readH1Fixture();
  const names = NAMES_RP();
  const errors = ALL_PAGES.flatMap((r) => h1Errors(r, h1sOf(page(r)), ref[r] as H1, names));
  assert.deepEqual(errors, [], `contrat recette publique, R1 (D1)\n${errors.join('\n')}`);
});

test('R1 (garde-fou) : le texte décodé du <h1> des 21 pages est celui de 8e34d4a, caractère pour caractère (trait d\'union U+002D, ni U+2011, ni césure, ni caractère invisible ajouté) et sans aria-label, aria-hidden, role ni title', () => {
  assertDistExists();
  const ref = readH1Fixture();
  const errors: string[] = [];
  for (const r of ALL_PAGES) {
    const got = h1sOf(page(r));
    if (got.length !== 1) {
      errors.push(`${r} : ${got.length} <h1>`);
      continue;
    }
    const h = got[0] as H1;
    if (h.text !== (ref[r] as H1).text) errors.push(`${r} : ${JSON.stringify(h.text)} ≠ ${JSON.stringify((ref[r] as H1).text)}`);
    if (/[­‐‑​‌‍⁠﻿]/.test(h.text)) errors.push(`${r} : caractère de césure ou invisible dans le <h1>`);
    if (/\s(?:aria-label|aria-labelledby|aria-hidden|role|title|hidden)\b/i.test(h.attrs + h.inner)) errors.push(`${r} : attribut qui change le nom accessible du <h1>`);
  }
  assert.deepEqual(errors, [], errors.join('\n'));
});

test('R1 : chaque enveloppe anti-coupure d\'un <h1> est rendue insécable par une règle du CSS exporté (white-space: nowrap) qui vaut dans un <h1> (pas seulement dans [data-faq-question])', () => {
  assertDistExists();
  const css = exportCss().raw;
  const errors: string[] = [];
  let seen = 0;
  for (const r of namedPages()) {
    const h = h1sOf(page(r))[0];
    if (!h) continue;
    for (const w of unwrapNowrap(h.inner).wrapped) {
      seen++;
      if (!nowrapApplies(css, w.open)) errors.push(`${r} : ${w.open}${w.text}</span> sans règle white-space: nowrap applicable dans un <h1> (R1)`);
    }
  }
  if (!seen) errors.push(`aucune enveloppe anti-coupure dans les <h1> de ${namedPages().join(', ')} (R1, D1)`);
  assert.deepEqual(errors, [], `contrat recette publique, R1\n${errors.join('\n')}`);
});

test('R1 (témoins) : enveloppe NoBreak ou FAQ autour du nom entier admise ; nom coupé en deux enveloppes, enveloppe partielle, titre entier insécable, classe ou style ajouté, U+2011, aria-label, mot changé, <h1> sans enveloppe : refusés', () => {
  const ref: H1 = { attrs: '', inner: 'droit-de-retard: keeping decisions explicit', text: 'droit-de-retard: keeping decisions explicit' };
  const names = ['droit-de-retard', 'Croix-Rouge'];
  const one = (inner: string, attrs = ''): string[] => h1Errors('/x/', h1sOf(`<h1${attrs}>${inner}</h1>`), ref, names);
  assert.deepEqual(one('<span class="tree-nowrap">droit-de-retard</span>: keeping decisions explicit'), [], 'NoBreak refusé');
  assert.deepEqual(one('<span data-faq-nowrap="">droit-de-retard:</span> keeping decisions explicit'), [], 'enveloppe FAQ (ponctuation comprise) refusée');
  const refused: [string, string, string?][] = [
    ['sans enveloppe', 'droit-de-retard: keeping decisions explicit'],
    ['enveloppe partielle', '<span class="tree-nowrap">droit-de</span>-retard: keeping decisions explicit'],
    ['deux enveloppes', '<span class="tree-nowrap">droit-de-</span><span class="tree-nowrap">retard</span>: keeping decisions explicit'],
    ['titre entier insécable', '<span class="tree-nowrap">droit-de-retard: keeping decisions explicit</span>'],
    ['classe ajoutée', '<span class="tree-nowrap x">droit-de-retard</span>: keeping decisions explicit'],
    ['style en ligne', '<span style="white-space:nowrap">droit-de-retard</span>: keeping decisions explicit'],
    ['troisième mécanisme', '<span class="title-nowrap">droit-de-retard</span>: keeping decisions explicit'],
    ['U+2011', 'droit‑de‑retard: keeping decisions explicit'],
    ['aria-label', '<span class="tree-nowrap">droit-de-retard</span>: keeping decisions explicit', ' aria-label="droit-de-retard: keeping decisions explicit"'],
    ['mot changé', '<span class="tree-nowrap">droit-de-retard</span>: keeping choices explicit'],
    ['<nobr>', '<nobr>droit-de-retard</nobr>: keeping decisions explicit'],
  ];
  for (const [label, inner, attrs] of refused) assert.ok(one(inner, attrs).length > 0, `« ${label} » admis`);
  const fr: H1 = { attrs: '', inner: 'Croix-Rouge : une plateforme', text: 'Croix-Rouge : une plateforme' };
  assert.deepEqual(h1Errors('/fr/x/', h1sOf('<h1><span class="tree-nowrap">Croix-Rouge</span> : une plateforme</h1>'), fr, names), [], 'Croix-Rouge enveloppé refusé');
  assert.ok(h1Errors('/fr/x/', h1sOf('<h1>Croix-Rouge : une plateforme</h1>'), fr, names).length > 0, 'Croix-Rouge sans enveloppe admis');
  // « first-aiders » n'est pas un nom ; « co-droit-de-retard » n'est pas le nom.
  const fa: H1 = { attrs: '', inner: 'French Red Cross: for first-aiders', text: 'French Red Cross: for first-aiders' };
  assert.deepEqual(h1Errors('/y/', h1sOf('<h1>French Red Cross: for first-aiders</h1>'), fa, names), []);
  assert.deepEqual(nameHits('co-droit-de-retard', names), []);
});

test('R1 (témoins CSS) : .tree-nowrap global et [data-faq-nowrap] hors FAQ admis ; [data-faq-nowrap] seulement dans [data-faq-question], règle sans nowrap, ou classe voisine : refusés', () => {
  const t = '<span class="tree-nowrap">', f = '<span data-faq-nowrap="">';
  assert.ok(nowrapApplies('a{color:red}.tree-nowrap{white-space:nowrap}', t));
  assert.ok(nowrapApplies('@media (min-width:1px){h1 [data-faq-nowrap],x{white-space:nowrap}}', f));
  assert.ok(nowrapApplies('.story h1 [data-faq-nowrap]{white-space:nowrap;color:inherit}', f));
  assert.ok(!nowrapApplies('[data-faq-question] [data-faq-nowrap]{white-space:nowrap;color:inherit}', f), 'règle de la seule FAQ admise');
  assert.ok(!nowrapApplies('.tree-nowrap{color:red}', t), 'règle sans nowrap admise');
  assert.ok(!nowrapApplies('.tree-nowrap-x{white-space:nowrap}', t), 'classe voisine admise');
  assert.ok(!nowrapApplies('[data-card-result] .tree-nowrap{white-space:nowrap}', t), 'règle limitée aux fiches admise');
  assert.ok(cssRules('@media x{a{b:c}}d{e:f}').length === 2);
});
