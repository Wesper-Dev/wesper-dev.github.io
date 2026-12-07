// Tour RP, R2 (tmp/refonte-arbre/contrat-recette-publique-r.md ; défaut D2 de la recette du site public, 7/12/2026) :
// /favicon.ico et /apple-touch-icon.png répondent 200 dans l'export (aperçu et public). favicon.ico : ICO valide, au
// moins une image ≥ 32×32 ; apple-touch-icon.png : PNG 180×180 opaque. Tous deux du même dessin que public/favicon.svg,
// produits par un script versionné et reproductible, versionnés dans site/public. Les pages gardent
// <link rel="icon" href="/favicon.svg"> ; <link rel="apple-touch-icon" href="/apple-touch-icon.png"> est ajouté sur
// les 21 pages.
// Formats lus dans les en-têtes, sans bibliothèque : répertoire ICO, segments et CRC du PNG, pixels décodés (zlib et
// filtres) pour l'opacité et le dessin (fond, encre du texte, pastille : couleurs et position lues dans favicon.svg).
// Rendu comparé au SVG dans un navigateur, et script rejoué deux fois : tmp/refonte-arbre/verif-8/verif.mjs (R2).
// Interface : un fichier de site/scripts/ nomme 'favicon.svg', 'favicon.ico' et 'apple-touch-icon.png' et accepte
// --out <dossier> (défaut public/) ; le nom du script est libre.
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import type { ChildProcess } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { join } from 'node:path';
import { ALL_PAGES, pageFile, readRoute, sha256 } from './helpers-4.ts';
import { ICO, PUBLIC_DIR, SVG, TOUCH, decodeIcoEntry, decodePng, drawingErrors, encodeIco, encodePng, iconLinkErrors, readIco, readPng, svgDrawing, synthDrawing } from './helpers-rp.ts';
import type { SvgDrawing } from './helpers-rp.ts';
import { assertDistExists, checkScriptPath, childEnv, cleanupTempDirs, distDir, makeSandbox, modeFlags, runPython, siteDir } from './helpers.ts';

const running: ChildProcess[] = [];
after(async () => {
  for (const child of running.splice(0)) await stopChild(child);
  cleanupTempDirs();
});
const readOrNull = (f: string): Buffer | null => (existsSync(f) ? readFileSync(f) : null);
const drawing = (): SvgDrawing => {
  const d = svgDrawing(readFileSync(join(PUBLIC_DIR, SVG), 'utf8'));
  if (!d) throw new Error('public/favicon.svg illisible (fond, texte ou pastille introuvable) : témoin cassé');
  return d;
};

// Écarts de format d'un favicon.ico (null = absent).
function icoErrors(where: string, b: Buffer | null): string[] {
  if (!b) return [`${where}/${ICO} absent (R2, D2 : le lecteur PDF demande /favicon.ico)`];
  const { entries, errors } = readIco(b);
  const out = errors.map((e) => `${where}/${ICO} : ${e}`);
  for (const e of entries) out.push(...e.errors.map((x) => `${where}/${ICO} : ${x}`));
  if (!entries.some((e) => e.width >= 32 && e.height >= 32 && !e.errors.length)) out.push(`${where}/${ICO} : aucune image valide d'au moins 32×32 (${entries.map((e) => `${e.width}×${e.height}`).join(', ') || 'aucune'})`);
  return out;
}
// Écarts de format d'un apple-touch-icon.png (null = absent).
function touchErrors(where: string, b: Buffer | null): string[] {
  if (!b) return [`${where}/${TOUCH} absent (R2 : icône de l'écran d'accueil)`];
  const p = readPng(b);
  const out = p.errors.map((e) => `${where}/${TOUCH} : ${e}`);
  if (p.width !== 180 || p.height !== 180) out.push(`${where}/${TOUCH} : ${p.width}×${p.height}, 180×180 attendu`);
  const img = decodePng(b);
  if (!img) out.push(`${where}/${TOUCH} : pixels illisibles (PNG 8 bits non entrelacé attendu ; type ${p.colorType}, ${p.bitDepth} bits, entrelacement ${p.interlace})`);
  return out;
}
// Écarts de dessin : l'icône de l'écran d'accueil (opaque) et la plus grande image décodable du favicon.ico.
function drawingIssues(where: string, ico: Buffer | null, touch: Buffer | null, d: SvgDrawing): string[] {
  const out: string[] = [];
  const t = touch ? decodePng(touch) : null;
  if (!t) out.push(`${where}/${TOUCH} : absent ou illisible, dessin non vérifiable`);
  else out.push(...drawingErrors(`${where}/${TOUCH}`, t, d, { opaque: true }));
  const entries = ico ? readIco(ico).entries.filter((e) => !e.errors.length && e.width >= 32).sort((a, b) => b.width - a.width) : [];
  const img = entries.map(decodeIcoEntry).find((x) => x);
  if (!img) out.push(`${where}/${ICO} : aucune image ≥ 32×32 décodable (PNG embarqué ou DIB 32 bits), dessin non vérifiable`);
  else out.push(...drawingErrors(`${where}/${ICO} (${img.width}×${img.height})`, img, d, { opaque: false }));
  return out;
}

