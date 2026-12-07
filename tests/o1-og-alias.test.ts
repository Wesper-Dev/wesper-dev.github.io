// Contrat de l'alias /og.jpg (tmp/refonte-arbre/contrat-og-alias.md, O1 à O6 ; issue n° 3 du dépôt public).
// La refonte a remplacé l'ancienne image de partage /og.jpg par /og-arbre-fr.jpg et /og-arbre-en.jpg : l'adresse
// /og.jpg répondait 404 et les partages anciens avaient perdu leur vignette. L'alias la rétablit, pour les seuls
// anciens liens.
// - O1 : og.jpg à la racine de l'export (aperçu et public), servi en 200 par scripts/preview.mjs ;
// - O2 : og.jpg = og-arbre-en.jpg octet pour octet (la racine / est en anglais), JPEG 1200×630, < 300 000 octets ;
// - O3 : pas de dérive : l'alias est versionné dans site/public, égal à public/og-arbre-en.jpg, et le script qui
//   régénère og-arbre-en.jpg (scripts/share-image.mjs) le nomme, donc l'écrit aussi ;
// - O4 (garde-fou, vert avant et après) : aucune page, aucun og:image, twitter:image, JSON-LD, sitemap ni llms.txt ne
//   cite /og.jpg ;
// - O5 : check-export.py accepte l'export avec og.jpg, sans rien relâcher d'autre (témoins).
// Lecture retenue (O3) : « si og-arbre-en.jpg est régénérée, og.jpg l'est aussi » = le script de l'image écrit les deux ;
// une copie faite au build seulement (hors site/public) ne satisfait pas ce fichier : point à confirmer, voir
// tmp/refonte-arbre/rapport-tests-og-alias.md.
// O6 (budgets) n'a pas de test ici : aucun budget de la suite ne compte le poids total de public/ ni de l'export.
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import type { ChildProcess } from 'node:child_process';
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { extname, join } from 'node:path';
import { headMeta } from './helpers-2b.ts';
import { ALL_PAGES, NOT_FOUND, OWN_SHARE_IMAGE, filesUnder, imageSize, langOf, readRoute, rel, sha256 } from './helpers-4.ts';
import { ORIGIN, assertDistExists, checkScriptPath, childEnv, cleanupTempDirs, distDir, makeSandbox, modeFlags, runPython, siteDir } from './helpers.ts';

const ALIAS = 'og.jpg';
const EN = 'og-arbre-en.jpg';
const FR = 'og-arbre-fr.jpg';
const OWN = 'images/droit-de-retard-social.jpg';
const MAX_BYTES = 300000;
const PUBLIC = join(siteDir, 'public');

const running: ChildProcess[] = [];
after(async () => {
  for (const child of running.splice(0)) await stopChild(child);
  cleanupTempDirs();
});

// ---- O2 et O3 : l'alias comparé à l'image anglaise ----

// Écarts d'un alias par rapport à l'image anglaise (null = fichier absent). `where` nomme le dossier lu.
function aliasErrors(where: string, alias: Buffer | null, en: Buffer | null): string[] {
  if (!en) return [`${where}/${EN} absent : contrôle de l'alias impossible (Q6)`];
  if (!alias) return [`${where}/${ALIAS} absent (O1 : l'alias rétablit l'ancienne adresse de partage)`];
  const errors: string[] = [];
  if (sha256(alias) !== sha256(en)) errors.push(`${where}/${ALIAS} (${alias.length} octets, sha256 ${sha256(alias).slice(0, 12)}) ≠ ${where}/${EN} (${en.length} octets, sha256 ${sha256(en).slice(0, 12)}) : O2 et O3, l'alias doit être la copie exacte de l'image anglaise`);
  const size = imageSize(alias);
  if (!size || size.format !== 'jpeg') errors.push(`${where}/${ALIAS} : JPEG attendu, reçu ${size ? size.format : 'format illisible'} (O2)`);
  else if (size.width !== 1200 || size.height !== 630) errors.push(`${where}/${ALIAS} : ${size.width}×${size.height}, 1200×630 attendu (O2)`);
  if (alias.length >= MAX_BYTES) errors.push(`${where}/${ALIAS} : ${alias.length} octets, < ${MAX_BYTES} attendu (O2)`);
  return errors;
}
const readOrNull = (f: string): Buffer | null => (existsSync(f) ? readFileSync(f) : null);

