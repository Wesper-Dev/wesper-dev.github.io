// Tour P (tmp/refonte-arbre/contrat-tour-p.md; Arnaud's December 2026 decisions): contract texts, copied
// word for word, and the « foldTourP » fold that brings a page conforming to tour P back to its starting state (502637d), so
// that the non-regression tests (V7, Q2, Q3, S, T0) keep comparing everything outside the contract's own changes.
// The fold is NARROW: it only recognises the exact form of each change, on its own routes only (the mutants of
// tp4-faits-rien-d-autre.test.ts prove it). It is pure: nothing is read from the export when the module loads.
// Texts are compared through norm() (helpers-z.ts): apostrophes, non-breaking spaces and entities do not matter.
import type { Lang } from './helpers-4.ts';
import { norm } from './helpers-z.ts';

export const LANGS_TP: readonly Lang[] = ['fr', 'en'];
const A = '’';

// ---- P1: home tree ----
export const TP_42_LIT: readonly string[] = ['c', 'unix', 'tests', 'python', 'docker'];
export const TP_42_NEVER: readonly string[] = ['k8s', 'obs', 'llm', 'rag', 'agents', 'front'];
// Expected full tooltips (42 fragment appended last in its cell; joined with « ; » in FR, « ; » in EN).
export const TP_TOOLTIPS: Record<string, Record<Lang, string>> = {
  tests: { fr: 'droit-de-retard : plus de 120 tests hors ligne ; 42 : tests unitaires au cursus', en: 'droit-de-retard: more than 120 offline tests; 42: unit tests in the curriculum' },
  python: { fr: 'BNP : file Python des appels au LLM ; droit-de-retard : règles et calculs ; 42 : Python au cursus', en: 'BNP: Python queue for LLM calls; droit-de-retard: rules and calculations; 42: Python in the curriculum' },
  docker: { fr: 'BNP : hôte de staging, 75+ conteneurs ; BPCE : sandbox Docker ; 42 : Inception', en: 'BNP: staging host, 75+ containers; BPCE: Docker sandbox; 42: Inception' },
};
export const TP_FRAGMENTS: Record<string, Record<Lang, string>> = {
  tests: { fr: '42 : tests unitaires au cursus', en: '42: unit tests in the curriculum' },
  python: { fr: '42 : Python au cursus', en: '42: Python in the curriculum' },
  docker: { fr: '42 : Inception', en: '42: Inception' },
};
// Node labels of the 42 card, in node order (unchanged).
export const TP_42_LABELS: Record<Lang, string[]> = {
  fr: ['C · C++', 'Unix · shell', 'Tests automatisés', 'Python', 'Docker'],
  en: ['C · C++', 'Unix · shell', 'Automated tests', 'Python', 'Docker'],
};

// ---- P2: École 42 page ----
export const TP_42_P1: Record<Lang, string> = {
  fr: 'Un cursus par projets : C/C++, UNIX/POSIX, concurrence. Minishell, un shell en C (pipes, redirections, processus) ; Inception, une infrastructure Docker (NGINX, WordPress, MariaDB).',
  en: 'A project-based curriculum: C/C++, UNIX/POSIX, concurrency. Minishell, a shell in C (pipes, redirections, processes); Inception, a Docker infrastructure (NGINX, WordPress, MariaDB).',
};
export const TP_42_P2: Record<Lang, string> = {
  fr: `Le cursus m${A}a aussi fait pratiquer Python, JavaScript, les tests unitaires et un peu de Rust.`,
  en: 'The curriculum also had me practise Python, JavaScript, unit testing and a little Rust.',
};
export const TP_42_ROUTE: Record<Lang, string> = { fr: '/fr/experiences/ecole-42/', en: '/experiences/ecole-42/' };