test('R2 : site/public/favicon.ico est un ICO valide (au moins une image ≥ 32×32) et site/public/apple-touch-icon.png un PNG 180×180 lisible, versionnés', () => {
  const errors = [...icoErrors('site/public', readOrNull(join(PUBLIC_DIR, ICO))), ...touchErrors('site/public', readOrNull(join(PUBLIC_DIR, TOUCH)))];
  assert.deepEqual(errors, [], `contrat recette publique, R2 (D2)\n${errors.join('\n')}`);
});

test('R2 : l\'export contient /favicon.ico et /apple-touch-icon.png à la racine, identiques à l\'octet à site/public', () => {
  assertDistExists();
  const errors: string[] = [];
  for (const f of [ICO, TOUCH]) {
    const exp = readOrNull(join(distDir, f));
    const pub = readOrNull(join(PUBLIC_DIR, f));
    if (!exp) errors.push(`export/${f} absent (R2 : /${f} doit répondre 200)`);
    else if (!pub) errors.push(`site/public/${f} absent alors que l'export l'a (R2 : versionné dans public/)`);
    else if (sha256(exp) !== sha256(pub)) errors.push(`export/${f} ≠ site/public/${f} (le build doit copier le fichier versionné tel quel)`);
  }
  assert.deepEqual(errors, [], `contrat recette publique, R2\n${errors.join('\n')}`);
});

test('R2 : même dessin que favicon.svg : apple-touch-icon.png opaque en chaque pixel (coins arrondis remplis), fond, encre du texte et pastille aux couleurs et à la place du SVG ; idem pour la plus grande image de favicon.ico', () => {
  const errors = drawingIssues('site/public', readOrNull(join(PUBLIC_DIR, ICO)), readOrNull(join(PUBLIC_DIR, TOUCH)), drawing());
  assert.deepEqual(errors, [], `contrat recette publique, R2\n${errors.join('\n')}`);
});

test('R2 : un script versionné de site/scripts/ produit les deux icônes depuis favicon.svg : il nomme \'favicon.svg\', \'favicon.ico\' et \'apple-touch-icon.png\' et accepte --out', () => {
  const dir = join(siteDir, 'scripts');
  const found = readdirSync(dir).filter((f) => /\.(?:mjs|js|ts|py)$/.test(f)).filter((f) => {
    const src = readFileSync(join(dir, f), 'utf8');
    return [SVG, ICO, TOUCH].every((n) => new RegExp(`['"\`/]${n.replace(/\./g, '\\.')}['"\`]`).test(src)) && src.includes('--out');
  });
  assert.equal(found.length, 1, `contrat recette publique, R2 : ${found.length} script(s) de site/scripts/ nomment ${SVG}, ${ICO} et ${TOUCH} (entre guillemets) et acceptent --out ; un attendu (${found.join(', ')})`);
});

test('R2 (garde-fou) : les 21 pages exportées gardent un seul <link rel="icon" href="/favicon.svg"> dans le <head>', () => {
  assertDistExists();
  const errors = ALL_PAGES.flatMap((r) => iconLinkErrors(r, readRoute(distDir, r) ?? '').keep);
  assert.deepEqual(errors, [], errors.join('\n'));
});

