// Tour P, P4 (tmp/refonte-arbre/contrat-tour-p.md): traceability and nothing else.
// - deliverables/refonte-arbre/FAITS.md carries the facts and texts of the tour: tables 6.1 and 6.2 (read by the same
//   reader as B8, helpers-tree.ts, parseFaits), second 42 paragraph in §4, Pokémon texts and the Projects
//   intro with their source (Arnaud's statement; facts.py for Pokémon);
// - the foldTourP fold (helpers-tp.ts), which the non-regression tests V7, Q2, Q3, S and T0 must apply
//   (rapport-tests-tour-p.md §5), is narrow: it brings the exact contract form back to the starting state and leaves
//   every neighbouring change visible (pure mutants below);
// - V7, run on a copy of the export carried to tour P (SITE_TEST_DIST), passes (witness: red until the fold is
//   wired into V7) and rejects every neighbouring mutant, before and after the wiring.
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pageFile, readRoute } from './helpers-4.ts';
import type { Lang } from './helpers-4.ts';
import { childEnv, cleanupTempDirs, distDir, makeSandbox, siteDir, assertDistExists } from './helpers.ts';
import { normalizedDocument6, sha256 } from './helpers-6.ts';
import { faitsAvailable, faitsText, parseFaits } from './helpers-tree.ts';
import {
  LANGS_TP, TP_42_LIT, TP_42_P2, TP_42_ROUTE, TP_FRAGMENTS, TP_INTRO, TP_POKEMON, TP_PROJECTS_ROUTE, TP_ROUTES, applyTourP, foldTourP, n,
} from './helpers-tp.ts';

after(() => cleanupTempDirs());

