// Tour P, P3 (tmp/refonte-arbre/contrat-tour-p.md): Pokémon × Gemma on the Projects page, FR and EN. One more entry
// in the list, right after droit-de-retard, with no detail page (the 20 routes stay 20), no link (private code),
// no image or logo; name, year 2026, status « Code privé » / « Private code », summary and contribution word for word.
// The Projects intro no longer promises a link to the code for every project. llms.txt: one line per
// language, the summary, no repository link. Never elsewhere: tree, homes, FAQ, public CVs, other pages.
// PyTorch, LangChain and LangGraph stay absent.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ALL_PAGES, filesUnder, pageContent, readRoute } from './helpers-4.ts';
import type { Lang } from './helpers-4.ts';
import { assertDistExists, distDir, readManifest, siteDir } from './helpers.ts';
import { parseLlms, readFaq, faqStrings } from './helpers-6.ts';
import { publicCorpus } from './helpers-z.ts';
import {
  LANGS_TP, POKEMON_RE, PRIVATE_STACK_RE, TP_INTRO, TP_INTRO_TAIL, TP_LLMS_SECTION, TP_POKEMON, TP_PROJECTS_ROUTE, articlesOf, isPokemonArticle, n, pokemonLlmsLang, pokemonTexts, textsOf,
} from './helpers-tp.ts';

const page = (route: string): string => {
  const html = readRoute(distDir, route);
  if (!html) throw new Error(`${route} : page absente de l'export (${distDir})`);
  return html;
};
const noScripts = (html: string): string => html.replace(/<script\b[\s\S]*?<\/script>/g, '');
const mainOf = (html: string): string => {
  const h = noScripts(html);
  return h.slice(h.indexOf('<main'), h.indexOf('</main>'));
};
const projects = (): Record<string, unknown>[] => JSON.parse(readFileSync(join(siteDir, 'content', 'projects.json'), 'utf8'));
const NAMES_BEFORE: Record<Lang, string[]> = {
  fr: ['droit-de-retard', 'Diary / Kura', 'Croix-Rouge', 'Minishell', 'Inception'],
  en: ['droit-de-retard', 'Diary / Kura', 'French Red Cross', 'Minishell', 'Inception'],
};
// Links of the Projects index <main> at 502637d (15 per language): none added or removed.
const LINKS_BEFORE = (l: Lang): string[] => {
  const p = l === 'fr' ? '/fr' : '';
  return [`${p}/projects/droit-de-retard/`, `${p}/projects/droit-de-retard/`, 'https://github.com/Wesper-Dev/droit-de-retard', `${p}/projects/diary/`, `${p}/projects/diary/`, 'https://github.com/Wesper-Dev/Diary', `${p}/projects/croix-rouge/`, `${p}/projects/croix-rouge/`, 'https://github.com/Wesper-Dev/CroixRouge-Hackathon', 'https://github.com/copeugne/CroixRouge-Hackathon', 'https://github.com/Wesper-Dev/Minishell', 'https://github.com/Wesper-Dev/Inception', 'https://github.com/Wesper-Dev', 'https://www.linkedin.com/in/arnaud-durand42/'];
};

