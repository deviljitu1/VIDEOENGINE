#!/usr/bin/env node
/* Render image posts: screenshot every `.slide` in an HTML file to PNG, and
 * (for carousels) assemble the PNGs into one PDF for LinkedIn.
 *
 * Adapted from TheCraigHewitt/skills (cowork/carousels/scripts/render.mjs, MIT).
 * Changes: Playwright instead of Puppeteer, any canvas size, optional PDF,
 * a contact sheet, and text-size / overflow checks. No brand is built in.
 *
 * Usage:
 *   node render.mjs --slides <piece>/slides.html --out <piece>/publish
 *        [--w 1080 --h 1350] [--pdf] [--jpg] [--min-font 28]
 *
 * Produces:
 *   <out>/slide-01.png … slide-NN.png   (one per .slide, at --w × --h)
 *   <out>/carousel.pdf                  (with --pdf, one slide per page)
 *   <out>/sheet.png                     (contact sheet of every slide)
 * Exit code 1 when a check fails (text smaller than --min-font, or text
 * outside its slide). Fix the HTML and run it again.
 */

import { mkdir, writeFile, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';

const argv = process.argv;
const arg = (n, d) => { const i = argv.indexOf(`--${n}`); return i !== -1 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : d; };
const flag = (n) => argv.includes(`--${n}`);

const slidesPath = arg('slides');
const outDir = arg('out');
const W = Number(arg('w', 1080));
const H = Number(arg('h', 1350));
const MIN_FONT = Number(arg('min-font', Math.round(28 * W / 1080)));
const ext = flag('jpg') ? 'jpg' : 'png';

if (!slidesPath || !outDir) { console.error('Usage: node render.mjs --slides <slides.html> --out <dir> [--w 1080 --h 1350] [--pdf] [--jpg]'); process.exit(1); }
if (!existsSync(slidesPath)) { console.error(`Not found: ${slidesPath}`); process.exit(1); }

async function launch() {
  const tries = [{}, { channel: 'msedge' }, { channel: 'chrome' }];
  let last;
  for (const t of tries) { try { return await chromium.launch({ headless: true, ...t }); } catch (e) { last = e; } }
  console.error('No browser found. Run: npx playwright install chromium\n' + last.message);
  process.exit(1);
}

const browser = await launch();
await mkdir(outDir, { recursive: true });
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
await page.goto(pathToFileURL(resolve(slidesPath)).href, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);

const slides = await page.$$('.slide');
if (!slides.length) { console.error('No .slide elements found'); await browser.close(); process.exit(1); }

/* Checks: tiny text and text that spills outside its slide. */
const problems = await page.evaluate((minFont) => {
  const out = [];
  document.querySelectorAll('.slide').forEach((s, i) => {
    const box = s.getBoundingClientRect();
    s.querySelectorAll('*').forEach((el) => {
      const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (!own) return;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') return;
      const fs = parseFloat(cs.fontSize);
      const txt = el.textContent.trim().slice(0, 40);
      if (fs < minFont && !el.closest('[data-allow-small]')) out.push(`slide ${i + 1}: text ${fs}px < ${minFont}px: "${txt}"`);
      const r = el.getBoundingClientRect();
      if (r.width && (r.left < box.left - 1 || r.right > box.right + 1 || r.top < box.top - 1 || r.bottom > box.bottom + 1)) out.push(`slide ${i + 1}: text outside the slide: "${txt}"`);
    });
  });
  return out;
}, MIN_FONT);

const files = [];
for (let i = 0; i < slides.length; i++) {
  const n = String(i + 1).padStart(2, '0');
  const file = join(outDir, `slide-${n}.${ext}`);
  await slides[i].screenshot({ path: file, type: ext === 'jpg' ? 'jpeg' : 'png', quality: ext === 'jpg' ? 92 : undefined });
  files.push(resolve(file));
  console.log(`  slide-${n}.${ext}`);
}

/* Contact sheet: every slide side by side at 1/4 size. */
const cols = Math.min(files.length, 5), rows = Math.ceil(files.length / cols);
const tw = Math.round(W / 4), th = Math.round(H / 4), gap = 12;
const sheetHtml = `<!DOCTYPE html><html><body style="margin:0;background:#222;padding:${gap}px;display:grid;grid-template-columns:repeat(${cols},${tw}px);gap:${gap}px">${files.map((p) => `<img src="${pathToFileURL(p).href}" style="width:${tw}px;height:${th}px;display:block">`).join('')}</body></html>`;
const sheetSrc = join(outDir, '.sheet.html');
await writeFile(sheetSrc, sheetHtml);
const sp = await browser.newPage({ viewport: { width: cols * (tw + gap) + gap, height: rows * (th + gap) + gap } });
await sp.goto(pathToFileURL(resolve(sheetSrc)).href, { waitUntil: 'networkidle' });
await sp.screenshot({ path: join(outDir, 'sheet.png'), fullPage: true });
await rm(sheetSrc, { force: true });

if (flag('pdf')) {
  const pdfHtml = `<!DOCTYPE html><html><head><style>@page{size:${W}px ${H}px;margin:0}html,body{margin:0}.p{width:${W}px;height:${H}px;page-break-after:always}.p:last-child{page-break-after:auto}img{width:${W}px;height:${H}px;display:block}</style></head><body>${files.map((p) => `<div class="p"><img src="${pathToFileURL(p).href}"></div>`).join('')}</body></html>`;
  const src = join(outDir, '.pdf.html');
  await writeFile(src, pdfHtml);
  const pp = await browser.newPage();
  await pp.goto(pathToFileURL(resolve(src)).href, { waitUntil: 'networkidle' });
  await pp.pdf({ path: join(outDir, 'carousel.pdf'), width: `${W}px`, height: `${H}px`, printBackground: true });
  await rm(src, { force: true });
  console.log('  carousel.pdf');
}

await browser.close();
console.log(`Done: ${files.length} slides + sheet.png in ${outDir}`);
if (problems.length) { console.log('\nCHECKS FAILED:'); problems.forEach((p) => console.log('  ✗ ' + p)); process.exit(1); }
console.log('Checks passed (text size, text inside slide).');
