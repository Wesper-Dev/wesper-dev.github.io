// Outils des tests du tour RP (recette du site public, 7/12/2026 ; tmp/refonte-arbre/contrat-recette-publique-r.md,
// R1 à R4 ; défauts D1–D3 de tmp/refonte-arbre/recette-publique/parcours/RAPPORT.md). Préfixe « rp » : les fichiers
// r1-…, r3-… à r6-… et helpers-r.ts sont ceux du lot 4 (corrections d'audit R1–R7), sans rapport.
// Aucune lecture de l'export au chargement du module.
//
// Interface attendue du codeur (tmp/refonte-arbre/rapport-tests-recette-r.md §4) :
// - R1 : dans le <h1> des pages intérieures, chaque nom à traits d'union (NAMES_RP) est enveloppé, entier, dans
//   <span class="tree-nowrap">…</span> (composant NoBreak) OU <span data-faq-nowrap="">…</span> (mécanisme de la FAQ,
//   dont la règle CSS doit alors valoir aussi hors de [data-faq-question]). Aucun autre attribut, aucune autre balise :
//   une fois ces enveloppes retirées, le <h1> est identique, à l'octet, à celui de 8e34d4a (fixtures/h1-rp.json).
// - R2 : site/public/favicon.ico (ICO valide, au moins une image ≥ 32×32) et site/public/apple-touch-icon.png
//   (PNG 180×180, chaque pixel opaque : les coins arrondis du SVG sont remplis), copiés tels quels dans l'export ;
//   produits par un script de site/scripts/ qui nomme 'favicon.svg', 'favicon.ico', 'apple-touch-icon.png' et accepte
//   --out <dossier> (défaut : public/) ; <link rel="apple-touch-icon" href="/apple-touch-icon.png"> (sizes="180x180"
//   admis) dans le <head> des 21 pages, une fois.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync, inflateSync } from 'node:zlib';
import { decode } from './helpers-home.ts';
import { siteDir } from './helpers.ts';

export const H1_FIXTURE = join(siteDir, 'tests', 'fixtures', 'h1-rp.json');
export const ICO = 'favicon.ico';
export const TOUCH = 'apple-touch-icon.png';
export const SVG = 'favicon.svg';
export const PUBLIC_DIR = join(siteDir, 'public');

// ---- R1 : noms à traits d'union ----

// Mots à traits d'union des noms du contenu : projets (nom commun et noms par langue), hackathons et entrées de l'arbre.
// « first-aiders » (titre anglais du récit Croix-Rouge) n'est pas un nom : il n'est pas protégé (contrat : « un nom »).
export const HYPHENATED = /[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)+/gu;
export function contentNames(): string[] {
  const names = new Set<string>();
  const add = (s: unknown): void => {
    if (typeof s === 'string') for (const m of s.matchAll(HYPHENATED)) names.add(m[0]);
  };
  const projects = JSON.parse(readFileSync(join(siteDir, 'content', 'projects.json'), 'utf8')) as Record<string, unknown>[];
  for (const p of projects) {
    add(p.name);
    for (const l of ['fr', 'en']) add((p[l] as Record<string, unknown> | undefined)?.name);
  }
  const hack = JSON.parse(readFileSync(join(siteDir, 'content', 'hackathons.json'), 'utf8')) as unknown;
  const walk = (x: unknown, key = ''): void => {
    if (Array.isArray(x)) x.forEach((y) => walk(y, key));
    else if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) walk(v, k);
    else if (key === 'name' || key === 'title') add(x);
  };
  walk(hack);
  // Entrées de l'arbre (content/tree.ts, EXPERIENCES[].name.{fr,en}) lues dans le source, sans l'importer.
  const tree = readFileSync(join(siteDir, 'content', 'tree.ts'), 'utf8');
  for (const m of tree.matchAll(/name\s*:\s*\{\s*fr\s*:\s*'([^']*)'\s*,\s*en\s*:\s*'([^']*)'/g)) {
    add(m[1]);
    add(m[2]);
  }
  return [...names].sort();
}
export const NAMES_RP = (): string[] => contentNames();