test('P3 : content/projects.json : Pokémon × Gemma en deuxième entrée, juste après droit-de-retard ; 2026 ; ni dépôt, ni récit, ni amont ; textes du contrat (FR et EN)', () => {
  const ps = projects();
  const errors: string[] = [];
  const i = ps.findIndex((p) => n(String(p.name ?? '')) === n(TP_POKEMON.name));
  if (i < 0) errors.push(`aucune entrée nommée « ${TP_POKEMON.name} »`);
  else {
    const p = ps[i] as Record<string, unknown> & Record<Lang, Record<string, unknown>>;
    if (i !== 1 || ps[0]?.id !== 'droit-de-retard') errors.push(`entrée n° ${i + 1} (juste après droit-de-retard attendu, n° 2)`);
    if (String(p.year) !== TP_POKEMON.year) errors.push(`année ${JSON.stringify(p.year)}`);
    for (const k of ['repo', 'story', 'upstream']) if (p[k]) errors.push(`${k} = ${JSON.stringify(p[k])} (code privé, sans page de détail)`);
    for (const l of LANGS_TP) {
      const c = p[l] ?? {};
      if (c.name !== undefined && n(String(c.name)) !== n(TP_POKEMON.name)) errors.push(`${l}.name = ${JSON.stringify(c.name)}`);
      for (const [k, want] of [['summary', TP_POKEMON.summary[l]], ['role', TP_POKEMON.role[l]], ['status', TP_POKEMON.status[l]]] as [string, string][]) if (n(String(c[k] ?? '')) !== n(want)) errors.push(`${l}.${k} = « ${c[k]} » ≠ « ${want} »`);
      // The contract gives no tags: none (empty array or missing field), so no word outside the contract is published.
      if (Array.isArray(c.tags) ? c.tags.length > 0 : c.tags !== undefined) errors.push(`${l}.tags = ${JSON.stringify(c.tags)} (aucune étiquette dans le contrat)`);
    }
  }
  const others = ps.filter((p) => n(String(p.name ?? '')) !== n(TP_POKEMON.name)).map((p) => p.id);
  if (JSON.stringify(others) !== JSON.stringify(['droit-de-retard', 'diary', 'croix-rouge', 'minishell', 'inception'])) errors.push(`autres entrées : ${JSON.stringify(others)}`);
  assert.deepEqual(errors, [], `contrat tour P, P3\n${errors.join('\n')}`);
});

