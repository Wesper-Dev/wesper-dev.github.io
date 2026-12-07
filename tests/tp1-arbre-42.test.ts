// Tour P, P1 (tmp/refonte-arbre/contrat-tour-p.md; Arnaud's December 2026 statement): in the home tree,
// École 42 lights c, unix, tests, python and docker unconditionally; never k8s, obs, llm, rag, agents or front (the
// node says « React »). Tooltips: 42 fragment appended last in the tests and python cells; docker keeps
// « 42 : Inception »; c and unix do not change. The 42 card lists its skills in node order. Nothing else
// moves: A-xx answers, other experiences, labels, icons, other tooltips, node order and layers.
// Read from the modules (content/tree.ts and content/tree-public.ts), the public JS and the export (card and fallback).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { filesUnder, readRoute } from './helpers-4.ts';
import type { Lang } from './helpers-4.ts';
import { assertDistExists, distDir, siteDir } from './helpers.ts';
import { unescapeJs } from './helpers-h11.ts';
import { LANGS_TP, POKEMON_RE, TP_42_LABELS, TP_42_LIT, TP_42_NEVER, TP_FRAGMENTS, TP_TOOLTIPS, n } from './helpers-tp.ts';

// deno-lint-ignore no-explicit-any
type Mod = any;
const tree = async (): Promise<Mod> => import(pathToFileURL(join(siteDir, 'content', 'tree.ts')).href);
const treePublic = async (): Promise<Mod> => import(pathToFileURL(join(siteDir, 'content', 'tree-public.ts')).href);
const page = (route: string): string => {
  const html = readRoute(distDir, route);
  if (!html) throw new Error(`${route} : page absente de l'export (${distDir})`);
  return html;
};
const HOME: Record<Lang, string> = { fr: '/fr/', en: '/' };
const ALL_IDS = ['c', 'unix', 'tests', 'python', 'docker', 'k8s', 'obs', 'llm', 'rag', 'agents', 'front'];
const ANSWER_IDS = ['A-02', 'A-05', 'A-06'] as const;
const COMBOS = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => Object.freeze(Object.fromEntries(ANSWER_IDS.map((id, i) => [id, Boolean(k & (1 << i))]))));

// Starting state (502637d) of what must not move, read from the modules and copied here.
const OTHERS_LIT: Record<string, string[]> = {
  'bnp-paribas': ['llm', 'python', 'obs', 'docker', 'front'], bpce: ['agents', 'k8s', 'docker'], 'croix-rouge': ['rag', 'llm'], 'droit-de-retard': ['tests', 'python'],
};
const LABELS: Record<string, Record<Lang, string>> = {
  c: { fr: 'C · C++', en: 'C · C++' }, unix: { fr: 'Unix · shell', en: 'Unix · shell' }, tests: { fr: 'Tests automatisés', en: 'Automated tests' },
  python: { fr: 'Python', en: 'Python' }, docker: { fr: 'Docker', en: 'Docker' }, k8s: { fr: 'Kubernetes (contribution)', en: 'Kubernetes (contribution)' },
  obs: { fr: 'Observabilité · Langfuse', en: 'Observability · Langfuse' }, llm: { fr: 'Pipelines LLM', en: 'LLM pipelines' }, rag: { fr: 'RAG', en: 'RAG' },
  agents: { fr: 'Sandbox d’agents', en: 'Agent sandbox' }, front: { fr: 'React · front', en: 'React · front-end' },
};
const LAYERS: Record<string, string> = { c: 'root', unix: 'root', tests: 'root', python: 'trunk', docker: 'trunk', k8s: 'trunk', obs: 'trunk', llm: 'canopy', rag: 'canopy', agents: 'canopy', front: 'canopy' };
const ICONS: Record<string, string> = { c: 'cplusplus', unix: 'gnubash', tests: 'neutral', python: 'python', docker: 'docker', k8s: 'kubernetes', obs: 'obs', llm: 'llm', rag: 'rag', agents: 'agents', front: 'react' };
const UNCHANGED_TIPS: Record<string, Record<Lang, string>> = {
  c: { fr: 'Minishell en C ; C++ au cursus de 42', en: 'Minishell in C; C++ in the 42 curriculum' },
  unix: { fr: 'Minishell : pipes, redirections, processus', en: 'Minishell: pipes, redirections, processes' },
  k8s: { fr: 'BPCE : contribution à la conception de l’architecture', en: 'BPCE: contribution to the architecture design' },
  obs: { fr: 'BNP : Langfuse on-premise, adopté par 5 POC', en: 'BNP: on-premises Langfuse, adopted by 5 PoCs' },
  llm: { fr: 'BNP : captures analysées en parallèle par un LLM ; Croix-Rouge : chatbot d’équipe avec un modèle Mistral, dont j’ai fait les fonctionnalités et co-construit le RAG', en: 'BNP: screenshots analysed in parallel by an LLM; French Red Cross: team chatbot using a Mistral model; I built its features and co-built its RAG' },
  rag: { fr: 'Croix-Rouge : RAG co-construit sur un manuel de 700 pages', en: 'French Red Cross: co-built RAG over a 700-page manual' },
  agents: { fr: 'BPCE : isolation des outils d’agents (POC)', en: 'BPCE: isolating agent tools (PoC)' },
  front: { fr: 'BNP : application React faite en binôme', en: 'BNP: React app built as a pair' },
};