// Occurrences d'un nom dans un texte, comme mot entier (pas à l'intérieur d'un mot à traits d'union plus long).
export function nameHits(text: string, names: string[]): { name: string; at: number }[] {
  const out: { name: string; at: number }[] = [];
  for (const m of text.matchAll(HYPHENATED)) if (names.includes(m[0])) out.push({ name: m[0], at: m.index ?? 0 });
  return out;
}

// ---- R1 : le <h1> d'une page ----

export interface H1 { attrs: string; inner: string; text: string }
// Les <h1> d'un document (attributs bruts, contenu brut, texte décodé). Le contenu d'un <h1> n'a pas de <h1> imbriqué.
export function h1sOf(html: string): H1[] {
  const body = html.replace(/<script\b[\s\S]*?<\/script>/gi, '');
  return [...body.matchAll(/<h1\b([^>]*)>([\s\S]*?)<\/h1>/gi)].map((m) => ({ attrs: m[1] ?? '', inner: m[2] ?? '', text: decode((m[2] ?? '').replace(/<[^>]*>/g, '')) }));
}
// Enveloppes anti-coupure admises (R1 : mécanisme existant, pas un troisième) : exactement ces deux formes.
export const WRAPPERS: readonly RegExp[] = [/^<span class="tree-nowrap">$/, /^<span data-faq-nowrap="">$/];
export interface Wrapped { open: string; text: string }
// Retire les enveloppes admises d'un contenu de <h1> ; renvoie le contenu sans elles et le texte de chacune.
export function unwrapNowrap(inner: string): { bare: string; wrapped: Wrapped[] } {
  const wrapped: Wrapped[] = [];
  const bare = inner.replace(/(<span\b[^>]*>)([^<]*)<\/span>/g, (m, open: string, text: string) => {
    if (!WRAPPERS.some((re) => re.test(open))) return m;
    wrapped.push({ open, text: decode(text) });
    return text;
  });
  return { bare, wrapped };
}

// Écarts R1 d'un <h1> par rapport à sa référence (contenu de 8e34d4a) et aux noms à protéger.
export function h1Errors(route: string, got: H1[], ref: H1, names: string[]): string[] {
  if (got.length !== 1) return [`${route} : ${got.length} <h1> (un attendu)`];
  const h = got[0] as H1;
  const errs: string[] = [];
  if (h.attrs !== ref.attrs) errs.push(`${route} : attributs du <h1> changés (« ${h.attrs} » ; « ${ref.attrs} » attendu)`);
  if (h.text !== ref.text) errs.push(`${route} : texte du <h1> changé : ${JSON.stringify(h.text)} ; ${JSON.stringify(ref.text)} attendu (R1 : pas un caractère)`);
  const { bare, wrapped } = unwrapNowrap(h.inner);
  if (bare !== ref.inner) errs.push(`${route} : <h1> différent de 8e34d4a une fois retirées les enveloppes anti-coupure admises (<span class="tree-nowrap"> ou <span data-faq-nowrap="">, sans autre attribut) : ${JSON.stringify(h.inner)} (R1 : mécanisme existant seulement)`);
  for (const w of wrapped) if (/[ \t\n\r\f]/.test(w.text)) errs.push(`${route} : enveloppe anti-coupure sur un texte qui contient une espace sécable (« ${w.text} ») : le titre entier ne doit pas devenir insécable (débordement à 360 px)`);
  // Chaque nom du <h1> est contenu, entier, dans une seule enveloppe.
  const spans: { from: number; to: number }[] = [];
  let at = 0;
  for (const part of h.inner.split(/(<span\b[^>]*>[^<]*<\/span>|<[^>]*>)/)) {
    const m = /^(<span\b[^>]*>)([^<]*)<\/span>$/.exec(part);
    const text = m ? decode(m[2] ?? '') : part.startsWith('<') ? '' : decode(part);
    if (m && WRAPPERS.some((re) => re.test(m[1] ?? ''))) spans.push({ from: at, to: at + text.length });
    at += text.length;
  }
  for (const hit of nameHits(h.text, names)) {
    const ok = spans.some((s) => s.from <= hit.at && hit.at + hit.name.length <= s.to);
    if (!ok) errs.push(`${route} : le nom « ${hit.name} » du <h1> n'est pas dans une enveloppe anti-coupure (R1, D1 : il peut se couper au trait d'union)`);
  }
  return errs;
}
export const readH1Fixture = (): Record<string, H1> => {
  if (!existsSync(H1_FIXTURE)) throw new Error(`${H1_FIXTURE} absent (figé par tests/fixtures/figer-h1-rp.ts)`);
  return (JSON.parse(readFileSync(H1_FIXTURE, 'utf8')) as { pages: Record<string, H1> }).pages;
};

