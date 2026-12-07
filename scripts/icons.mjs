// Icons derived from public/favicon.svg (recette R2), for the clients that never read an SVG icon:
// - 'favicon.ico': PNG frames of 16, 32 and 48 px, transparent corners as in the SVG;
// - 'apple-touch-icon.png': 180 × 180, opaque (iOS fills transparency with black, so the rounded corners of the SVG are
//   filled with its own background colour and iOS applies its own mask).
// Same drawing: 'favicon.svg' is rasterised as is by Chromium (Playwright), nothing is redrawn by hand.
// Usage, from site/: node scripts/icons.mjs [--out <dir>] (default: public/). Run again after any change of the SVG.
// Playwright is not a dependency of the site: it is looked up as in share-image.mjs (LOT4_OUTILS, NODE_PATH, then
// ../tmp/refonte-arbre/outils/node_modules).
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { delimiter, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const site = fileURLToPath(new URL('..', import.meta.url));
const at = process.argv.indexOf('--out');
if (at > 0 && !process.argv[at + 1]) throw new Error('--out needs a directory');
const out = resolve(at > 0 ? process.argv[at + 1] : join(site, 'public'));
const svg = readFileSync(join(site, 'public', 'favicon.svg'), 'utf8');
// Background of the icon: fill of its first <rect> (the rounded square).
const background = /<rect\b[^>]*\bfill="(#[0-9a-fA-F]{6})"/.exec(svg)?.[1];
if (!background) throw new Error('favicon.svg: no <rect fill="#rrggbb"> background found');
const ICO_SIZES = [16, 32, 48];
const TOUCH_SIZE = 180;

function findPlaywright() {
  const dirs = [process.env.LOT4_OUTILS, ...(process.env.NODE_PATH ?? '').split(delimiter), join(site, '..', 'tmp', 'refonte-arbre', 'outils', 'node_modules'), join(site, 'node_modules')].filter(Boolean);
  const f = dirs.map((d) => join(d, 'playwright', 'index.mjs')).find(existsSync);
  if (!f) throw new Error(`Playwright not found in ${dirs.join(', ')}`);
  return f;
}
// Newest Chromium of the Playwright cache, when the one Playwright expects is missing.
function cachedChromium() {
  const cache = process.env.PLAYWRIGHT_BROWSERS_PATH ?? (process.platform === 'darwin' ? join(homedir(), 'Library', 'Caches', 'ms-playwright') : join(homedir(), '.cache', 'ms-playwright'));
  if (!existsSync(cache)) return undefined;
  const dirs = readdirSync(cache).filter((d) => /^chromium-\d+$/.test(d)).sort((a, b) => Number(b.split('-')[1]) - Number(a.split('-')[1]));
  const exes = dirs.flatMap((d) => [
    join(cache, d, 'chrome-mac-arm64', 'Google Chrome for Testing.app', 'Contents', 'MacOS', 'Google Chrome for Testing'),
    join(cache, d, 'chrome-mac', 'Google Chrome for Testing.app', 'Contents', 'MacOS', 'Google Chrome for Testing'),
    join(cache, d, 'chrome-linux64', 'chrome'),
    join(cache, d, 'chrome-linux', 'chrome'),
  ]);
  return exes.find(existsSync);
}

const { chromium } = await import(pathToFileURL(findPlaywright()).href);
let browser;
try {
  browser = await chromium.launch();
} catch (e) {
  const executablePath = cachedChromium();
  if (!executablePath) throw e;
  browser = await chromium.launch({ executablePath });
}
const pngs = new Map();
try {
  const page = await browser.newPage();
  // PNG of the SVG drawn on a size × size canvas, over `fill` when given (else transparent).
  const render = async (size, fill) => {
    const b64 = await page.evaluate(async ([svg, size, fill]) => {
      const img = new Image();
      img.src = 'data:image/svg+xml;base64,' + btoa(svg);
      await img.decode();
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = size;
      const g = canvas.getContext('2d');
      if (fill) {
        g.fillStyle = fill;
        g.fillRect(0, 0, size, size);
      }
      g.drawImage(img, 0, 0, size, size);
      return canvas.toDataURL('image/png').split(',')[1];
    }, [svg, size, fill]);
    return Buffer.from(b64, 'base64');
  };
  for (const s of ICO_SIZES) pngs.set(s, await render(s, null));
  pngs.set(TOUCH_SIZE, await render(TOUCH_SIZE, background));
} finally {
  await browser.close();
}

// ICO container (ICONDIR + one ICONDIRENTRY per frame), each frame a PNG: 6 + 16 × n header bytes, then the images.
const frames = ICO_SIZES.map((s) => [s, pngs.get(s)]);
const header = Buffer.alloc(6 + 16 * frames.length);
header.writeUInt16LE(0, 0); // reserved
header.writeUInt16LE(1, 2); // type: icon
header.writeUInt16LE(frames.length, 4);
let offset = header.length;
frames.forEach(([size, png], k) => {
  const e = 6 + 16 * k;
  header.writeUInt8(size, e); // width (256 would be 0)
  header.writeUInt8(size, e + 1); // height
  header.writeUInt16LE(1, e + 4); // colour planes
  header.writeUInt16LE(32, e + 6); // bits per pixel
  header.writeUInt32LE(png.length, e + 8);
  header.writeUInt32LE(offset, e + 12);
  offset += png.length;
});
mkdirSync(out, { recursive: true });
writeFileSync(join(out, 'favicon.ico'), Buffer.concat([header, ...frames.map(([, png]) => png)]));
writeFileSync(join(out, 'apple-touch-icon.png'), pngs.get(TOUCH_SIZE));
console.log(`wrote ${join(out, 'favicon.ico')} (${ICO_SIZES.join(', ')} px) and ${join(out, 'apple-touch-icon.png')} (${TOUCH_SIZE} px)`);
