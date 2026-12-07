// Tour RP, R5 (tmp/refonte-arbre/contrat-recette-publique-r.md, ajout t152 du 7/12 ; mesures, défaut 1 ; WCAG 2.5.3,
// « Label in Name ») : sur les 20 pages et la 404, le nom accessible du lien de langue (a[data-site-link=lang],
// site/components/site-shell.tsx) commence par son texte visible : aria-label « EN, read in English » sur les pages
// françaises, « FR, lire en français » sur les pages anglaises (404 comprise, en anglais). Texte visible (EN / FR),
// href, hreflang et lang inchangés (garde-fou). Lecture retenue : l'aria-label vaut EXACTEMENT ces deux chaînes
// (virgule et espace ordinaire, apostrophe sans objet) ; une autre formulation qui commencerait par EN ou FR est refusée
// (point à confirmer, rapport-tests-recette-r.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ALL_PAGES, NOT_FOUND, readRoute } from './helpers-4.ts';
import { assertDistExists, distDir } from './helpers.ts';
import { decode } from './helpers-home.ts';

const WANT = { fr: { text: 'EN', label: 'EN, read in English', lang: 'en' }, en: { text: 'FR', label: 'FR, lire en français', lang: 'fr' } } as const;
const langOfPage = (route: string): 'fr' | 'en' => (route.startsWith('/fr/') ? 'fr' : 'en');
// Adresse du lien de langue de 8e34d4a : même page dans l'autre langue ; la 404 (anglaise) mène à /fr/.
const wantHref = (route: string): string => (route === NOT_FOUND ? '/fr/' : route.startsWith('/fr/') ? route.slice(3) : '/fr' + route);

interface LangLink { attrs: Record<string, string>; text: string; raw: string }
export function langLinks(html: string): LangLink[] {
  const body = html.replace(/<script\b[\s\S]*?<\/script>/gi, '');
  return [...body.matchAll(/<a\b([^>]*\bdata-site-link="lang"[^>]*)>([\s\S]*?)<\/a>/gi)].map((m) => {
    const attrs: Record<string, string> = {};
    for (const a of (m[1] ?? '').matchAll(/([\w:-]+)\s*=\s*"([^"]*)"/g)) attrs[(a[1] as string).toLowerCase()] = decode(a[2] as string);
    return { attrs, text: decode((m[2] ?? '').replace(/<[^>]*>/g, '')).trim(), raw: m[0] };
  });
}
// Écarts R5 d'une page : `label` (R5, rouge aujourd'hui) et `keep` (garde-fou : texte, href, hreflang, lang).
export function langLinkErrors(route: string, html: string): { label: string[]; keep: string[] } {
  const l = langOfPage(route);
  const w = WANT[l];
  const links = langLinks(html);
  if (links.length !== 1) return { label: [], keep: [`${route} : ${links.length} lien(s) a[data-site-link=lang] (un attendu)`] };
  const a = links[0] as LangLink;
  const keep: string[] = [];
  if (a.text !== w.text) keep.push(`${route} : texte visible « ${a.text} » ; « ${w.text} » attendu`);
  if (a.attrs.href !== wantHref(route)) keep.push(`${route} : href ${a.attrs.href} ; ${wantHref(route)} attendu`);
  if (a.attrs.hreflang !== w.lang || a.attrs.lang !== w.lang) keep.push(`${route} : hreflang ${a.attrs.hreflang}, lang ${a.attrs.lang} ; ${w.lang} attendu`);
  for (const k of Object.keys(a.attrs)) if (!['data-site-link', 'href', 'hreflang', 'lang', 'aria-label'].includes(k)) keep.push(`${route} : attribut ${k} ajouté au lien de langue`);
  const label: string[] = [];
  const got = a.attrs['aria-label'];
  if (got !== w.label) label.push(`${route} : aria-label ${got === undefined ? 'absent' : `« ${got} »`} ; « ${w.label} » attendu (R5, WCAG 2.5.3 : le nom accessible commence par le texte visible « ${w.text} »)`);
  return { label, keep };
}

test('R5 : sur les 21 pages exportées, le lien de langue a pour nom accessible « EN, read in English » (pages françaises) ou « FR, lire en français » (pages anglaises et 404), qui commence par son texte visible', () => {
  assertDistExists();
  const errors = ALL_PAGES.flatMap((r) => langLinkErrors(r, readRoute(distDir, r) ?? '').label);
  assert.deepEqual(errors, [], `contrat recette publique, R5\n${errors.join('\n')}`);
});

test('R5 (garde-fou) : sur les 21 pages exportées, un seul lien de langue, texte visible EN ou FR, href vers la même page dans l\'autre langue (404 : /fr/), hreflang et lang inchangés, aucun attribut ajouté', () => {
  assertDistExists();
  const errors = ALL_PAGES.flatMap((r) => langLinkErrors(r, readRoute(distDir, r) ?? '').keep);
  assert.deepEqual(errors, [], errors.join('\n'));
});

test('R5 (témoins) : aria-label exact admis ; ancien libellé, libellé de l\'autre langue, texte visible changé, sans virgule, aria-label retiré, title ajouté, href changé : refusés', () => {
  const link = (label: string | null, text = 'EN', extra = '', href = '/skills/'): string => `<header><a data-site-link="lang" href="${href}" hrefLang="en" lang="en"${label === null ? '' : ` aria-label="${label}"`}${extra}>${text}</a></header>`;
  const r = '/fr/skills/';
  const ok = langLinkErrors(r, link('EN, read in English'));
  assert.deepEqual(ok, { label: [], keep: [] });
  assert.ok(langLinkErrors(r, link('Read in English')).label.length > 0, 'ancien libellé admis');
  assert.ok(langLinkErrors(r, link('FR, lire en français')).label.length > 0, 'libellé de l\'autre langue admis');
  assert.ok(langLinkErrors(r, link('EN read in English')).label.length > 0, 'sans virgule admis');
  assert.ok(langLinkErrors(r, link(null)).label.length > 0, 'aria-label retiré admis');
  assert.ok(langLinkErrors(r, link('EN, read in English', 'English')).keep.length > 0, 'texte visible changé admis');
  assert.ok(langLinkErrors(r, link('EN, read in English', 'EN', ' title="x"')).keep.length > 0, 'title ajouté admis');
  assert.ok(langLinkErrors(r, link('EN, read in English', 'EN', '', '/')).keep.length > 0, 'href changé admis');
  assert.ok(langLinkErrors('/skills/', link('FR, lire en français', 'FR', '', '/fr/skills/').replace(/"en"/g, '"fr"')).label.length === 0, 'page anglaise refusée');
  assert.ok(langLinkErrors(NOT_FOUND, link('FR, lire en français', 'FR', '', '/fr/').replace(/"en"/g, '"fr"')).keep.length === 0, '404 refusée');
});
