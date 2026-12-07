// Tour P, P2 (tmp/refonte-arbre/contrat-tour-p.md): École 42 page, FR and EN. A second paragraph, word for word, right
// after the existing one. Title, meta descriptions (= first paragraph), card subtitle, line « École 42
// Paris, 2019–2026 » and the 42 line of llms.txt: unchanged. Still no title, level, « RNCP » or « Alumni ».
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { pageContent, readRoute } from './helpers-4.ts';
import type { Lang } from './helpers-4.ts';
import { assertDistExists, distDir, siteDir } from './helpers.ts';
import { LANGS_TP, TP_42_P1, TP_42_P2, TP_42_ROUTE, n } from './helpers-tp.ts';

const page = (route: string): string => {
  const html = readRoute(distDir, route);
  if (!html) throw new Error(`${route} : page absente de l'export (${distDir})`);
  return html;
};
const lines = (route: string): string[] => pageContent(route, page(route)).text.split('\n').map(n).filter(Boolean);
const LINE_42 = 'École 42 Paris, 2019–2026';
const SUBTITLE: Record<Lang, string> = { fr: 'Les fondations : C, UNIX, projets système', en: 'The foundations: C, UNIX, systems projects' };
// 42 lines of llms.txt at 502637d (unchanged: the description stays the first paragraph).
const LLMS_42: Record<Lang, string> = {
  en: '- [École 42 Paris, 2019–2026](https://wesper-dev.github.io/experiences/ecole-42/): A project-based curriculum: C/C++, UNIX/POSIX, concurrency. Minishell, a shell in C (pipes, redirections, processes); Inception, a Docker infrastructure (NGINX, WordPress, MariaDB).',
  fr: '- [École 42 Paris, 2019–2026](https://wesper-dev.github.io/fr/experiences/ecole-42/): Un cursus par projets : C/C++, UNIX/POSIX, concurrence. Minishell, un shell en C (pipes, redirections, processus) ; Inception, une infrastructure Docker (NGINX, WordPress, MariaDB).',
};

test('P2 : content/experiences.ts : la page École 42 a deux paragraphes, l\'existant puis celui du contrat, mot pour mot (FR et EN)', async () => {
  const { experiences } = await import(pathToFileURL(join(siteDir, 'content', 'experiences.ts')).href);
  const errors: string[] = [];
  for (const l of LANGS_TP) {
    const got = (experiences['ecole-42'][l].paragraphs as string[]).map(n);
    const want = [TP_42_P1[l], TP_42_P2[l]].map(n);
    if (JSON.stringify(got) !== JSON.stringify(want)) errors.push(`${l} : paragraphes ${JSON.stringify(got)}\nattendus ${JSON.stringify(want)}`);
    if (experiences['ecole-42'][l].sections) errors.push(`${l} : section ajoutée (le contrat ajoute un paragraphe, rien d'autre)`);
  }
  assert.deepEqual(errors, [], `contrat tour P, P2\n${errors.join('\n')}`);
});

test('P2 : pages exportées : le second paragraphe suit immédiatement le premier, une seule fois, dans le texte du <main> (FR et EN)', () => {
  assertDistExists();
  const errors: string[] = [];
  for (const l of LANGS_TP) {
    const t = lines(TP_42_ROUTE[l]);
    const i = t.indexOf(n(TP_42_P1[l]));
    if (i < 0) errors.push(`${TP_42_ROUTE[l]} : premier paragraphe absent (ligne seule)`);
    else if (t[i + 1] !== n(TP_42_P2[l])) errors.push(`${TP_42_ROUTE[l]} : après le premier paragraphe, « ${t[i + 1] ?? '(rien)'} » au lieu de « ${TP_42_P2[l]} »`);
    const count = t.filter((x) => x === n(TP_42_P2[l])).length;
    if (count !== 1 && i >= 0 && t[i + 1] === n(TP_42_P2[l])) errors.push(`${TP_42_ROUTE[l]} : second paragraphe ${count} fois`);
    const p = [...page(TP_42_ROUTE[l]).matchAll(/<div class="prose">([\s\S]*?)<\/div>/g)].map((m) => [...(m[1] as string).matchAll(/<p>([\s\S]*?)<\/p>/g)].map((x) => n(x[1] as string)));
    if (JSON.stringify(p) !== JSON.stringify([[n(TP_42_P1[l]), n(TP_42_P2[l])]])) errors.push(`${TP_42_ROUTE[l]} : bloc de texte = ${JSON.stringify(p)} (deux <p> attendus dans le même bloc)`);
  }
  assert.deepEqual(errors, [], `contrat tour P, P2\n${errors.join('\n')}`);
});