test('R2 : les 21 pages exportées ont, une fois, <link rel="apple-touch-icon" href="/apple-touch-icon.png"> dans le <head> (sizes="180x180" admis), sans autre lien d\'icône ni manifeste', () => {
  assertDistExists();
  const errors: string[] = [];
  for (const r of ALL_PAGES) {
    const html = readRoute(distDir, r);
    if (!html) errors.push(`${r} : page absente (${pageFile(distDir, r)})`);
    else errors.push(...iconLinkErrors(r, html).touch);
  }
  assert.deepEqual(errors, [], `contrat recette publique, R2\n${errors.join('\n')}`);
});

// ---- Servi par le serveur d'aperçu ----

function freePort(): Promise<number> {
  return new Promise((ok, ko) => {
    const server = createServer();
    server.once('error', ko);
    server.listen(0, '127.0.0.1', () => {
      const a = server.address();
      const port = typeof a === 'object' && a !== null ? a.port : 0;
      server.close(() => ok(port));
    });
  });
}
function stopChild(child: ChildProcess): Promise<void> {
  if (child.exitCode !== null || child.signalCode !== null) return Promise.resolve();
  return new Promise((done) => {
    const timer = setTimeout(() => child.kill('SIGKILL'), 2000);
    child.once('exit', () => {
      clearTimeout(timer);
      done();
    });
    child.kill('SIGTERM');
  });
}
async function startPreview(): Promise<{ base: string; child: ChildProcess }> {
  const box = makeSandbox();
  let port = await freePort();
  if (port === 4173) port = await freePort(); // 4173 : serveur d'aperçu d'Arnaud, jamais pris
  const child = spawn(process.execPath, [join(box.root, 'scripts', 'preview.mjs'), '--port', String(port)], { cwd: box.root, env: childEnv(), stdio: ['ignore', 'pipe', 'pipe'] });
  running.push(child);
  let out = '';
  child.stdout?.setEncoding('utf8');
  child.stdout?.on('data', (d: string) => {
    out += d;
  });
  const deadline = Date.now() + 5000;
  while (!out.includes('\n') && child.exitCode === null && Date.now() < deadline) await new Promise((r) => setTimeout(r, 50));
  if (!out.includes('\n')) throw new Error(`preview.mjs n'a rien annoncé (sortie « ${out} ») : erreur du banc, pas du contrat`);
  return { base: `http://127.0.0.1:${port}`, child };
}

test('R2 : le serveur d\'aperçu (scripts/preview.mjs) sert /favicon.ico et /apple-touch-icon.png en 200, octets de l\'export ; le PNG en image/png', async (t) => {
  assertDistExists();
  const { base, child } = await startPreview();
  try {
    const svg = await fetch(base + '/' + SVG, { signal: AbortSignal.timeout(3000) });
    assert.equal(svg.status, 200, `/${SVG} : ${svg.status} (témoin du banc)`);
    const errors: string[] = [];
    for (const f of [ICO, TOUCH]) {
      const res = await fetch(base + '/' + f, { signal: AbortSignal.timeout(3000) });
      const body = Buffer.from(await res.arrayBuffer());
      const type = res.headers.get('content-type');
      t.diagnostic(`/${f} : ${res.status} ${type} ${body.length} octets`);
      if (res.status !== 200) errors.push(`GET /${f} → ${res.status} (${type}), 200 attendu (R2, D2)`);
      else if (!existsSync(join(distDir, f)) || sha256(body) !== sha256(readFileSync(join(distDir, f)))) errors.push(`/${f} servi ≠ export/${f}`);
      if (res.status === 200 && f === TOUCH && type !== 'image/png') errors.push(`/${f} servi en ${type}, image/png attendu`);
    }
    assert.deepEqual(errors, [], `contrat recette publique, R2\n${errors.join('\n')}`);
  } finally {
    await stopChild(child);
  }
});

// ---- check-export.py ----

interface Report { errors: string[] }
const report = (stdout: string): Report => {
  try {
    return JSON.parse(stdout) as Report;
  } catch {
    throw new Error(`check-export.py : rapport JSON illisible : ${stdout.slice(0, 300)}`);
  }
};

test('R2 : l\'export contient les deux icônes et check-export.py (mode du robots.txt) l\'accepte sans erreur', () => {
  assertDistExists();
  const missing = [ICO, TOUCH].filter((f) => !existsSync(join(distDir, f)));
  assert.deepEqual(missing, [], `contrat recette publique, R2 : absents de l'export : ${missing.join(', ')}`);
  const rep = report(runPython([checkScriptPath, ...modeFlags(distDir), '--dist', distDir]).stdout);
  assert.deepEqual(rep.errors, [], `check-export.py refuse l'export\n${rep.errors.join('\n')}`);
});

