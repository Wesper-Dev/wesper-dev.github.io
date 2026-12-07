// Tour RP, R4 (tmp/refonte-arbre/contrat-recette-publique-r.md) : rien d'autre ne bouge. Les listes fermées de V7
// (tests/v7-rien-d-autre.test.ts) recevront des exceptions NOMMÉES et ÉTROITES pour R1–R3 et R5 : deux fichiers d'icônes, la
// balise apple-touch-icon, le balisage anti-coupure du <h1>, l'aria-label du lien de langue (rapport-tests-recette-r.md §5 : le codeur les écrit). Ce
// fichier prouve leur étroitesse par mutants : V7, lancé sur une copie de l'export (SITE_TEST_DIST), doit REFUSER chaque
// changement voisin hors contrat, aujourd'hui (aucune exception) comme après R1–R3 (exceptions écrites). Témoin : la
// copie non mutée passe V7. Budgets : les fichiers qui portent les budgets JS, CSS et HTML et leurs références ne
// changent pas (ni plafond élargi, ni référence refigée).
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pageFile, sha256 } from './helpers-4.ts';
import { childEnv, cleanupTempDirs, makeSandbox, siteDir } from './helpers.ts';

after(() => cleanupTempDirs());

const V7 = join(siteDir, 'tests', 'v7-rien-d-autre.test.ts');
// V7 lancé sur un export donné : code de sortie et sortie (sans la pile).
function runV7(dist: string): { status: number | null; out: string } {
  // NODE_TEST_CONTEXT retiré : sinon le processus enfant se croit sous-test du lanceur et sort toujours en 0.
  const env = childEnv({ SITE_TEST_DIST: dist });
  delete env.NODE_TEST_CONTEXT;
  const r = spawnSync(process.execPath, ['--experimental-strip-types', '--test', '--test-reporter=spec', V7], { cwd: siteDir, env, encoding: 'utf8', timeout: 60000 });
  return { status: r.status, out: (r.stdout ?? '') + (r.stderr ?? '') };
}
// Remplace dans une page (index.html et page à plat, que V7 veut identiques) ; échoue si rien n'a changé.
function mutatePage(dist: string, route: string, f: (html: string) => string): void {
  const files = [pageFile(dist, route)];
  const flat = join(dist, route.replace(/^\/|\/$/g, '') + '.html');
  if (route !== '/' && route !== '/404.html' && existsSync(flat)) files.push(flat);
  for (const file of files) {
    const html = readFileSync(file, 'utf8');
    const out = f(html);
    if (out === html) throw new Error(`mutation sans effet sur ${file} : témoin cassé`);
    writeFileSync(file, out);
  }
}
// Remplace dans le <h1> seulement.
const inH1 = (re: RegExp, by: string) => (html: string): string => html.replace(/(<h1\b[^>]*>)([\s\S]*?)(<\/h1>)/, (m, a: string, b: string, c: string) => a + b.replace(re, by) + c);
const DDR_EN = '/projects/droit-de-retard/';
const CR_FR = '/fr/projects/croix-rouge/';
const SKILLS_FR = '/fr/skills/';
// Lien apple-touch-icon d'un <head>, retiré s'il existe, pour en poser un autre.
const withTouchLink = (tag: string) => (html: string): string => html.replace(/<link\b[^>]*rel="apple-touch-icon[^"]*"[^>]*\/?>/g, '').replace('<link rel="icon" href="/favicon.svg"/>', `<link rel="icon" href="/favicon.svg"/>${tag}`);