test('P1 : École 42 allume c, unix, tests, python et docker, dans l\'ordre des nœuds, sans condition (les 8 combinaisons de réponses)', async () => {
  const m = await tree();
  const errors: string[] = [];
  for (const a of COMBOS) {
    const got = m.litSkills('ecole-42', a);
    if (JSON.stringify(got) !== JSON.stringify(TP_42_LIT)) errors.push(`litSkills(ecole-42) sous ${JSON.stringify(a)} = ${JSON.stringify(got)}`);
  }
  const e = m.EXPERIENCES.find((x: Mod) => x.id === 'ecole-42');
  for (const s of TP_42_LIT) {
    const c = e.links.find((l: Mod) => l.skill === s)?.condition;
    if (c !== 'always') errors.push(`lien ecole-42 → ${s} : condition ${c ?? '(absent)'} (« always » attendu : sans condition, pas en basculant A-05)`);
  }
  const p = await treePublic();
  if (JSON.stringify(p.LIT['ecole-42']) !== JSON.stringify(TP_42_LIT)) errors.push(`tree-public LIT[ecole-42] = ${JSON.stringify(p.LIT['ecole-42'])}`);
  assert.deepEqual(errors, [], `contrat tour P, P1\n${errors.join('\n')}`);
});

test('P1 (garde-fou) : École 42 n\'a aucun lien vers k8s, obs, llm, rag, agents ni front, et ne les allume sous aucune combinaison de réponses', async () => {
  const m = await tree();
  const e = m.EXPERIENCES.find((x: Mod) => x.id === 'ecole-42');
  const errors: string[] = [];
  for (const s of TP_42_NEVER) if (e.links.some((l: Mod) => l.skill === s)) errors.push(`lien ecole-42 → ${s} présent`);
  for (const a of COMBOS) for (const s of m.litSkills('ecole-42', a)) if (TP_42_NEVER.includes(s)) errors.push(`${s} allumé sous ${JSON.stringify(a)}`);
  for (const s of TP_42_NEVER) for (const t of m.SKILLS.find((x: Mod) => x.id === s).tip) if (t.from === 'ecole-42') errors.push(`infobulle de ${s} : fragment 42`);
  assert.deepEqual(errors, [], errors.join('\n'));
});

test('P1 : infobulles de tests, python et docker = texte du contrat (fragment 42 en dernier), modules et tree-public, FR et EN', async () => {
  const m = await tree();
  const p = await treePublic();
  const errors: string[] = [];
  for (const [id, want] of Object.entries(TP_TOOLTIPS)) for (const l of LANGS_TP) {
    if (n(m.skillTooltip(id, l)) !== n(want[l])) errors.push(`skillTooltip(${id}, ${l}) = « ${m.skillTooltip(id, l)} » ≠ « ${want[l]} »`);
    if (n(p.SKILL_TEXT[id].tooltip[l]) !== n(want[l])) errors.push(`SKILL_TEXT.${id}.tooltip.${l} = « ${p.SKILL_TEXT[id].tooltip[l]} »`);
    const tips = m.SKILLS.find((x: Mod) => x.id === id).tip;
    const last = tips.at(-1);
    if (last?.from !== 'ecole-42' || n(last.text[l]) !== n(TP_FRAGMENTS[id]![l])) errors.push(`${id} : dernier fragment ${JSON.stringify(last)} (fragment 42 « ${TP_FRAGMENTS[id]![l]} » attendu en dernier)`);
    if (tips.filter((t: Mod) => t.from === 'ecole-42').length !== 1) errors.push(`${id} : ${tips.filter((t: Mod) => t.from === 'ecole-42').length} fragment(s) 42`);
  }
  assert.deepEqual(errors, [], `contrat tour P, P1\n${errors.join('\n')}`);
});