test('R2 (garde-fou) : sur une copie de l\'export avec deux icônes synthétiques et le lien apple-touch-icon sur chaque page, check-export.py ne relève rien (témoin : il relève toujours une image de partage absente)', () => {
  const box = makeSandbox();
  const d = drawing();
  writeFileSync(join(box.artifact, TOUCH), encodePng(180, 180, synthDrawing(d, 180)));
  writeFileSync(join(box.artifact, ICO), encodeIco([{ size: 32, png: encodePng(32, 32, synthDrawing(d, 32)) }]));
  const link = '<link rel="apple-touch-icon" href="/apple-touch-icon.png"/>';
  const pages = (dir: string): string[] => readdirSync(dir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile() && e.name.endsWith('.html')).map((e) => join(e.parentPath, e.name));
  let n = 0;
  for (const f of pages(box.artifact)) {
    const html = readFileSync(f, 'utf8');
    if (!html.includes('<link rel="icon" href="/favicon.svg"/>')) continue;
    writeFileSync(f, html.replace('<link rel="icon" href="/favicon.svg"/>', `<link rel="icon" href="/favicon.svg"/>${link}`));
    n++;
  }
  assert.ok(n >= 21, `${n} pages modifiées : témoin cassé`);
  const flags = modeFlags(box.artifact);
  const clean = report(box.checkRun(flags).stdout);
  assert.deepEqual(clean.errors, [], `R2 : check-export.py refuse les icônes ou le lien apple-touch-icon\n${clean.errors.join('\n')}`);
  // Témoin : check-export.py a bien lu la copie (une image de partage absente est toujours relevée).
  const fr = join(box.artifact, 'fr', 'index.html');
  writeFileSync(fr, readFileSync(fr, 'utf8').split('/og-arbre-fr.jpg').join('/og-absent.jpg'));
  const muts = report(box.checkRun(flags).stdout).errors;
  assert.ok(muts.some((e) => e.includes('og-absent.jpg')), `image de partage absente non relevée : témoin cassé ${JSON.stringify(muts)}`);
});

// ---- Témoins des lectures de format et de dessin ----

test('R2 (témoins) : ICO et PNG synthétiques fidèles admis ; ICO 16×16 seul, ICO tronqué, PNG 192×192, PNG au CRC faux, JPEG renommé, coins transparents, couleurs du dessin changées, pastille absente : refusés', () => {
  const d = drawing();
  const png180 = encodePng(180, 180, synthDrawing(d, 180));
  const ico = encodeIco([{ size: 16, png: encodePng(16, 16, synthDrawing(d, 16)) }, { size: 32, png: encodePng(32, 32, synthDrawing(d, 32)) }]);
  assert.deepEqual(icoErrors('x', ico), [], 'ICO 16 + 32 refusé');
  assert.deepEqual(touchErrors('x', png180), [], 'PNG 180 refusé');
  assert.deepEqual(drawingIssues('x', ico, png180, d), [], 'dessin fidèle refusé');
  assert.ok(icoErrors('x', encodeIco([{ size: 16, png: encodePng(16, 16, synthDrawing(d, 16)) }])).some((e) => /32×32/.test(e)), 'ICO 16×16 seul admis');
  assert.ok(icoErrors('x', ico.subarray(0, ico.length - 40)).length > 0, 'ICO tronqué admis');
  assert.ok(icoErrors('x', null).length > 0 && touchErrors('x', null).length > 0, 'absence admise');
  assert.ok(touchErrors('x', encodePng(192, 192, synthDrawing(d, 192))).some((e) => /180×180/.test(e)), 'PNG 192 admis');
  const bad = Buffer.from(png180);
  bad[20] = (bad[20] as number) ^ 1;
  assert.ok(touchErrors('x', bad).some((e) => /CRC/.test(e)), 'CRC faux admis');
  const jpeg = readFileSync(join(PUBLIC_DIR, 'og-arbre-en.jpg'));
  assert.ok(touchErrors('x', jpeg).some((e) => /signature/.test(e)), 'JPEG renommé admis');
  assert.ok(drawingIssues('x', ico, encodePng(180, 180, synthDrawing(d, 180, { cornersClear: true })), d).some((e) => /non opaques/.test(e)), 'coins transparents admis');
  assert.ok(drawingIssues('x', ico, encodePng(180, 180, synthDrawing(d, 180, { colors: { bg: '#1d1d1b' } })), d).some((e) => /fond/.test(e)), 'fond sombre admis');
  assert.ok(drawingIssues('x', ico, encodePng(180, 180, synthDrawing(d, 180, { colors: { dot: d.bg } })), d).some((e) => /pastille/.test(e)), 'pastille absente admise');
  assert.ok(drawingIssues('x', ico, encodePng(180, 180, synthDrawing(d, 180, { colors: { ink: d.bg } })), d).some((e) => /encre/.test(e)), 'texte absent admis');
  assert.ok(drawingIssues('x', encodeIco([{ size: 32, png: encodePng(32, 32, synthDrawing(d, 32, { colors: { dot: '#0000ff' } })) }]), png180, d).some((e) => /favicon\.ico/.test(e)), 'ICO d\'un autre dessin admis');
  // ICO à image DIB 32 bits (forme classique) : lu et décodé.
  const w = 32, dib = Buffer.alloc(40 + w * w * 4 + w * 4);
  dib.writeUInt32LE(40, 0);
  dib.writeInt32LE(w, 4);
  dib.writeInt32LE(2 * w, 8);
  dib.writeUInt16LE(1, 12);
  dib.writeUInt16LE(32, 14);
  const px = synthDrawing(d, w);
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
    const s = (y * w + x) * 4, o = 40 + ((w - 1 - y) * w + x) * 4;
    dib.set([px[s + 2] as number, px[s + 1] as number, px[s] as number, px[s + 3] as number], o);
  }
  const head = Buffer.alloc(22);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(1, 4);
  head[6] = w;
  head[7] = w;
  head.writeUInt16LE(32, 12);
  head.writeUInt32LE(dib.length, 14);
  head.writeUInt32LE(22, 18);
  const bmpIco = Buffer.concat([head, dib]);
  assert.deepEqual(icoErrors('x', bmpIco), [], 'ICO DIB 32 bits refusé');
  assert.deepEqual(drawingIssues('x', bmpIco, png180, d), [], 'dessin d\'un ICO DIB refusé');
});