test('P3 : index Projets exporté (FR et EN) : deuxième entrée = Pokémon × Gemma, textes exacts (« 02 / », 2026, nom, résumé, contribution, état), sans lien, image, SVG ni logo', () => {
  assertDistExists();
  const errors: string[] = [];
  for (const l of LANGS_TP) {
    const r = TP_PROJECTS_ROUTE[l];
    const arts = articlesOf(mainOf(page(r)));
    const h2 = arts.map((a) => n(textsOf(/<h2\b[\s\S]*?<\/h2>/.exec(a)?.[0] ?? '').join(' ')));
    const want = [NAMES_BEFORE[l][0], TP_POKEMON.name, ...NAMES_BEFORE[l].slice(1)].map(n);
    if (JSON.stringify(h2) !== JSON.stringify(want)) errors.push(`${r} : entrées ${JSON.stringify(h2)}, attendu ${JSON.stringify(want)}`);
    const a = arts[1] ?? '';
    if (JSON.stringify(textsOf(a)) !== JSON.stringify(pokemonTexts(l))) errors.push(`${r} : entrée 2 = ${JSON.stringify(textsOf(a))}\nattendu ${JSON.stringify(pokemonTexts(l))}`);
    for (const [what, re] of [['lien <a>', /<a\b/i], ['image', /<img\b|<picture\b|<source\b|url\(/i], ['SVG', /<svg\b/i], ['github', /github\.com/i], ['bouton', /<button\b/i]] as [string, RegExp][]) if (re.test(a)) errors.push(`${r} : entrée Pokémon avec ${what}`);
    if (a && !isPokemonArticle(a, l)) errors.push(`${r} : entrée Pokémon hors de la forme du composant existant sans lien (balises, classes ou attributs en plus ; helpers-tp.ts, POKEMON_SKELETONS)`);
  }
  assert.deepEqual(errors, [], `contrat tour P, P3\n${errors.join('\n')}`);
});

test('P3 (garde-fou) : index Projets : mêmes liens qu\'avant (aucun ajouté, aucun retiré), aucune image ni SVG dans le <main>, les autres entrées gardent leurs textes', () => {
  assertDistExists();
  const errors: string[] = [];
  for (const l of LANGS_TP) {
    const r = TP_PROJECTS_ROUTE[l];
    const c = pageContent(r, page(r));
    const hrefs = c.links.map((k) => k.href).filter((h) => !h.startsWith('mailto:'));
    if (JSON.stringify(hrefs) !== JSON.stringify(LINKS_BEFORE(l))) errors.push(`${r} : liens du <main> ${JSON.stringify(hrefs)}`);
    if (c.images.length) errors.push(`${r} : ${c.images.length} image(s) dans le <main>`);
    if (/<svg\b|<picture\b/i.test(mainOf(page(r)))) errors.push(`${r} : SVG ou <picture> dans le <main>`);
    const arts = articlesOf(mainOf(page(r)));
    for (const p of projects().filter((x) => n(String(x.name ?? '')) !== n(TP_POKEMON.name))) {
      const loc = (p as Record<Lang, Record<string, string>>)[l];
      const art = arts.find((a) => textsOf(a).includes(n(loc.summary)));
      if (!art) errors.push(`${r} : entrée ${p.id} absente`);
      else for (const k of ['role', 'status']) if (!textsOf(art).includes(n(loc[k] ?? ''))) errors.push(`${r} : ${p.id}.${k} absent de son entrée`);
    }
  }
  assert.deepEqual(errors, [], errors.join('\n'));
});

test('P3 : introduction de la page Projets = texte du contrat, dans la page et ses trois méta-descriptions ; l\'ancienne promesse « un lien vers le code » a disparu partout', () => {
  assertDistExists();
  const errors: string[] = [];
  const llms = n(readFileSync(join(siteDir, 'public', 'llms.txt'), 'utf8'));
  for (const l of LANGS_TP) {
    const r = TP_PROJECTS_ROUTE[l];
    const c = pageContent(r, page(r));
    const intro = /<p class="intro">([\s\S]*?)<\/p>/.exec(mainOf(page(r)))?.[1];
    if (n(intro ?? '') !== n(TP_INTRO[l])) errors.push(`${r} : introduction « ${n(intro ?? '')} » ≠ « ${TP_INTRO[l]} »`);
    for (const k of ['description', 'og:description', 'twitter:description']) if (JSON.stringify((c.meta[k] ?? []).map(n)) !== JSON.stringify([n(TP_INTRO[l])])) errors.push(`${r} : ${k} = ${JSON.stringify(c.meta[k])}`);
    const old = n(TP_INTRO_TAIL[l].old);
    for (const route of ALL_PAGES) if (n(noScripts(page(route))).includes(old)) errors.push(`${route} : ancienne promesse « ${TP_INTRO_TAIL[l].old} » encore présente`);
    if (llms.includes(old)) errors.push(`llms.txt : ancienne promesse « ${TP_INTRO_TAIL[l].old} »`);
    if (!llms.includes(n(TP_INTRO[l]))) errors.push(`llms.txt : ligne de la page Projets sans l'introduction nouvelle (${l})`);
  }
  assert.deepEqual(errors, [], `contrat tour P, P3\n${errors.join('\n')}`);
});

test('P3 (garde-fou) : aucune page de détail : routes.json garde ses 10 chemins (20 routes), aucun dossier ni page Pokémon dans l\'export', () => {
  assertDistExists();
  const errors: string[] = [];
  const paths = readManifest().paths;
  if (paths.length !== 10) errors.push(`routes.json : ${paths.length} chemins (10 attendus, 20 routes)`);
  if (paths.some((p) => POKEMON_RE.test(p) || /gemma/i.test(p))) errors.push('routes.json : chemin Pokémon ou Gemma');
  const files = filesUnder(distDir).map((f) => f.slice(distDir.length));
  for (const f of files) if (/pok[ée]?mon|gemma/i.test(f)) errors.push(`export : ${f}`);
  for (const d of ['projects', join('fr', 'projects')]) {
    const dirs = readdirSync(join(distDir, d), { withFileTypes: true }).filter((x) => x.isDirectory()).map((x) => x.name).sort();
    if (JSON.stringify(dirs) !== JSON.stringify(['croix-rouge', 'diary', 'droit-de-retard'])) errors.push(`export/${d} : sous-dossiers ${JSON.stringify(dirs)}`);
  }
  for (const f of filesUnder(join(siteDir, 'public'))) if (/pok[ée]?mon|gemma/i.test(f.slice(siteDir.length))) errors.push(`site/public : ${f.slice(siteDir.length)} (image ou logo ?)`);
  assert.deepEqual(errors, [], errors.join('\n'));
});

test('P3 : llms.txt : une ligne Pokémon × Gemma par langue, dans la section Projets de sa langue, description = résumé du contrat, sans lien de dépôt', () => {
  const text = readFileSync(join(siteDir, 'public', 'llms.txt'), 'utf8');
  const d = parseLlms(text);
  const errors: string[] = [];
  for (const l of LANGS_TP) {
    const sec = d.sections.find((s) => s.title === TP_LLMS_SECTION[l]);
    const items = (sec?.items ?? []).filter((i) => POKEMON_RE.test(i.name));
    if (items.length !== 1) errors.push(`section « ${TP_LLMS_SECTION[l]} » : ${items.length} ligne(s) Pokémon (une attendue)`);
    else {
      const it = items[0]!;
      if (n(it.name) !== n(TP_POKEMON.name)) errors.push(`${l} : nom « ${it.name} »`);
      if (n(it.desc) !== n(TP_POKEMON.summary[l])) errors.push(`${l} : description « ${it.desc} » ≠ « ${TP_POKEMON.summary[l]} »`);
      if (/github\.com|gitlab|bitbucket/i.test(it.url)) errors.push(`${l} : lien de dépôt ${it.url}`);
      if (!pokemonLlmsLang(it, TP_LLMS_SECTION[l])) errors.push(`${l} : ligne hors de la forme admise (« - [${TP_POKEMON.name}](https://wesper-dev.github.io${TP_PROJECTS_ROUTE[l]}): <résumé> », helpers-tp.ts)`);
    }
  }
  const lines = text.split('\n').filter((x) => POKEMON_RE.test(x));
  if (lines.length !== 2) errors.push(`llms.txt : ${lines.length} ligne(s) nomment Pokémon (deux attendues)`);
  for (const x of lines) if (/github\.com|gitlab|bitbucket/i.test(x)) errors.push(`llms.txt : lien de dépôt sur la ligne « ${x} »`);
  assert.deepEqual(errors, [], `contrat tour P, P3\n${errors.join('\n')}`);
});

// Public files where the Pokémon name is allowed (taken from the simulated implementation): Projects index (HTML, flat
// page, .rsc payload), llms.txt, projects.json and the review copies CONTENUS-{FR,EN}.md (export-copy.mjs).
const POKEMON_ALLOWED = new Set(['export/projects/index.html', 'export/projects.html', 'export/projects.rsc', 'export/fr/projects/index.html', 'export/fr/projects.html', 'export/fr/projects.rsc', 'export/llms.txt', 'site/public/llms.txt', 'site/content/projects.json', 'deliverables/portfolio-etapes-3-4/CONTENUS-FR.md', 'deliverables/portfolio-etapes-3-4/CONTENUS-EN.md']);

test('P3 (garde-fou) : Pokémon nulle part ailleurs : ni arbre, ni accueils, ni FAQ, ni CV publics (PDF et .tex), ni autres pages, ni JS ; PyTorch, LangChain, LangGraph absents', (t) => {
  assertDistExists();
  const { docs, missing } = publicCorpus();
  for (const m of missing) t.diagnostic(`absent ici (dépôt partiel ?) : ${m}`);
  const errors: string[] = [];
  for (const d of docs) {
    if (POKEMON_RE.test(d.text) && !POKEMON_ALLOWED.has(d.name.replace(/ \(pdftotext\)$/, '§pdf'))) errors.push(`${d.name} : Pokémon`);
    for (const [name, re] of PRIVATE_STACK_RE) if (re.test(d.text) && !/\.(?:js|css)$/.test(d.name)) errors.push(`${d.name} : ${name}`);
  }
  for (const l of LANGS_TP) for (const s of faqStrings(readFaq(), l)) if (POKEMON_RE.test(s)) errors.push(`faq.json ${l} : Pokémon`);
  for (const r of ALL_PAGES) if (!Object.values(TP_PROJECTS_ROUTE).includes(r) && POKEMON_RE.test(page(r))) errors.push(`${r} : Pokémon`);
  const cv = ['fr', 'en'].map((l) => join(siteDir, 'public', 'cv', `arnaud-durand-cv-platform-${l}.pdf`)).filter((f) => existsSync(f));
  if (cv.length !== 2) errors.push('CV publics absents de site/public/cv');
  assert.deepEqual(errors, [], errors.join('\n'));
});