// Règles CSS (sélecteurs, déclarations) d'une feuille minifiée ; @media et @supports aplatis.
export function cssRules(css: string): { sel: string; body: string }[] {
  const flat = css.replace(/\/\*[\s\S]*?\*\//g, '');
  return [...flat.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ sel: (m[1] ?? '').trim(), body: m[2] ?? '' }));
}
// Vrai si une règle rend insécable, dans un <h1> de page intérieure, l'enveloppe dont l'ouverture est `open`.
export function nowrapApplies(css: string, open: string): boolean {
  const token = /tree-nowrap/.test(open) ? '.tree-nowrap' : '[data-faq-nowrap]';
  return cssRules(css).some(({ sel, body }) => /(?:^|;)\s*(?:white-space\s*:\s*nowrap|text-wrap-mode\s*:\s*nowrap)\s*(?:!important)?\s*(?:;|$)/.test(body) && sel.split(',').some((s) => {
    const t = s.trim();
    return !t.startsWith('@') && t.endsWith(token) && !/\[data-faq-question\]|\[data-card|\[data-tree|\.tree-(?!nowrap)/.test(t);
  }));
}

// ---- R2 : formats lus dans les en-têtes ----

const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
export function crc32(b: Buffer): number {
  let c = 0xffffffff;
  for (const x of b) c = (CRC_TABLE[(c ^ x) & 0xff] as number) ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
export interface PngInfo { width: number; height: number; bitDepth: number; colorType: number; interlace: number; chunks: string[]; errors: string[]; idat: Buffer; plte: Buffer | null; trns: Buffer | null }
export function readPng(b: Buffer): PngInfo {
  const info: PngInfo = { width: 0, height: 0, bitDepth: 0, colorType: -1, interlace: 0, chunks: [], errors: [], idat: Buffer.alloc(0), plte: null, trns: null };
  if (b.length < 8 || !b.subarray(0, 8).equals(PNG_SIG)) return { ...info, errors: ['signature PNG absente'] };
  const idat: Buffer[] = [];
  let at = 8;
  while (at + 12 <= b.length) {
    const len = b.readUInt32BE(at);
    const type = b.toString('latin1', at + 4, at + 8);
    if (at + 12 + len > b.length) {
      info.errors.push(`segment ${type} tronqué`);
      break;
    }
    const data = b.subarray(at + 8, at + 8 + len);
    if (crc32(b.subarray(at + 4, at + 8 + len)) !== b.readUInt32BE(at + 8 + len)) info.errors.push(`CRC du segment ${type} faux`);
    info.chunks.push(type);
    if (type === 'IHDR') {
      info.width = data.readUInt32BE(0);
      info.height = data.readUInt32BE(4);
      info.bitDepth = data[8] as number;
      info.colorType = data[9] as number;
      info.interlace = data[12] as number;
    } else if (type === 'IDAT') idat.push(data);
    else if (type === 'PLTE') info.plte = Buffer.from(data);
    else if (type === 'tRNS') info.trns = Buffer.from(data);
    at += 12 + len;
    if (type === 'IEND') break;
  }
  if (info.chunks[0] !== 'IHDR') info.errors.push('IHDR absent en tête');
  if (info.chunks[info.chunks.length - 1] !== 'IEND') info.errors.push('IEND absent');
  if (!idat.length) info.errors.push('aucun IDAT');
  info.idat = Buffer.concat(idat);
  return info;
}
// Pixels RGBA d'un PNG 8 bits non entrelacé (types 0, 2, 3, 4, 6) ; null si la forme n'est pas prise en charge.
export function decodePng(b: Buffer): { width: number; height: number; rgba: Buffer } | null {
  const p = readPng(b);
  if (p.errors.length || p.bitDepth !== 8 || p.interlace !== 0) return null;
  const ch = ({ 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 } as Record<number, number>)[p.colorType];
  if (!ch) return null;
  let raw: Buffer;
  try {
    raw = inflateSync(p.idat);
  } catch {
    return null;
  }
  const stride = p.width * ch;
  if (raw.length < p.height * (stride + 1)) return null;
  const px = Buffer.alloc(p.height * stride);
  for (let y = 0; y < p.height; y++) {
    const f = raw[y * (stride + 1)] as number;
    for (let x = 0; x < stride; x++) {
      const v = raw[y * (stride + 1) + 1 + x] as number;
      const a = x >= ch ? (px[y * stride + x - ch] as number) : 0;
      const up = y > 0 ? (px[(y - 1) * stride + x] as number) : 0;
      const c = x >= ch && y > 0 ? (px[(y - 1) * stride + x - ch] as number) : 0;
      const pa = Math.abs(up - c), pb = Math.abs(a - c), pc = Math.abs(a + up - 2 * c);
      const pred = f === 0 ? 0 : f === 1 ? a : f === 2 ? up : f === 3 ? (a + up) >> 1 : pa <= pb && pa <= pc ? a : pb <= pc ? up : c;
      if (f > 4) return null;
      px[y * stride + x] = (v + pred) & 0xff;
    }
  }
  const rgba = Buffer.alloc(p.width * p.height * 4);
  for (let i = 0; i < p.width * p.height; i++) {
    const s = i * ch;
    let r: number, g: number, bl: number, al = 255;
    if (p.colorType === 0) r = g = bl = px[s] as number;
    else if (p.colorType === 4) {
      r = g = bl = px[s] as number;
      al = px[s + 1] as number;
    } else if (p.colorType === 3) {
      const k = px[s] as number;
      if (!p.plte || k * 3 + 2 >= p.plte.length) return null;
      r = p.plte[k * 3] as number;
      g = p.plte[k * 3 + 1] as number;
      bl = p.plte[k * 3 + 2] as number;
      if (p.trns && k < p.trns.length) al = p.trns[k] as number;
    } else {
      r = px[s] as number;
      g = px[s + 1] as number;
      bl = px[s + 2] as number;
      if (p.colorType === 6) al = px[s + 3] as number;
    }
    if (p.colorType === 0 && p.trns && p.trns.length >= 2 && p.trns.readUInt16BE(0) === r) al = 0;
    if (p.colorType === 2 && p.trns && p.trns.length >= 6 && p.trns.readUInt16BE(0) === r && p.trns.readUInt16BE(2) === g && p.trns.readUInt16BE(4) === bl) al = 0;
    rgba.set([r, g, bl, al], i * 4);
  }
  return { width: p.width, height: p.height, rgba };
}
export interface IcoEntry { width: number; height: number; bytes: number; offset: number; kind: 'png' | 'bmp' | '?'; errors: string[]; data: Buffer }
// Répertoire d'un fichier ICO (ICONDIR + ICONDIRENTRY) ; chaque image doit être un PNG valide ou un DIB cohérent.
export function readIco(b: Buffer): { entries: IcoEntry[]; errors: string[] } {
  if (b.length < 6) return { entries: [], errors: ['fichier ICO trop court'] };
  const errors: string[] = [];
  if (b.readUInt16LE(0) !== 0 || b.readUInt16LE(2) !== 1) errors.push(`en-tête ICO invalide (réservé ${b.readUInt16LE(0)}, type ${b.readUInt16LE(2)} ; 0 et 1 attendus)`);
  const n = b.readUInt16LE(4);
  if (n < 1) errors.push('aucune image dans le fichier ICO');
  if (6 + 16 * n > b.length) return { entries: [], errors: [...errors, `répertoire de ${n} images plus long que le fichier`] };
  const entries: IcoEntry[] = [];
  for (let i = 0; i < n; i++) {
    const e = 6 + 16 * i;
    const width = (b[e] as number) || 256, height = (b[e + 1] as number) || 256;
    const bytes = b.readUInt32LE(e + 8), offset = b.readUInt32LE(e + 12);
    const entry: IcoEntry = { width, height, bytes, offset, kind: '?', errors: [], data: Buffer.alloc(0) };
    if (offset < 6 + 16 * n || offset + bytes > b.length || bytes < 40) entry.errors.push(`image ${i} : données hors du fichier (décalage ${offset}, ${bytes} octets, fichier ${b.length})`);
    else {
      const data = b.subarray(offset, offset + bytes);
      entry.data = data;
      if (data.subarray(0, 8).equals(PNG_SIG)) {
        entry.kind = 'png';
        const p = readPng(data);
        entry.errors.push(...p.errors.map((x) => `image ${i} (PNG) : ${x}`));
        if (p.width !== width || p.height !== height) entry.errors.push(`image ${i} : PNG ${p.width}×${p.height}, répertoire ${width}×${height}`);
      } else if (data.readUInt32LE(0) === 40) {
        entry.kind = 'bmp';
        const w = data.readInt32LE(4), h = data.readInt32LE(8), bpp = data.readUInt16LE(14), comp = data.readUInt32LE(16);
        if (w !== width || h !== 2 * height) entry.errors.push(`image ${i} : DIB ${w}×${h}, ${width}×${2 * height} attendu (hauteur doublée)`);
        if (![1, 4, 8, 24, 32].includes(bpp) || comp !== 0) entry.errors.push(`image ${i} : DIB ${bpp} bits, compression ${comp}`);
        const xorBytes = Math.ceil((width * bpp) / 32) * 4 * height;
        if (40 + (bpp <= 8 ? 4 << bpp : 0) + xorBytes > bytes) entry.errors.push(`image ${i} : DIB plus court que ses pixels`);
      } else entry.errors.push(`image ${i} : ni PNG ni DIB`);
    }
    entries.push(entry);
  }
  return { entries, errors };
}
// Pixels RGBA d'une image d'un ICO : PNG embarqué, ou DIB 32 bits (BGRA, de bas en haut).
export function decodeIcoEntry(e: IcoEntry): { width: number; height: number; rgba: Buffer } | null {
  if (e.kind === 'png') return decodePng(e.data);
  if (e.kind !== 'bmp' || e.data.readUInt16LE(14) !== 32) return null;
  const rgba = Buffer.alloc(e.width * e.height * 4);
  for (let y = 0; y < e.height; y++) for (let x = 0; x < e.width; x++) {
    const s = 40 + ((e.height - 1 - y) * e.width + x) * 4;
    rgba.set([e.data[s + 2] as number, e.data[s + 1] as number, e.data[s] as number, e.data[s + 3] as number], (y * e.width + x) * 4);
  }
  return { width: e.width, height: e.height, rgba };
}

// ---- R2 : même dessin que favicon.svg ----

export interface SvgDrawing { bg: string; ink: string; dot: string; dotCx: number; dotCy: number; dotR: number; size: number }
// Couleurs et pastille de public/favicon.svg (fond = <rect>, texte = <text>, pastille = <circle>), lues dans le fichier.
export function svgDrawing(svg: string): SvgDrawing | null {
  const vb = /viewBox="0 0 (\d+) (\d+)"/.exec(svg);
  const rect = /<rect\b[^>]*\bfill="(#[0-9a-f]{6})"/i.exec(svg);
  const text = /<text\b[^>]*\bfill="(#[0-9a-f]{6})"/i.exec(svg);
  const circ = /<circle\b[^>]*>/i.exec(svg)?.[0] ?? '';
  const num = (k: string): number => Number(new RegExp(`\\b${k}="([\\d.]+)"`).exec(circ)?.[1] ?? NaN);
  const dot = /\bfill="(#[0-9a-f]{6})"/i.exec(circ);
  if (!vb || !rect || !text || !dot) return null;
  return { bg: (rect[1] as string).toLowerCase(), ink: (text[1] as string).toLowerCase(), dot: (dot[1] as string).toLowerCase(), dotCx: num('cx'), dotCy: num('cy'), dotR: num('r'), size: Number(vb[1]) };
}
const hex = (h: string): [number, number, number] => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const dist = (rgba: Buffer, i: number, c: [number, number, number]): number => Math.max(Math.abs((rgba[i] as number) - c[0]), Math.abs((rgba[i + 1] as number) - c[1]), Math.abs((rgba[i + 2] as number) - c[2]));
// Écarts d'une image (RGBA) au dessin du SVG : opacité de chaque pixel (si demandée), fond, pastille, encre du texte.
export function drawingErrors(label: string, img: { width: number; height: number; rgba: Buffer }, d: SvgDrawing, opts: { opaque: boolean }): string[] {
  const errs: string[] = [];
  const { width: W, height: H, rgba } = img;
  const k = W / d.size;
  const at = (x: number, y: number): number => (Math.min(H - 1, Math.max(0, Math.round(y))) * W + Math.min(W - 1, Math.max(0, Math.round(x)))) * 4;
  if (opts.opaque) {
    let clear = 0;
    for (let i = 3; i < rgba.length; i += 4) if ((rgba[i] as number) !== 255) clear++;
    if (clear) errs.push(`${label} : ${clear} pixel(s) non opaques sur ${W * H} (R2 : icône opaque, coins arrondis du SVG à remplir)`);
  }
  const tol = W >= 64 ? 24 : 48;
  // Fond : haut du carré, au milieu (hors texte et pastille).
  const bgAt = at(d.size / 2 * k, 4 * k);
  if (dist(rgba, bgAt, hex(d.bg)) > tol || (rgba[bgAt + 3] as number) < 250) errs.push(`${label} : fond ${[...rgba.subarray(bgAt, bgAt + 4)].join(',')} au point (${d.size / 2}, 4)/${d.size}, ${d.bg} attendu (même dessin que favicon.svg)`);
  // Pastille : le pixel le plus proche de sa couleur dans le disque.
  let best = 999;
  for (let y = (d.dotCy - d.dotR) * k; y <= (d.dotCy + d.dotR) * k; y++) for (let x = (d.dotCx - d.dotR) * k; x <= (d.dotCx + d.dotR) * k; x++) best = Math.min(best, dist(rgba, at(x, y), hex(d.dot)));
  if (best > tol) errs.push(`${label} : pastille ${d.dot} absente autour de (${d.dotCx}, ${d.dotCy})/${d.size} (écart ${best}) (même dessin que favicon.svg)`);
  // Encre : au moins 4 % des pixels de la zone du texte (x 4–48, y 14–46 sur 64) proches de la couleur du texte.
  let inked = 0, total = 0;
  for (let y = 14 * k; y < 46 * k; y++) for (let x = 4 * k; x < 48 * k; x++) {
    total++;
    if (dist(rgba, at(x, y), hex(d.ink)) <= tol * 2) inked++;
  }
  if (inked < 0.04 * total) errs.push(`${label} : ${inked}/${total} pixels d'encre ${d.ink} dans la zone du texte (4 % au moins attendus : même dessin que favicon.svg)`);
  return errs;
}

// ---- R2 : balises du <head> ----

export const headOf = (html: string): string => /<head\b[^>]*>([\s\S]*?)<\/head>/i.exec(html)?.[1] ?? '';
export const linkTags = (head: string): { rel: string; href: string; tag: string; attrs: Record<string, string> }[] =>
  [...head.matchAll(/<link\b([^>]*)\/?>/gi)].map((m) => {
    const attrs: Record<string, string> = {};
    for (const a of (m[1] ?? '').matchAll(/([\w:-]+)\s*=\s*"([^"]*)"/g)) attrs[(a[1] as string).toLowerCase()] = a[2] as string;
    return { rel: (attrs.rel ?? '').toLowerCase(), href: attrs.href ?? '', tag: m[0], attrs };
  });
// Écarts R2 des liens d'icône d'un <head> : favicon.svg gardé (garde-fou), apple-touch-icon ajouté (R2).
export function iconLinkErrors(route: string, html: string): { keep: string[]; touch: string[] } {
  const links = linkTags(headOf(html));
  const keep: string[] = [], touch: string[] = [];
  const icons = links.filter((l) => l.rel.split(/\s+/).includes('icon'));
  if (icons.length !== 1 || icons[0]?.href !== '/favicon.svg') keep.push(`${route} : liens rel="icon" ${JSON.stringify(icons.map((l) => l.tag))} ; un seul attendu, vers /favicon.svg (R2 : les pages gardent le SVG)`);
  for (const l of icons) for (const k of Object.keys(l.attrs)) if (!['rel', 'href', 'type', 'sizes'].includes(k)) keep.push(`${route} : attribut ${k} sur le lien d'icône`);
  const t = links.filter((l) => l.rel.split(/\s+/).some((r) => r === 'apple-touch-icon' || r === 'apple-touch-icon-precomposed'));
  if (t.length !== 1) touch.push(`${route} : ${t.length} lien(s) rel="apple-touch-icon" dans le <head> (un attendu, R2)`);
  for (const l of t) {
    if (l.rel !== 'apple-touch-icon' || l.href !== '/apple-touch-icon.png') touch.push(`${route} : ${l.tag} ; <link rel="apple-touch-icon" href="/apple-touch-icon.png"> attendu`);
    for (const [k, v] of Object.entries(l.attrs)) if (!(k === 'rel' || k === 'href' || (k === 'sizes' && v === '180x180'))) touch.push(`${route} : attribut ${k}="${v}" sur le lien apple-touch-icon (seul sizes="180x180" est admis)`);
  }
  for (const l of links) if (/^(shortcut icon|mask-icon|manifest)$/.test(l.rel)) touch.push(`${route} : lien ${l.rel} ajouté (hors contrat R2)`);
  return { keep, touch };
}

// ---- Témoins : petites images synthétiques ----

const chunk = (type: string, data: Buffer): Buffer => {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
};
// PNG RGBA 8 bits (filtre 0) d'un tampon de pixels.
export function encodePng(width: number, height: number, rgba: Buffer): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr.set([8, 6, 0, 0, 0], 8);
  const raw = Buffer.alloc(height * (width * 4 + 1));
  for (let y = 0; y < height; y++) rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  return Buffer.concat([PNG_SIG, chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
// ICO dont chaque image est un PNG.
export function encodeIco(pngs: { size: number; png: Buffer }[]): Buffer {
  const head = Buffer.alloc(6 + 16 * pngs.length);
  head.writeUInt16LE(0, 0);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(pngs.length, 4);
  let off = head.length;
  pngs.forEach((p, i) => {
    const e = 6 + 16 * i;
    head[e] = p.size >= 256 ? 0 : p.size;
    head[e + 1] = p.size >= 256 ? 0 : p.size;
    head.writeUInt16LE(1, e + 4);
    head.writeUInt16LE(32, e + 6);
    head.writeUInt32LE(p.png.length, e + 8);
    head.writeUInt32LE(off, e + 12);
    off += p.png.length;
  });
  return Buffer.concat([head, ...pngs.map((p) => p.png)]);
}
// Dessin synthétique fidèle à un SvgDrawing (fond, bloc d'encre dans la zone du texte, pastille), opaque ou non.
export function synthDrawing(d: SvgDrawing, size: number, opts: { cornersClear?: boolean; colors?: Partial<Pick<SvgDrawing, 'bg' | 'ink' | 'dot'>> } = {}): Buffer {
  const c = { bg: hex(opts.colors?.bg ?? d.bg), ink: hex(opts.colors?.ink ?? d.ink), dot: hex(opts.colors?.dot ?? d.dot) };
  const k = size / d.size;
  const px = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / k, v = y / k;
    let col = c.bg;
    if (u >= 8 && u < 40 && v >= 20 && v < 44 && (Math.floor(u / 4) + Math.floor(v / 4)) % 2 === 0) col = c.ink;
    if (Math.hypot(u - d.dotCx, v - d.dotCy) <= d.dotR) col = c.dot;
    const corner = opts.cornersClear && (u < 2 || u > d.size - 2) && (v < 2 || v > d.size - 2);
    px.set([...col, corner ? 0 : 255], (y * size + x) * 4);
  }
  return px;
}

// ---- R4 : exceptions nommées et étroites du tour RP (rapport-tests-recette-r.md §5, décision t152) ----
// foldRecetteRP : repli appliqué au HTML brut AVANT tout autre repli (revertZ, revertNamedExceptions*, foldRecetteY,
// pageContent) dans V7, Q2, Q3, S0 et T0 : (a) retire une fois le lien apple-touch-icon du <head> ; (b) déballe, dans
// les seuls <h1>, l'enveloppe anti-coupure d'un nom de NAMES_RP (« : » final admis) ; (c) ramène l'aria-label R5 du
// seul lien de langue à l'ancien libellé. rpIconFiles : les deux icônes admises par V7 si identiques à site/public et
// valides.
const TOUCH_LINK = '<link rel="apple-touch-icon" href="/apple-touch-icon.png"/>';
export function foldRecetteRP(html: string): string {
  const names = NAMES_RP();
  let out = html;
  const i = out.indexOf(TOUCH_LINK), head = out.indexOf('</head>');
  if (i >= 0 && i < head && out.indexOf(TOUCH_LINK, i + 1) < 0) out = out.slice(0, i) + out.slice(i + TOUCH_LINK.length);
  // R5 : seul l'aria-label du lien de langue, valeur exacte, sur un lien de langue au texte visible inchangé.
  out = out.replace(/(<a data-site-link="lang" href="[^"]*" hrefLang="(en|fr)" lang="\2" aria-label=")(EN, read in English|FR, lire en français)(">)(EN|FR)<\/a>/g, (m, a: string, l: string, label: string, b: string, text: string) => (l === 'en' && label === 'EN, read in English' && text === 'EN' ? `${a}Read in English${b}EN</a>` : l === 'fr' && label === 'FR, lire en français' && text === 'FR' ? `${a}Lire en français${b}FR</a>` : m));
  return out.replace(/(<h1\b[^>]*>)([\s\S]*?)(<\/h1>)/g, (m, a: string, b: string, c: string) => a + b.replace(/<span (?:class="tree-nowrap"|data-faq-nowrap="")>([^<]*)<\/span>/g, (w, t: string) => (names.includes(t.replace(/:$/, '')) ? t : w)) + c);
}
export function rpIconFiles(dir: string, pub: string): string[] {
  return [ICO, TOUCH].filter((f) => existsSync(join(dir, f)) && existsSync(join(pub, f)) && readFileSync(join(dir, f)).equals(readFileSync(join(pub, f))) && (f === ICO ? readIco(readFileSync(join(pub, f))).errors.length === 0 : readPng(readFileSync(join(pub, f))).errors.length === 0));
}