test('P1 (garde-fou) : rien d\'autre ne bouge dans l\'arbre : réponses A-xx, autres expériences, ordre, couches, libellés, icônes, infobulles des autres nœuds', async () => {
  const m = await tree();
  const p = await treePublic();
  const errors: string[] = [];
  if (JSON.stringify({ ...m.ANSWERS }) !== JSON.stringify({ 'A-02': true, 'A-05': false, 'A-06': true })) errors.push(`ANSWERS = ${JSON.stringify(m.ANSWERS)} (A-05 reste sans réponse)`);
  if (JSON.stringify(m.SKILLS.map((s: Mod) => s.id)) !== JSON.stringify(ALL_IDS)) errors.push(`ordre des nœuds ${JSON.stringify(m.SKILLS.map((s: Mod) => s.id))}`);
  if (JSON.stringify(m.EXPERIENCES.map((e: Mod) => e.id)) !== JSON.stringify(['bnp-paribas', 'bpce', 'croix-rouge', 'ecole-42', 'droit-de-retard'])) errors.push('ordre des expériences changé');
  for (const s of m.SKILLS) {
    if (s.layer !== LAYERS[s.id]) errors.push(`${s.id} : couche ${s.layer}`);
    if (m.skillIcon(s.id) !== ICONS[s.id]) errors.push(`${s.id} : icône ${m.skillIcon(s.id)}`);
    for (const l of LANGS_TP) {
      if (n(m.skillLabel(s.id, l)) !== n(LABELS[s.id]![l])) errors.push(`${s.id} : libellé ${l} « ${m.skillLabel(s.id, l)} »`);
      const tip = UNCHANGED_TIPS[s.id];
      if (tip && n(p.SKILL_TEXT[s.id].tooltip[l]) !== n(tip[l])) errors.push(`${s.id} : infobulle ${l} « ${p.SKILL_TEXT[s.id].tooltip[l]} » changée`);
    }
  }
  for (const [e, want] of Object.entries(OTHERS_LIT)) if (JSON.stringify(p.LIT[e]) !== JSON.stringify(want)) errors.push(`LIT[${e}] = ${JSON.stringify(p.LIT[e])}`);
  const bad = m.EXPERIENCES.filter((e: Mod) => e.id !== 'ecole-42').flatMap((e: Mod) => e.links.map((l: Mod) => `${e.id}→${l.skill}:${l.condition}`));
  const want = ['bnp-paribas→llm:always', 'bnp-paribas→python:always', 'bnp-paribas→obs:always', 'bnp-paribas→docker:always', 'bnp-paribas→front:always', 'bpce→agents:always', 'bpce→k8s:always', 'bpce→docker:A-02', 'bpce→python:unconfirmed', 'croix-rouge→rag:always', 'croix-rouge→front:A-05', 'croix-rouge→llm:A-06', 'croix-rouge→python:unconfirmed', 'droit-de-retard→tests:always', 'droit-de-retard→python:always', 'droit-de-retard→llm:A-05', 'droit-de-retard→front:A-05'];
  if (JSON.stringify(bad) !== JSON.stringify(want)) errors.push(`liens des autres expériences changés : ${JSON.stringify(bad)}`);
  assert.deepEqual(errors, [], errors.join('\n'));
});

test('P1 : le JS public de l\'accueil porte les infobulles complètes de tests, python et docker (FR et EN)', () => {
  assertDistExists();
  const js = filesUnder(distDir).filter((f) => f.endsWith('.js')).map((f) => unescapeJs(readFileSync(f, 'utf8'))).join('\n');
  const flat = n(js);
  const missing = Object.entries(TP_TOOLTIPS).flatMap(([id, t]) => LANGS_TP.filter((l) => !flat.includes(n(t[l]))).map((l) => `${id}/${l} : « ${t[l]} » absent du JS de l'export`));
  assert.deepEqual(missing, [], missing.join('\n'));
});