test('P2 (garde-fou) : titre, méta-descriptions (= premier paragraphe), ligne « École 42 Paris, 2019–2026 » et sous-titre inchangés ; le second paragraphe n\'entre dans aucune métadonnée', () => {
  assertDistExists();
  const errors: string[] = [];
  for (const l of LANGS_TP) {
    const r = TP_42_ROUTE[l];
    const c = pageContent(r, page(r));
    const t = lines(r);
    if (JSON.stringify(c.headings.filter((h) => h.level === 1).map((h) => n(h.text))) !== JSON.stringify(['École 42 Paris'])) errors.push(`${r} : <h1> ${JSON.stringify(c.headings)}`);
    if (JSON.stringify((c.meta.title ?? []).map(n)) !== JSON.stringify(['École 42 Paris | Arnaud Durand'])) errors.push(`${r} : <title> ${JSON.stringify(c.meta.title)}`);
    for (const k of ['description', 'og:description', 'twitter:description']) if (JSON.stringify((c.meta[k] ?? []).map(n)) !== JSON.stringify([n(TP_42_P1[l])])) errors.push(`${r} : ${k} = ${JSON.stringify(c.meta[k])}`);
    if (!t.includes(n(LINE_42))) errors.push(`${r} : ligne « ${LINE_42} » absente (seule sur sa ligne)`);
    if (!t.includes(n(SUBTITLE[l]))) errors.push(`${r} : sous-titre « ${SUBTITLE[l]} » absent`);
    for (const v of Object.values(c.meta).flat()) if (n(v).includes(n(TP_42_P2[l]).slice(0, 30))) errors.push(`${r} : second paragraphe dans une métadonnée (« ${v} »)`);
  }
  assert.deepEqual(errors, [], errors.join('\n'));
});

test('P2 (garde-fou) : pages École 42 sans titre, niveau, RNCP, Alumni, Master ni Kubernetes ou cloud attribués à 42 ; llms.txt garde ses deux lignes 42', () => {
  assertDistExists();
  const errors: string[] = [];
  for (const l of LANGS_TP) {
    const r = TP_42_ROUTE[l];
    const html = page(r).replace(/<script\b[\s\S]*?<\/script>/g, '');
    const text = n(pageContent(r, page(r)).text + '\n' + Object.values(pageContent(r, page(r)).meta).flat().join('\n'));
    for (const [name, re] of [['RNCP', /\brncp\b/i], ['Alumni', /\balumni\b/i], ['Master', /\bmaster(?:'s)?\b|\bmastère\b/i], ['niveau / level', /\bniveau\b|\blevel\s*\d|\bbac\s*\+/i], ['titre / degree', /\btitre\b|\bdiplôme\b|\bdegree\b|\bqualification\b/i], ['Kubernetes', /kubernetes|\bk8s\b/i], ['cloud', /\bcloud\b/i]] as [string, RegExp][]) {
      if (re.test(text) || re.test(n(html.replace(/<[^>]+>/g, ' ')))) errors.push(`${r} : « ${name} » présent`);
    }
  }
  const llms = readFileSync(join(siteDir, 'public', 'llms.txt'), 'utf8').split('\n').map(n);
  for (const l of LANGS_TP) if (llms.filter((x) => x === n(LLMS_42[l])).length !== 1) errors.push(`llms.txt : ligne 42 ${l} changée ou absente`);
  assert.deepEqual(errors, [], errors.join('\n'));
});