interface Mutant { id: string; label: string; apply: (dist: string) => void }
const MUTANTS: Mutant[] = [
  { id: 'M1', label: 'enveloppe tree-nowrap autour d\'un mot sans trait d\'union du <h1> (« keeping »)', apply: (d) => mutatePage(d, DDR_EN, inH1(/\bkeeping\b/, '<span class="tree-nowrap">keeping</span>')) },
  { id: 'M2', label: 'enveloppe data-faq-nowrap autour d\'un mot sans trait d\'union du <h1> (« explicit »)', apply: (d) => mutatePage(d, DDR_EN, inH1(/\bexplicit\b/, '<span data-faq-nowrap="">explicit</span>')) },
  { id: 'M3', label: 'enveloppe du nom avec un attribut en plus (style)', apply: (d) => mutatePage(d, DDR_EN, inH1(/(?:<span[^>]*>)?droit-de-retard(:?)(?:<\/span>)?/, '<span class="tree-nowrap" style="color:red">droit-de-retard$1</span>')) },
  { id: 'M4', label: 'nom enveloppé et un mot du titre changé (« explicit » → « explicite »)', apply: (d) => mutatePage(d, DDR_EN, inH1(/\bexplicit\b/, 'explicite')) },
  { id: 'M5', label: 'enveloppe tree-nowrap autour d\'un nom à traits d\'union HORS du <h1> (texte de la page Croix-Rouge FR)', apply: (d) => mutatePage(d, CR_FR, (h) => h.replace(/(<main\b[\s\S]*?<p\b[^>]*>[^<]*?)\bCroix-Rouge\b/, '$1<span class="tree-nowrap">Croix-Rouge</span>')) },
  { id: 'M6', label: 'U+2011 à la place des traits d\'union du nom dans le <h1>', apply: (d) => mutatePage(d, DDR_EN, inH1(/droit-de-retard/, 'droit‑de‑retard')) },
  { id: 'M7', label: 'lien apple-touch-icon vers un autre fichier', apply: (d) => mutatePage(d, SKILLS_FR, withTouchLink('<link rel="apple-touch-icon" href="/apple-touch-icon-180.png"/>')) },
  { id: 'M8', label: 'lien apple-touch-icon doublé', apply: (d) => mutatePage(d, SKILLS_FR, withTouchLink('<link rel="apple-touch-icon" href="/apple-touch-icon.png"/><link rel="apple-touch-icon" href="/apple-touch-icon.png"/>')) },
  { id: 'M9', label: 'manifeste ajouté à côté des icônes', apply: (d) => mutatePage(d, SKILLS_FR, (h) => h.replace('<link rel="icon" href="/favicon.svg"/>', '<link rel="icon" href="/favicon.svg"/><link rel="manifest" href="/site.webmanifest"/>')) },
  { id: 'M10', label: 'lien d\'icône ICO ajouté', apply: (d) => mutatePage(d, SKILLS_FR, (h) => h.replace('<link rel="icon" href="/favicon.svg"/>', '<link rel="icon" href="/favicon.svg"/><link rel="icon" href="/favicon.ico"/>')) },
  { id: 'M11', label: 'troisième fichier d\'icône dans l\'export (apple-touch-icon-precomposed.png)', apply: (d) => copyFileSync(join(d, 'favicon.svg'), join(d, 'apple-touch-icon-precomposed.png')) },
  { id: 'M12', label: 'fichier d\'icône en plus dans l\'export (favicon-32x32.png)', apply: (d) => copyFileSync(join(d, 'favicon.svg'), join(d, 'favicon-32x32.png')) },
  { id: 'M13', label: 'enveloppe tree-nowrap autour du nom dans un <h2> (hors <h1>) de la page droit-de-retard', apply: (d) => mutatePage(d, DDR_EN, (h) => h.replace(/(<h2\b[^>]*>[^<]*?)\bdroit-de-retard\b/, '$1<span class="tree-nowrap">droit-de-retard</span>').replace(/(<main\b[\s\S]*?<p\b[^>]*>[^<]*?)\bdroit-de-retard\b(?![^<]*<\/span>)/, '$1<span class="tree-nowrap">droit-de-retard</span>')) },
  // R5 : seul l'aria-label exact du lien de langue est admis.
  { id: 'M14', label: 'aria-label du lien de langue en une troisième formulation (« EN - English »)', apply: (d) => mutatePage(d, SKILLS_FR, (h) => h.replace(/(<a\b[^>]*data-site-link="lang"[^>]*aria-label=")[^"]*"/, '$1EN - English"')) },
  { id: 'M15', label: 'aria-label « EN, read in English » posé sur un autre lien que celui de langue', apply: (d) => mutatePage(d, SKILLS_FR, (h) => h.replace(/<a data-site-link="(?!lang)([^"]*)"/, '<a aria-label="EN, read in English" data-site-link="$1"')) },
  { id: 'M16', label: 'lien de langue : texte visible changé avec le libellé R5 (« English »)', apply: (d) => mutatePage(d, SKILLS_FR, (h) => h.replace(/(<a\b[^>]*data-site-link="lang"[^>]*)aria-label="[^"]*"([^>]*)>EN<\/a>/, '$1aria-label="EN, read in English"$2>English</a>')) },
];

test('R4 (garde-fou) : V7 passe sur une copie non mutée de l\'export (témoin du banc)', () => {
  const box = makeSandbox();
  const r = runV7(box.artifact);
  assert.equal(r.status, 0, `V7 rouge sur la copie non mutée : la suite de départ doit être verte avant les mutants\n${r.out.split('\n').filter((l) => /✖|Error|attendu|différent|en plus|manquant/.test(l)).slice(0, 15).join('\n')}`);
});

test('R4 (garde-fou) : V7 refuse chaque changement voisin de R1, R2 et R5 hors contrat (16 mutants : enveloppe hors nom ou hors <h1>, attribut en plus, mot changé, U+2011, lien d\'icône autre, doublé ou manifeste, fichier d\'icône en plus ; R5 : libellé autre, déplacé ou texte visible changé)', () => {
  const missed: string[] = [];
  for (const m of MUTANTS) {
    const box = makeSandbox();
    m.apply(box.artifact);
    const r = runV7(box.artifact);
    if (r.status === 0) missed.push(`${m.id} (${m.label}) : admis par V7 (exception trop large, R4)`);
    else if (!/✖ V7/.test(r.out)) missed.push(`${m.id} : V7 sort en ${r.status} sans test V7 en échec (erreur du banc ?)\n${r.out.slice(0, 400)}`);
  }
  assert.deepEqual(missed, [], `contrat recette publique, R4 : exceptions V7 étroites\n${missed.join('\n')}`);
});

// Fichiers qui portent les budgets (plafonds et références figées) : leur contenu à 8e34d4a.
const BUDGET_FILES: Record<string, string> = {
  'tests/q5-q7-budgets.test.ts': '',
  'tests/e14-budgets.test.ts': '',
  'tests/v6-coherence.test.ts': '',
  'tests/fixtures/baseline-a040fb0.json': '',
  'tests/fixtures/baseline-274537a.json': '',
};
const BUDGETS_8E34D4A: Record<string, string> = JSON.parse(readFileSync(join(siteDir, 'tests', 'fixtures', 'budgets-rp.json'), 'utf8')).sha256 as Record<string, string>;

test('R4 (garde-fou) : budgets JS, CSS et HTML tenus sans les élargir : les tests de budget et leurs références (q5-q7, e14, v6, baselines a040fb0 et 274537a) sont ceux de 8e34d4a, à l\'octet', () => {
  const changed = Object.keys(BUDGET_FILES).filter((f) => sha256(readFileSync(join(siteDir, f))) !== BUDGETS_8E34D4A[f]).map((f) => `${f} modifié depuis 8e34d4a (R4 : budgets tenus sans les élargir)`);
  assert.deepEqual(Object.keys(BUDGETS_8E34D4A).sort(), Object.keys(BUDGET_FILES).sort(), 'fixtures/budgets-rp.json incomplet : témoin cassé');
  assert.deepEqual(changed, [], changed.join('\n'));
});