test('R2 (témoins) : liens d\'icône : SVG seul gardé, apple-touch-icon exact admis ; second lien icon, apple-touch-icon vers un autre fichier, précomposé, doublé, attribut ajouté, manifeste : refusés', () => {
  const page = (head: string): string => `<html><head><meta charset="utf-8"/>${head}</head><body><h1>x</h1></body></html>`;
  const svg = '<link rel="icon" href="/favicon.svg"/>';
  const touch = '<link rel="apple-touch-icon" href="/apple-touch-icon.png"/>';
  assert.deepEqual(iconLinkErrors('/', page(svg + touch)), { keep: [], touch: [] });
  assert.deepEqual(iconLinkErrors('/', page(svg + '<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png"/>')).touch, []);
  assert.ok(iconLinkErrors('/', page(svg)).touch.length > 0, 'sans apple-touch-icon admis');
  assert.ok(iconLinkErrors('/', page(touch)).keep.length > 0, 'sans lien SVG admis');
  assert.ok(iconLinkErrors('/', page(svg + '<link rel="icon" href="/favicon.ico"/>' + touch)).keep.length > 0, 'second lien icon admis');
  assert.ok(iconLinkErrors('/', page(svg + '<link rel="apple-touch-icon" href="/icon-180.png"/>')).touch.length > 0, 'autre fichier admis');
  assert.ok(iconLinkErrors('/', page(svg + '<link rel="apple-touch-icon-precomposed" href="/apple-touch-icon.png"/>')).touch.length > 0, 'précomposé admis');
  assert.ok(iconLinkErrors('/', page(svg + touch + touch)).touch.length > 0, 'doublé admis');
  assert.ok(iconLinkErrors('/', page(svg + '<link rel="apple-touch-icon" href="/apple-touch-icon.png" media="x"/>')).touch.length > 0, 'attribut ajouté admis');
  assert.ok(iconLinkErrors('/', page(svg + touch + '<link rel="manifest" href="/site.webmanifest"/>')).touch.length > 0, 'manifeste admis');
  assert.ok(iconLinkErrors('/', `<html><head>${svg}</head><body>${touch}</body></html>`).touch.length > 0, 'lien hors du <head> admis');
});