const squash = (s: string): string => n(s.replace(/\*\*|`/g, ''));

test('P4 : FAITS.md 6.2 : École 42 → c, unix, tests, python, docker, tous « allumé » sans condition, dans l\'ordre des nœuds ; aucun lien 42 → k8s, obs, llm, rag, agents, front', () => {
  if (!faitsAvailable()) return; // published repository: site/ only, FAITS.md is not shipped (same convention as B8 and F12)
  const f = parseFaits(faitsText());
  const got = f.links.filter((l) => l.exp === 'ecole-42').map((l) => `${l.skill}:${l.condition}`);
  assert.deepEqual(got, TP_42_LIT.map((s) => `${s}:always`), `FAITS 6.2, lignes 42 → … : ${JSON.stringify(got)}`);
});

test('P4 : FAITS.md 6.1 : fragments 42 de tests, python et docker = textes du contrat, en dernier dans leur cellule (FR et EN)', () => {
  if (!faitsAvailable()) return; // published repository: site/ only, FAITS.md is not shipped (same convention as B8 and F12)
  const f = parseFaits(faitsText());
  const errors: string[] = [];
  for (const [id, frag] of Object.entries(TP_FRAGMENTS)) {
    const node = f.nodes.find((x) => x.id === id);
    const last = node?.fragments.at(-1);
    if (!last || last.from !== 'ecole-42' || n(last.fr) !== n(frag.fr) || n(last.en) !== n(frag.en)) errors.push(`${id} : dernier fragment ${JSON.stringify(last)} ≠ ${JSON.stringify(frag)}`);
  }
  assert.deepEqual(errors, [], errors.join('\n'));
});

test('P4 : FAITS.md porte le second paragraphe 42 (§4), les textes Pokémon × Gemma et l\'introduction de la page Projets, mot pour mot, avec leur source', () => {
  if (!faitsAvailable()) return; // published repository: site/ only, FAITS.md is not shipped (same convention as B8 and F12)
  const raw = faitsText();
  const all = squash(raw);
  const s4 = squash(raw.slice(raw.indexOf('## 4. École 42'), raw.indexOf('\n## 5. ')));
  const errors: string[] = [];
  for (const l of LANGS_TP) {
    if (!s4.includes(n(TP_42_P2[l]))) errors.push(`§4 : second paragraphe ${l} absent (« ${TP_42_P2[l]} »)`);
    for (const [k, v] of [['nom', TP_POKEMON.name], ['résumé', TP_POKEMON.summary[l]], ['contribution', TP_POKEMON.role[l]], ['état', TP_POKEMON.status[l]], ['introduction Projets', TP_INTRO[l].slice(TP_INTRO[l].indexOf(l === 'fr' ? 'Pour chacun' : 'Each project'))]] as [string, string][]) if (!all.includes(n(v))) errors.push(`Pokémon / Projets, ${k} ${l} absent de FAITS (« ${v} »)`);
  }
  const at = all.indexOf(n(TP_POKEMON.summary.fr));
  const around = at < 0 ? '' : all.slice(Math.max(0, at - 1500), at + 1500);
  if (at >= 0 && !/facts(?:\.py)?\s*:?\s*4[67]|facts\.py/.test(around)) errors.push('Pokémon : source facts.py (lignes 47 et 51) non citée près des textes');
  if (!/d[ée]claration[^.]{0,80}arnaud|arnaud[^.]{0,80}d[ée]clar/i.test(all.slice(all.indexOf(n(TP_42_P2.fr)) - 1500, all.indexOf(n(TP_42_P2.fr)) + 1500))) errors.push('§4 : source « déclaration d\'Arnaud » non citée près du second paragraphe');
  assert.deepEqual(errors, [], `contrat tour P, P4\n${errors.join('\n')}`);
});

test('P4 (garde-fou) : FAITS.md garde ses interdits 42 (titre, niveau, RNCP, Alumni) et ne publie ni Kubernetes ni cloud pour 42', () => {
  if (!faitsAvailable()) return; // published repository: site/ only, FAITS.md is not shipped (same convention as B8 and F12)
  const raw = faitsText();
  const s4 = raw.slice(raw.indexOf('## 4. École 42'), raw.indexOf('\n## 5. '));
  assert.match(s4, /Interdits sur le site \| titre, niveau, « RNCP », « Alumni », « Master »/, 'FAITS §4 : ligne des interdits changée');
  const f = parseFaits(faitsText());
  const frag42 = f.nodes.flatMap((x) => x.fragments.filter((g) => g.from === 'ecole-42').map((g) => `${g.fr} ${g.en}`)).join(' ');
  assert.doesNotMatch(frag42, /kubernetes|\bcloud\b|javascript|\brust\b/i, 'fragment 42 : Kubernetes, cloud, JavaScript ou Rust');
});

// ---- Narrowness of the fold ----

const digest = (route: string, html: string): string => sha256(normalizedDocument6(foldTourP(route, html)));
const pState = (route: string): string => {
  const html = readRoute(distDir, route);
  if (!html) throw new Error(`${route} : page absente de l'export`);
  return applyTourP(route, html);
};
const card42 = (h: string, f: (ul: string) => string): string => h.replace(/(<article data-card="ecole-42"[^>]*>[\s\S]*?)(<ul data-card-skills="">[\s\S]*?<\/ul>)/, (_m, a: string, ul: string) => a + f(ul));
const fallback42 = (h: string, f: (ul: string) => string): string => h.replace(/(<a class="tree-fallback-name" href="(?:\/fr)?\/experiences\/ecole-42\/">[\s\S]*?)(<ul class="tree-fallback-skills">[\s\S]*?<\/ul>)/, (_m, a: string, ul: string) => a + f(ul));
const pokemonArt = (h: string, f: (a: string) => string): string => h.replace(/<article class="catalog-entry">(?:(?!<\/article>)[\s\S])*?Pokémon × Gemma[\s\S]*?<\/article>/, (a) => f(a));
const intro = (h: string, f: (p: string) => string): string => h.replace(/<p class="intro">[\s\S]*?<\/p>/, (p) => f(p));
const p2 = (l: Lang): RegExp => new RegExp(`<p>${TP_42_P2[l].replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/’/g, "(?:’|&#x27;|')")}</p>`);

interface Mutant { id: string; route: string; label: string; f: (h: string) => string }
const MUTANTS: Mutant[] = [
  { id: 'A1', route: '/', label: 'fiche 42 : Kubernetes en plus après Docker', f: (h) => card42(h, (ul) => ul.replace('<li>Docker</li></ul>', '<li>Docker</li><li>Kubernetes (contribution)</li></ul>')) },
  { id: 'A2', route: '/fr/', label: 'fiche 42 : Python avant Tests automatisés (ordre des liens au lieu de l\'ordre des nœuds)', f: (h) => card42(h, (ul) => ul.replace('<li>Tests automatisés</li><li>Python</li>', '<li>Python</li><li>Tests automatisés</li>')) },
  { id: 'A3', route: '/', label: 'fiche 42 changée, liste de repli restée à l\'ancien état', f: (h) => fallback42(h, (ul) => ul.replace('<li>Automated tests</li><li>Python</li><li>Docker</li>', '')) },
  { id: 'A4', route: '/fr/', label: 'Python ajouté aussi à la fiche BPCE', f: (h) => h.replace(/(<article data-card="bpce"[^>]*>[\s\S]*?<ul data-card-skills="">[\s\S]*?)<\/ul>/, '$1<li>Python</li></ul>') },
  { id: 'A5', route: '/', label: 'fiche 42 : classe ajoutée sur un <li>', f: (h) => card42(h, (ul) => ul.replace('<li>Python</li>', '<li class="x">Python</li>')) },
  { id: 'B1', route: '/projects/', label: 'Pokémon : lien de dépôt dans la rangée de liens', f: (h) => pokemonArt(h, (a) => a.replace(/<div class="link-row"><\/div>|<\/div><\/article>$/, (m) => (m.startsWith('<div') ? '<div class="link-row"><a class="text-link" href="https://github.com/Wesper-Dev/pokemon">Explore the repository</a></div>' : '<div class="link-row"><a class="text-link" href="https://github.com/Wesper-Dev/pokemon">Explore the repository</a></div></div></article>'))) },
  { id: 'B2', route: '/fr/projects/', label: 'Pokémon : étiquettes ajoutées (« Gemma · Agents · 2026 »)', f: (h) => pokemonArt(h, (a) => a.replace('<p class="eyebrow">2026</p>', '<p class="eyebrow">Gemma · Agents · 2026</p>')) },
  { id: 'B3', route: '/projects/', label: 'Pokémon : résumé changé (« 88/89 »)', f: (h) => pokemonArt(h, (a) => a.replace('all 89 recorded', 'all 88 recorded')) },
  { id: 'B4', route: '/fr/projects/', label: 'Pokémon : image (logo) dans l\'entrée', f: (h) => pokemonArt(h, (a) => a.replace('<h2>', '<h2><img src="/images/pokemon.png" alt=""/>')) },
  { id: 'B5', route: '/projects/', label: 'Pokémon : attribut en plus sur l\'entrée', f: (h) => pokemonArt(h, (a) => a.replace('<article class="catalog-entry">', '<article class="catalog-entry" data-private="">')) },
  { id: 'B6', route: '/fr/projects/', label: 'Pokémon placé après Diary / Kura (3e)', f: (h) => { let art = ''; const x = pokemonArt(h, (a) => { art = a; return ''; }); const m = /<article class="catalog-entry">(?:(?!<\/article>)[\s\S])*?<\/article>/g; let k = 0; return x.replace(m, (a) => (++k === 2 ? a + art : a)); } },
  { id: 'B7', route: '/projects/', label: 'Pokémon en double', f: (h) => pokemonArt(h, (a) => a + a) },
  { id: 'B8', route: '/fr/projects/', label: 'introduction nouvelle dans la page, ancienne gardée dans les méta-descriptions', f: (h) => h.replace(/(<meta name="description" content=")([^"]*)"/, (_m, a: string, d: string) => `${a}${d.replace(/et, quand le code est public, un lien vers le dépôt\./, 'et un lien vers le code.')}"`) },
  { id: 'B9', route: '/projects/', label: 'introduction : un mot en plus', f: (h) => intro(h, (p) => p.replace('a link to the repository', 'a direct link to the repository')) },
  { id: 'B10', route: '/fr/projects/', label: 'renumérotation oubliée (« 03 / » reste « 02 / » après Pokémon… ou l\'inverse)', f: (h) => h.replace(/<span class="index">03<!-- --> \/<\/span>/, '<span class="index">02<!-- --> /</span>') },
  { id: 'C1', route: '/experiences/ecole-42/', label: 'second paragraphe 42 changé (Rust → Go)', f: (h) => h.replace('a little Rust.', 'a little Go.') },
  { id: 'C2', route: '/fr/experiences/ecole-42/', label: 'second paragraphe placé avant le premier', f: (h) => { const m = p2('fr').exec(h); if (!m) return h; const without = h.replace(m[0], ''); return without.replace('<div class="prose"><p>', `<div class="prose">${m[0]}<p>`); } },
  { id: 'C3', route: '/experiences/ecole-42/', label: 'second paragraphe avec une classe', f: (h) => h.replace(p2('en'), (m) => m.replace('<p>', '<p class="lead">')) },
  { id: 'C4', route: '/fr/experiences/ecole-42/', label: 'Kubernetes ajouté au second paragraphe', f: (h) => h.replace('et un peu de Rust.', 'et un peu de Rust et de Kubernetes.') },
];

test('P4 (repli, témoin) : sur les six pages du tour, le repli ramène la forme conforme simulée à l\'export de départ et reste sans effet ailleurs', () => {
  assertDistExists();
  const errors: string[] = [];
  for (const r of TP_ROUTES) {
    const p = pState(r);
    if (foldTourP(r, p) === p) errors.push(`${r} : repli sans effet sur la forme conforme (témoin cassé)`);
    if (applyTourP(r, foldTourP(r, p)) !== p && sha256(normalizedDocument6(applyTourP(r, foldTourP(r, p)))) !== sha256(normalizedDocument6(p))) errors.push(`${r} : aller-retour repli → forme conforme différent`);
  }
  for (const r of ['/experiences/bpce/', '/fr/hackathons/', '/skills/', '/projects/diary/']) {
    const html = readRoute(distDir, r) as string;
    if (foldTourP(r, html) !== html) errors.push(`${r} : repli actif hors des routes du tour`);
  }
  assert.deepEqual(errors, [], errors.join('\n'));
});

test(`P4 (repli) : chaque changement voisin du contrat reste visible après le repli (${MUTANTS.length} mutants : fiche 42, place et forme de l'entrée Pokémon, introduction, second paragraphe 42)`, () => {
  assertDistExists();
  const missed: string[] = [];
  for (const m of MUTANTS) {
    const p = pState(m.route);
    const mutated = m.f(p);
    if (mutated === p) missed.push(`${m.id} : mutation sans effet (témoin cassé)`);
    else if (digest(m.route, mutated) === digest(m.route, p)) missed.push(`${m.id} (${m.label}) : absorbé par le repli`);
  }
  assert.deepEqual(missed, [], missed.join('\n'));
});

// ---- V7 on a copy of the export ----

const V7 = join(siteDir, 'tests', 'v7-rien-d-autre.test.ts');
function runV7(dist: string): { status: number | null; out: string } {
  const env = childEnv({ SITE_TEST_DIST: dist });
  delete env.NODE_TEST_CONTEXT;
  const r = spawnSync(process.execPath, ['--experimental-strip-types', '--test', '--test-reporter=spec', V7], { cwd: siteDir, env, encoding: 'utf8', timeout: 60000 });
  return { status: r.status, out: (r.stdout ?? '') + (r.stderr ?? '') };
}
// Writes a page (index.html and flat page, which V7 wants identical).
function writePage(dist: string, route: string, html: string): void {
  writeFileSync(pageFile(dist, route), html);
  const flat = join(dist, route.replace(/^\/|\/$/g, '') + '.html');
  if (route !== '/' && existsSync(flat)) writeFileSync(flat, html);
}
function pStateBox(): string {
  const box = makeSandbox();
  for (const r of TP_ROUTES) writePage(box.artifact, r, applyTourP(r, readFileSync(pageFile(box.artifact, r), 'utf8')));
  return box.artifact;
}
const V7_MUTANTS = ['A1', 'A3', 'B1', 'B2', 'B6', 'B8', 'C1', 'C3'];

test('P4 : V7 passe sur une copie de l\'export portée au tour P (rouge tant que le repli foldTourP n\'est pas appliqué par V7, rapport §5)', () => {
  const dist = pStateBox();
  const r = runV7(dist);
  assert.equal(r.status, 0, `V7 rouge sur l'export au tour P : brancher foldTourP (helpers-tp.ts) dans docDigest et homeDigest6 de v7-rien-d-autre.test.ts\n${r.out.split('\n').filter((l) => /✖|différent|en plus|manquant/.test(l)).slice(0, 12).join('\n')}`);
});

test(`P4 (garde-fou) : V7 refuse, sur la copie au tour P, chacun des ${V7_MUTANTS.length} mutants voisins (fiche 42, entrée Pokémon, place, introduction, second paragraphe)`, () => {
  const missed: string[] = [];
  for (const id of V7_MUTANTS) {
    const m = MUTANTS.find((x) => x.id === id)!;
    const dist = pStateBox();
    const html = readFileSync(pageFile(dist, m.route), 'utf8');
    const out = m.f(html);
    if (out === html) { missed.push(`${id} : mutation sans effet sur la copie`); continue; }
    writePage(dist, m.route, out);
    const r = runV7(dist);
    if (r.status === 0) missed.push(`${id} (${m.label}) : admis par V7 (repli trop large)`);
    else if (!/✖ V7/.test(r.out)) missed.push(`${id} : V7 sort en ${r.status} sans test V7 en échec (erreur du banc ?)\n${r.out.slice(0, 300)}`);
  }
  assert.deepEqual(missed, [], `contrat tour P, P4 : exceptions étroites\n${missed.join('\n')}`);
});

test('P4 (garde-fou) : le second paragraphe 42 posé sur la page BPCE n\'est pas replié (repli limité à ses routes)', () => {
  const r = '/experiences/bpce/';
  const html = readRoute(distDir, r) as string;
  const m = html.replace(/(<div class="prose">[\s\S]*?)(<\/div>)/, `$1<p>${TP_42_P2.en}</p>$2`);
  assert.notEqual(m, html, 'mutation sans effet');
  assert.notEqual(digest(r, m), digest(r, html));
  assert.ok(Object.values(TP_PROJECTS_ROUTE).every((x) => TP_ROUTES.includes(x)) && Object.values(TP_42_ROUTE).every((x) => TP_ROUTES.includes(x)));
});