test('O1, O2 : l\'export contient og.jpg à la racine, copie exacte de og-arbre-en.jpg (JPEG 1200×630, < 300 000 octets) et égale à site/public/og.jpg', () => {
  assertDistExists();
  const errors = aliasErrors('export', readOrNull(join(distDir, ALIAS)), readOrNull(join(distDir, EN)));
  const pub = readOrNull(join(PUBLIC, ALIAS));
  const exp = readOrNull(join(distDir, ALIAS));
  if (pub && exp && sha256(pub) !== sha256(exp)) errors.push(`site/public/${ALIAS} différent de l'export (le build doit copier le fichier versionné tel quel)`);
  assert.deepEqual(errors, [], `contrat alias /og.jpg, O1 et O2\n${errors.join('\n')}`);
});

test('O3 : site/public/og.jpg est versionné, copie exacte de site/public/og-arbre-en.jpg (pas de dérive)', () => {
  const errors = aliasErrors('site/public', readOrNull(join(PUBLIC, ALIAS)), readOrNull(join(PUBLIC, EN)));
  assert.deepEqual(errors, [], `contrat alias /og.jpg, O3\n${errors.join('\n')}`);
});

test('O3 : scripts/share-image.mjs, qui écrit og-arbre-en.jpg, nomme aussi og.jpg (régénérer l\'image anglaise régénère l\'alias)', () => {
  const src = readFileSync(join(siteDir, 'scripts', 'share-image.mjs'), 'utf8');
  assert.ok(src.includes(EN), `scripts/share-image.mjs ne nomme plus ${EN} : témoin cassé (Q6)`);
  assert.ok(/['"`]og\.jpg['"`]/.test(src), `contrat alias /og.jpg, O3 : scripts/share-image.mjs doit nommer « ${ALIAS} » en toutes lettres (chaîne entre guillemets) et l'écrire dans public/ avec ${EN}`);
});

test('O2, O3 (témoins) : l\'alias absent, égal à l\'image française, ou différent d\'un octet est refusé ; la copie exacte est admise', () => {
  const en = readFileSync(join(PUBLIC, EN));
  const fr = readFileSync(join(PUBLIC, FR));
  assert.deepEqual(aliasErrors('x', Buffer.from(en), en), [], 'copie exacte refusée');
  assert.match(aliasErrors('x', null, en).join('\n'), /absent/, 'alias absent non vu');
  assert.ok(aliasErrors('x', fr, en).length > 0, 'alias = image française non vu');
  const one = Buffer.from(en);
  one[one.length - 3] = (one[one.length - 3] as number) ^ 0xff;
  assert.ok(aliasErrors('x', one, en).some((e) => /copie exacte/.test(e)), 'un octet changé non vu');
  const big = Buffer.concat([en, Buffer.alloc(MAX_BYTES)]);
  assert.ok(aliasErrors('x', big, big).some((e) => /octets, </.test(e)), 'poids ≥ 300 000 non vu');
});

// ---- O1 : servi en 200 par le serveur d'aperçu ----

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
// Lance scripts/preview.mjs d'un bac à sable (copie de l'export testé, SITE_TEST_DIST compris) et attend son annonce.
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

test('O1 : le serveur d\'aperçu (scripts/preview.mjs) sert /og.jpg en 200, image/jpeg, mêmes octets que /og-arbre-en.jpg', async () => {
  assertDistExists();
  const { base, child } = await startPreview();
  try {
    // Témoin : l'image anglaise est servie, le banc fonctionne.
    const en = await fetch(base + '/' + EN, { signal: AbortSignal.timeout(3000) });
    assert.equal(en.status, 200, `/${EN} : ${en.status} (témoin du banc)`);
    const enBytes = Buffer.from(await en.arrayBuffer());
    const res = await fetch(base + '/' + ALIAS, { signal: AbortSignal.timeout(3000) });
    const body = Buffer.from(await res.arrayBuffer());
    assert.equal(res.status, 200, `contrat alias /og.jpg, O1 : GET /${ALIAS} → ${res.status} (${res.headers.get('content-type')}), 200 attendu`);
    assert.equal(res.headers.get('content-type'), 'image/jpeg', `O1 : /${ALIAS} servi en ${res.headers.get('content-type')}`);
    assert.equal(sha256(body), sha256(enBytes), `O2 : /${ALIAS} servi ≠ /${EN} servi`);
  } finally {
    await stopChild(child);
  }
});

// ---- O4 : aucune page ni métadonnée ne cite /og.jpg (garde-fou) ----

const TEXT_EXT = new Set(['.html', '.rsc', '.js', '.mjs', '.json', '.txt', '.xml', '.css', '.webmanifest', '.svg']);
// « og.jpg » comme nom de fichier : ni og-arbre-en.jpg, ni blog.jpg, ni droit-de-retard-social.jpg.
const ALIAS_CITED = /(?:^|[^\w.-])og\.jpg(?![\w-])/;
function aliasCitations(files: [string, string][]): string[] {
  return files.filter(([, text]) => ALIAS_CITED.test(text)).map(([name, text]) => {
    const m = ALIAS_CITED.exec(text) as RegExpExecArray;
    return `${name} cite /og.jpg : « …${text.slice(Math.max(0, m.index - 60), m.index + 20).replace(/\s+/g, ' ')}… »`;
  });
}

test('O4 (garde-fou) : aucun fichier texte de l\'export (pages, .rsc, JS, JSON-LD, sitemap.xml, llms.txt) ni de site/public ne cite /og.jpg', () => {
  assertDistExists();
  const texts = (root: string, label: string): [string, string][] =>
    filesUnder(root)
      .filter((f) => TEXT_EXT.has(extname(f)))
      .map((f): [string, string] => [`${label}${rel(root, f)}`, readFileSync(f, 'utf8')]);
  const files = [...texts(distDir, 'export'), ...texts(PUBLIC, 'site/public')];
  assert.ok(files.some(([n]) => n === 'export/sitemap.xml') && files.some(([n]) => n === 'export/llms.txt'), 'sitemap.xml ou llms.txt absent de l\'export : témoin cassé');
  const errors = aliasCitations(files);
  assert.deepEqual(errors, [], `contrat alias /og.jpg, O4 : l'alias sert seulement les anciens liens\n${errors.join('\n')}`);
});

test('O4 (garde-fou) : og:image et twitter:image des pages = og-arbre-<langue>.jpg (carte propre de droit-de-retard sur ses deux pages), jamais /og.jpg', () => {
  assertDistExists();
  const errors: string[] = [];
  for (const route of ALL_PAGES) {
    if (route === NOT_FOUND) continue;
    const html = readRoute(distDir, route);
    if (!html) {
      errors.push(`${route} : page absente de l'export`);
      continue;
    }
    const want = ORIGIN + '/' + (OWN_SHARE_IMAGE.includes(route) ? OWN : langOf(route) === 'fr' ? FR : EN);
    const m = headMeta(html).metas;
    for (const key of ['og:image', 'twitter:image']) {
      const got = m.get(key) ?? [];
      if (JSON.stringify(got) !== JSON.stringify([want])) errors.push(`${route} : ${key} ${JSON.stringify(got)}, [${JSON.stringify(want)}] attendu`);
    }
  }
  assert.deepEqual(errors, [], `contrat alias /og.jpg, O4\n${errors.join('\n')}`);
});

test('O4 (témoins) : /og.jpg cité dans un og:image, un JSON-LD, le sitemap ou llms.txt est vu ; og-arbre-en.jpg, blog.jpg et l\'image de droit-de-retard ne le sont pas', () => {
  const seen = (t: string): boolean => aliasCitations([['x', t]]).length > 0;
  assert.ok(seen(`<meta property="og:image" content="${ORIGIN}/og.jpg"/>`), 'og:image');
  assert.ok(seen(`<meta name="twitter:image" content="/og.jpg">`), 'twitter:image relatif');
  assert.ok(seen(`{"@type":"Person","image":"${ORIGIN}/og.jpg"}`), 'JSON-LD');
  assert.ok(seen(`<url><loc>${ORIGIN}/</loc><image:loc>${ORIGIN}/og.jpg</image:loc></url>`), 'sitemap');
  assert.ok(seen(`- [Image](${ORIGIN}/og.jpg)`), 'llms.txt');
  assert.ok(seen('og.jpg'), 'nom seul en début de texte');
  for (const t of [`${ORIGIN}/og-arbre-en.jpg`, `${ORIGIN}/og-arbre-fr.jpg`, '/blog.jpg', `${ORIGIN}/${OWN}`, '/og.jpgx', '/og.jpg-old', '/catalog.jpg']) assert.ok(!seen(t), `faux positif : ${t}`);
});

// ---- O5 : check-export.py admet og.jpg sans rien relâcher ----

interface Report { mode: unknown; routes: unknown; errors: string[] }
function report(stdout: string): Report {
  try {
    return JSON.parse(stdout) as Report;
  } catch {
    throw new Error(`check-export.py : rapport JSON illisible : ${stdout.slice(0, 300)}`);
  }
}

test('O5 : l\'export contient og.jpg et check-export.py (npm run check) l\'accepte sans erreur', () => {
  assertDistExists();
  assert.ok(existsSync(join(distDir, EN)), `${EN} absent de l'export : témoin cassé`);
  assert.ok(existsSync(join(distDir, ALIAS)), `contrat alias /og.jpg, O1 et O5 : ${ALIAS} absent de l'export`);
  const r = runPython([checkScriptPath, ...modeFlags(distDir), '--dist', distDir]);
  const rep = report(r.stdout);
  assert.deepEqual(rep.errors, [], `contrat alias /og.jpg, O5 : check-export.py refuse l'export\n${rep.errors.join('\n')}`);
  assert.equal(r.status, 0);
});

test('O5 (garde-fou) : sur une copie de l\'export où og.jpg est présent, check-export.py ne relève rien ; il relève toujours une image de partage absente ou qui n\'est pas une image', () => {
  const box = makeSandbox();
  const alias = join(box.artifact, ALIAS);
  if (!existsSync(alias)) copyFileSync(join(box.artifact, EN), alias);
  const flags = modeFlags(box.artifact);
  const clean = report(box.checkRun(flags).stdout);
  assert.deepEqual(clean.errors, [], `O5 : og.jpg à la racine refusé par check-export.py\n${clean.errors.join('\n')}`);
  // Témoins : rien d'autre n'est relâché.
  const en = join(box.artifact, 'index.html');
  const fr = join(box.artifact, 'fr', 'index.html');
  const enHtml = readFileSync(en, 'utf8');
  const frHtml = readFileSync(fr, 'utf8');
  assert.ok(enHtml.includes(`${ORIGIN}/${EN}`) && frHtml.includes(`${ORIGIN}/${FR}`), 'images de partage des accueils introuvables : témoin cassé');
  writeFileSync(en, enHtml.split(`${ORIGIN}/${EN}`).join(`${ORIGIN}/og-absent.jpg`));
  writeFileSync(fr, frHtml.split(`${ORIGIN}/${FR}`).join(`${ORIGIN}/llms.txt`));
  const muts = report(box.checkRun(flags).stdout).errors;
  assert.ok(muts.some((e) => e.includes('missing image') && e.includes('og-absent.jpg')), `image de partage absente non relevée : ${JSON.stringify(muts)}`);
  assert.ok(muts.some((e) => e.includes('llms.txt is a .txt file')), `image de partage qui n'est pas une image non relevée : ${JSON.stringify(muts)}`);
});