// 42 card (TreeUi, [data-card-skills]) and fallback list (TreeFallback) of the homes, in the exported HTML.
function lists42(html: string, l: Lang): { card: string[] | null; fallback: string[] | null } {
  const li = (ul: string): string[] => [...ul.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => n(m[1] as string));
  const card = /<article data-card="ecole-42"[^>]*>[\s\S]*?<\/article>/.exec(html)?.[0];
  const cardUl = card ? /<ul data-card-skills="">([\s\S]*?)<\/ul>/.exec(card)?.[1] : undefined;
  const href = l === 'fr' ? '/fr/experiences/ecole-42/' : '/experiences/ecole-42/';
  const fb = new RegExp(`<li><a class="tree-fallback-name" href="${href.replace(/\//g, '\\/')}">[\\s\\S]*?<ul class="tree-fallback-skills">([\\s\\S]*?)</ul>`).exec(html)?.[1];
  return { card: cardUl === undefined ? null : li(cardUl), fallback: fb === undefined ? null : li(fb) };
}

test('P1 : accueils exportés : la fiche 42 et la liste de repli listent C · C++, Unix · shell, Tests automatisés, Python, Docker, dans cet ordre (FR et EN)', () => {
  assertDistExists();
  const errors: string[] = [];
  for (const l of LANGS_TP) {
    const { card, fallback } = lists42(page(HOME[l]), l);
    const want = TP_42_LABELS[l].map(n);
    if (JSON.stringify(card) !== JSON.stringify(want)) errors.push(`${HOME[l]} : fiche 42 = ${JSON.stringify(card)}, attendu ${JSON.stringify(want)}`);
    if (JSON.stringify(fallback) !== JSON.stringify(want)) errors.push(`${HOME[l]} : liste de repli 42 = ${JSON.stringify(fallback)}, attendu ${JSON.stringify(want)}`);
  }
  assert.deepEqual(errors, [], `contrat tour P, P1\n${errors.join('\n')}`);
});

test('P1 (garde-fou) : accueils exportés : les fiches des autres expériences gardent leurs compétences ; ni Pokémon ni JavaScript ni Rust dans l\'arbre', async () => {
  assertDistExists();
  const m = await tree();
  const errors: string[] = [];
  for (const l of LANGS_TP) {
    const html = page(HOME[l]);
    for (const [e, ids] of Object.entries(OTHERS_LIT)) {
      const card = new RegExp(`<article data-card="${e}"[^>]*>[\\s\\S]*?<\\/article>`).exec(html)?.[0] ?? '';
      const got = [...(/<ul data-card-skills="">([\s\S]*?)<\/ul>/.exec(card)?.[1] ?? '').matchAll(/<li>([\s\S]*?)<\/li>/g)].map((x) => n(x[1] as string));
      const want = ids.map((s) => n(LABELS[s]![l]));
      if (JSON.stringify(got) !== JSON.stringify(want)) errors.push(`${HOME[l]} : fiche ${e} = ${JSON.stringify(got)}`);
    }
  }
  const texts = m.SKILLS.flatMap((s: Mod) => [s.label.fr, s.label.en, ...s.tip.flatMap((t: Mod) => [t.text.fr, t.text.en])]).join('\n');
  if (POKEMON_RE.test(texts)) errors.push('Pokémon dans les textes de l\'arbre (content/tree.ts)');
  if (/\brust\b/i.test(texts)) errors.push('Rust dans l\'arbre : le contrat ne crée aucun nœud ni fragment pour lui');
  const from42 = m.SKILLS.flatMap((s: Mod) => s.tip.filter((t: Mod) => t.from === 'ecole-42').flatMap((t: Mod) => [t.text.fr, t.text.en])).join('\n');
  if (/javascript|\brust\b/i.test(from42)) errors.push('JavaScript ou Rust dans un fragment 42 : JavaScript n\'allume pas « React · front » (P1)');
  if (m.SKILLS.length !== 11) errors.push(`${m.SKILLS.length} nœuds (11 attendus)`);
  assert.deepEqual(errors, [], errors.join('\n'));
});
