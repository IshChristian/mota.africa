// Legal pages (legal/): built from scripts/build-legal.cjs, linked from every page, with real company details.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const ROOT = path.join(__dirname, '..');
const read = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const { documents, render, outputs } = require('../scripts/build-legal.cjs');

const SLUGS = ['privacy', 'passenger-terms', 'driver-terms', 'homemove-terms', 'payments', 'cancellation', 'safety', 'community', 'data-rights'];

// Every document is published, and the files on disk match what the script builds (no hand edits drift).
assert.deepEqual(documents.map(d => d.slug), SLUGS);
for (const [file, html] of Object.entries(outputs())) {
  assert.ok(fs.existsSync(path.join(ROOT, file)), `${file} is missing: run node scripts/build-legal.cjs`);
  assert.equal(read(file), html, `${file} is out of date: run node scripts/build-legal.cjs`);
}
console.log('All legal pages exist and match scripts/build-legal.cjs.');

// Company details are real; app-only placeholders and wording are gone.
const all = SLUGS.map(s => read(`legal/${s}/index.html`)).join('\n') + read('legal/index.html');
assert.match(read('legal/privacy/index.html'), /Tian Group Innovation Ltd \(TIN 128135743\)/);
assert.match(read('legal/privacy/index.html'), /tiangroupinnovation@gmail\.com/);
for (const bad of [/MOTA operating company/, /support@mota\.rw/, /Registered address available/, /this screen/i, /\$\{/]) assert.doesNotMatch(all, bad);
for (const s of SLUGS) assert.match(read(`legal/${s}/index.html`), /Tian Group Innovation Ltd/, `${s} names the company`);
console.log('Company details and wording checks pass.');

// HomeMove: the owner's rules (free cancellation up to 1 day before; visit fee; MOTA HomeMove answers for damage).
const hm = read('legal/homemove-terms/index.html');
assert.match(hm, /free of charge up to 1 day \(24 hours\) before/);
assert.match(hm, /10,000 RWF, paid to our supervisor on site after the check-up/);
assert.match(hm, /MOTA HomeMove is responsible to you for loss or damage/);
assert.match(hm, /calendly\.com\/tiangroupinnovation\/30min/);
assert.doesNotMatch(hm, /free (home )?visit/i);
assert.match(read('legal/privacy/index.html'), /HomeMove requests/);
assert.match(read('legal/privacy/index.html'), /Calendly/);
console.log('HomeMove terms and privacy section checks pass.');

// Each page: title, version, effective date, Kinyarwanda note, links back to all policies.
for (const s of SLUGS) {
  const html = read(`legal/${s}/index.html`);
  assert.match(html, /<title>[^<]+ \| MOTA<\/title>/);
  assert.match(html, /Version 20\d\d\.\d\d · Effective \d{1,2} [A-Z][a-z]+ 20\d\d/);
  assert.match(html, /lang="rw"/);
  assert.match(html, /href="\.\.\/"/);
  assert.match(html, /<link rel="canonical" href="https:\/\/mota\.tiangroupinv\.rw\/legal\/[a-z-]+\/">/);
}
console.log('Page structure checks pass.');

// Links: home footer, move page footer, move form agreement line, sitemap.
const home = read('index.html');
for (const s of ['privacy', 'passenger-terms', 'driver-terms', 'homemove-terms']) assert.match(home, new RegExp(`href="legal/${s}/"`));
assert.match(home, /href="legal\/"/);
const move = read('move/index.html');
assert.match(move, /href="\.\.\/legal\/homemove-terms\/"/);
assert.match(move, /href="\.\.\/legal\/privacy\/"/);
assert.match(move, /By sending, you agree to the/);
const sitemap = read('sitemap.xml');
for (const s of SLUGS) assert.match(sitemap, new RegExp(`<loc>https://mota\\.tiangroupinv\\.rw/legal/${s}/</loc>`));
console.log('Footer, form and sitemap link checks pass.');

// The render function escapes text (no raw HTML from the document data).
assert.match(render({ slug: 'x', title: 'A <b> & B', summary: 's', version: '2026.12', effectiveDate: '1 December 2026', sections: [{ heading: 'H', body: '<script>' }] }, documents), /A &lt;b&gt; &amp; B[\s\S]*&lt;script&gt;/);
console.log('Escaping check passes.');