// ---- P3: Pokémon × Gemma ----
export const TP_POKEMON = {
  id: 'pokemon-gemma',
  name: 'Pokémon × Gemma',
  year: '2026',
  status: { fr: 'Code privé', en: 'Private code' } as Record<Lang, string>,
  summary: {
    fr: 'Un harnais où Gemma 4 12B joue à Pokémon Émeraude : combat du 1er badge gagné, 89/89 décisions du modèle.',
    en: 'A harness where Gemma 4 12B plays Pokémon Emerald: first gym battle won, all 89 recorded decisions made by the model.',
  } as Record<Lang, string>,
  role: {
    fr: `J${A}ai retiré les options numérotées qui faisaient choisir la première attaque par défaut : Gemma nomme alors la meilleure attaque dans 9 décisions de combat sur 10.`,
    en: 'I found that Gemma was defaulting to the first numbered attack option. Removing the numbers made it select attacks by name: the best available move in 9 of 10 combat decisions.',
  } as Record<Lang, string>,
};
export const TP_PROJECTS_ROUTE: Record<Lang, string> = { fr: '/fr/projects/', en: '/projects/' };
// Projects intro: the full new sentence, and the only part that changes (old → new).
export const TP_INTRO: Record<Lang, string> = {
  fr: `Une sélection de projets que j${A}ai construits ou auxquels j${A}ai contribué. Pour chacun : mon rôle, son périmètre actuel et, quand le code est public, un lien vers le dépôt.`,
  en: `A selection of things I${A}ve built or helped build. Each project includes my role, its current scope and, where the code is public, a link to the repository.`,
};
export const TP_INTRO_TAIL: Record<Lang, { old: string; neu: string }> = {
  fr: { old: 'mon rôle, son périmètre actuel et un lien vers le code.', neu: 'mon rôle, son périmètre actuel et, quand le code est public, un lien vers le dépôt.' },
  en: { old: 'my role, its current scope and a link to the code.', neu: 'my role, its current scope and, where the code is public, a link to the repository.' },
};
export const POKEMON_RE = /pok[ée]mon/i;
export const PRIVATE_STACK_RE: readonly [string, RegExp][] = [['PyTorch', /py\s*torch/i], ['LangChain', /lang\s*chain/i], ['LangGraph', /lang\s*graph/i]];

// ---- llms.txt (P3) ----
// Allowed Pokémon line: « - [Pokémon × Gemma](<origin><Projects index of the language>): <contract summary> », in the
// « ## Projects (English) » or « ## Projets (français) » section. There is no detail page: the URL is the Projects
// index, which is therefore cited a second time (named V5 exception to write, rapport-tests-tour-p.md §5).
export const TP_LLMS_SECTION: Record<Lang, string> = { fr: 'Projets (français)', en: 'Projects (English)' };
export const TP_ORIGIN = 'https://wesper-dev.github.io';
export function pokemonLlmsLang(item: { name: string; url: string; desc: string }, section: string): Lang | null {
  for (const l of LANGS_TP) if (section === TP_LLMS_SECTION[l] && n(item.name) === n(TP_POKEMON.name) && item.url === TP_ORIGIN + TP_PROJECTS_ROUTE[l] && n(item.desc) === n(TP_POKEMON.summary[l])) return l;
  return null;
}

// ---- Tools ----
export const n = (s: string): string => norm(s).replace(/\s+/g, ' ').trim();
const esc = (t: string): string => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Pattern of a text as React writes it in HTML: breaking or non-breaking spaces (character or entity),
// curly or straight apostrophe (character or entity).
export function htmlText(t: string): string {
  return t.trim().split(/[\s  ]+/).map((w) => esc(w).replace(/[’']/g, "(?:’|'|&#x27;|&#39;|&rsquo;)")).join('(?:\\s|\\u00a0|\\u202f|&nbsp;|&#160;)+');
}
// Visible texts of an HTML fragment, in order (comments and tags removed, whitespace collapsed, empties dropped).
export const textsOf = (html: string): string[] => html.split(/<!--[\s\S]*?-->|<[^>]+>/).map(n).filter((t) => t !== '');
export const skeletonOf = (html: string): string => html.replace(/>[^<]+</g, '><');

// Pokémon article as the existing Projects component renders it without links (no story, no repository):
// the empty link row is allowed, or may be missing. Any other tag, class or attribute gets it rejected.
const POKEMON_SKELETONS: readonly string[] = [
  '<article class="catalog-entry"><div class="catalog-heading"><span class="index"><!-- --></span><div><p class="eyebrow"></p><h2></h2></div></div><div class="catalog-copy"><p></p><p class="contribution"></p><p class="project-status"></p><div class="link-row"></div></div></article>',
  '<article class="catalog-entry"><div class="catalog-heading"><span class="index"><!-- --></span><div><p class="eyebrow"></p><h2></h2></div></div><div class="catalog-copy"><p></p><p class="contribution"></p><p class="project-status"></p></div></article>',
];
export const pokemonTexts = (l: Lang): string[] => ['02', '/', TP_POKEMON.year, TP_POKEMON.name, TP_POKEMON.summary[l], TP_POKEMON.role[l], TP_POKEMON.status[l]].map(n);
export const ARTICLE_RE = /<article class="catalog-entry">[\s\S]*?<\/article>/g;
export const articlesOf = (html: string): string[] => html.match(ARTICLE_RE) ?? [];
export function isPokemonArticle(article: string, l: Lang): boolean {
  return POKEMON_SKELETONS.includes(skeletonOf(article)) && JSON.stringify(textsOf(article)) === JSON.stringify(pokemonTexts(l));
}

const routeLang = (route: string): Lang => (route.startsWith('/fr/') ? 'fr' : 'en');
const HOME_ROUTES_TP = ['/', '/fr/'];
const PROJECTS_ROUTES_TP = ['/projects/', '/fr/projects/'];
const E42_ROUTES_TP = ['/experiences/ecole-42/', '/fr/experiences/ecole-42/'];
export const TP_ROUTES: readonly string[] = [...HOME_ROUTES_TP, ...PROJECTS_ROUTES_TP, ...E42_ROUTES_TP];

// Lists of the 42 card and of the home fallback list: exact « ul » after P1, and its starting state.
const listTail = (l: Lang, labels: readonly string[]): string => labels.map((x) => `<li>${x}</li>`).join('') + '</ul>';
const homeListsAt = (html: string, l: Lang): { start: number; end: number }[] => {
  const out: { start: number; end: number }[] = [];
  const card = /<article data-card="ecole-42"[^>]*>[\s\S]*?<\/article>/.exec(html);
  if (card) {
    const ul = /<ul data-card-skills="">[\s\S]*?<\/ul>/.exec(card[0]);
    if (ul) out.push({ start: card.index + ul.index, end: card.index + ul.index + ul[0].length });
  }
  const href = l === 'fr' ? '/fr/experiences/ecole-42/' : '/experiences/ecole-42/';
  const fb = new RegExp(`<li><a class="tree-fallback-name" href="${esc(href)}">[\\s\\S]*?<ul class="tree-fallback-skills">[\\s\\S]*?</ul>`).exec(html);
  if (fb) {
    const k = fb[0].indexOf('<ul class="tree-fallback-skills">');
    out.push({ start: fb.index + k, end: fb.index + fb[0].length });
  }
  return out;
};

// Tour P fold: on its own routes only, brings the exact contract form back to the starting state; any departure from
// that form (text, tag, attribute, position, other route) stays in the page and counts in the digest.
export function foldTourP(route: string, html: string): string {
  const l = routeLang(route);
  if (HOME_ROUTES_TP.includes(route)) {
    const neu = listTail(l, TP_42_LABELS[l]);
    const old = listTail(l, TP_42_LABELS[l].slice(0, 2));
    const spans = homeListsAt(html, l);
    // Both lists (card and fallback) change together, or neither does.
    if (spans.length !== 2 || !spans.every((s) => html.slice(s.start, s.end).endsWith(neu) && html.slice(s.start, s.end).split('<li>').length === 6)) return html;
    let out = html;
    for (const s of [...spans].sort((a, b) => b.start - a.start)) out = out.slice(0, s.end - neu.length) + old + out.slice(s.end);
    return out;
  }
  if (E42_ROUTES_TP.includes(route)) {
    const re = new RegExp(`(<div class="prose"><p>${htmlText(TP_42_P1[l])}</p>)<p>${htmlText(TP_42_P2[l])}</p>(</div>)`);
    const all = html.match(new RegExp(re.source, 'g')) ?? [];
    return all.length === 1 ? html.replace(re, '$1$2') : html;
  }
  if (PROJECTS_ROUTES_TP.includes(route)) {
    const { old, neu } = TP_INTRO_TAIL[l];
    const arts = articlesOf(html);
    const second = arts[1];
    if (!second || !isPokemonArticle(second, l) || arts.filter((a) => POKEMON_RE.test(a)).length !== 1) return html;
    const tailRe = new RegExp(htmlText(neu), 'g');
    // Intro: the <p class="intro"> and the three meta descriptions, nothing else (4 occurrences outside the RSC payload).
    const outside = html.replace(/<script\b[\s\S]*?<\/script>/g, '');
    if ((outside.match(tailRe) ?? []).length !== 4) return html;
    let out = html.replace(tailRe, old);
    const at = out.indexOf(second);
    out = out.slice(0, at) + out.slice(at + second.length);
    // Renumbering of the following entries: « 03 / » goes back to « 02 / », etc.
    const rest = out.slice(at).replace(/<span class="index">(\d{2})<!-- --> \/<\/span>/g, (_m, d: string) => `<span class="index">${String(Number(d) - 1).padStart(2, '0')}<!-- --> /</span>`);
    return out.slice(0, at) + rest;
  }
  return html;
}

// Simulated conforming form (inverse of the fold), to put tour P on a starting export in the witnesses and the
// mutants: the existing component rendered without links. No effect if the page already carries tour P.
export function applyTourP(route: string, html: string): string {
  const l = routeLang(route);
  if (HOME_ROUTES_TP.includes(route)) {
    if (html.includes(listTail(l, TP_42_LABELS[l]))) return html;
    const old = listTail(l, TP_42_LABELS[l].slice(0, 2));
    let out = html;
    for (const s of homeListsAt(html, l).sort((a, b) => b.start - a.start)) if (out.slice(s.start, s.end).endsWith(old)) out = out.slice(0, s.end - old.length) + listTail(l, TP_42_LABELS[l]) + out.slice(s.end);
    return out;
  }
  if (E42_ROUTES_TP.includes(route)) {
    if (new RegExp(htmlText(TP_42_P2[l])).test(html.replace(/<script\b[\s\S]*?<\/script>/g, ''))) return html;
    return html.replace(new RegExp(`(<div class="prose"><p>${htmlText(TP_42_P1[l])}</p>)(</div>)`), `$1<p>${TP_42_P2[l]}</p>$2`);
  }
  if (PROJECTS_ROUTES_TP.includes(route)) {
    if (POKEMON_RE.test(html.replace(/<script\b[\s\S]*?<\/script>/g, ''))) return html;
    const { old, neu } = TP_INTRO_TAIL[l];
    let out = html.replace(new RegExp(htmlText(old), 'g'), neu);
    const arts = articlesOf(out);
    const first = arts[0];
    if (!first) return out;
    const at = out.indexOf(first) + first.length;
    const art = `<article class="catalog-entry"><div class="catalog-heading"><span class="index">02<!-- --> /</span><div><p class="eyebrow">${TP_POKEMON.year}</p><h2>${TP_POKEMON.name}</h2></div></div><div class="catalog-copy"><p>${TP_POKEMON.summary[l]}</p><p class="contribution">${TP_POKEMON.role[l]}</p><p class="project-status">${TP_POKEMON.status[l]}</p><div class="link-row"></div></div></article>`;
    const rest = out.slice(at).replace(/<span class="index">(\d{2})<!-- --> \/<\/span>/g, (_m, d: string) => `<span class="index">${String(Number(d) + 1).padStart(2, '0')}<!-- --> /</span>`);
    return out.slice(0, at) + art + rest;
  }
  return html;
}
