#!/usr/bin/env node
// Builds the public legal pages (legal/index.html and legal/<slug>/index.html) from legal/documents.json.
// The text comes from the MOTA app's config/legalDocuments.ts, with the company details filled in and
// MOTA HomeMove added. Edit legal/documents.json, then run: node scripts/build-legal.cjs
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const SITE = 'https://mota.tiangroupinv.rw';
const COMPANY = 'Tian Group Innovation Ltd (TIN 128135743)';
const documents = JSON.parse(fs.readFileSync(path.join(ROOT, 'legal/documents.json'), 'utf8'));

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// Plain-text bodies: turn URLs and the contact email into links after escaping.
const linkify = text => esc(text)
  .replace(/https:\/\/[^\s,)]+[^\s,).]/g, url => `<a href="${url}" target="_blank" rel="noopener">${url}</a>`)
  .replace(/tiangroupinnovation@gmail\.com/g, '<a href="mailto:tiangroupinnovation@gmail.com">tiangroupinnovation@gmail.com</a>');
const anchor = heading => heading.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function page({ title, description, canonical, depth, body }) {
  const up = '../'.repeat(depth);
  return `<!doctype html>
<html lang="en">

<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${esc(title)} | MOTA</title>
    <meta name="description" content="${esc(description)}">
    <meta name="robots" content="index, follow">
    <link rel="canonical" href="${canonical}">
    <link rel="icon" type="image/png" sizes="192x192" href="${up}assets/icon-192.png">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="${up}styles.css">
    <link rel="stylesheet" href="${up}redesign.css">
    <link rel="stylesheet" href="${up}legal/legal.css">
</head>

<body class="legal-page">
    <header class="nav-shell legal-nav"><a class="brand" href="${up}" aria-label="MOTA home"><img src="${up}assets/mota-logo-black.png" alt="MOTA"></a>
        <div class="legal-links" role="navigation" aria-label="Legal"><a href="${up}legal/">All policies</a><a href="${up}">Back to MOTA</a></div>
    </header>
    <main class="legal-main" id="main">
${body}
        <p class="legal-rw" lang="rw">Izi nyandiko ziri mu Cyongereza. Niba ufite ikibazo, twandikire kuri <a href="mailto:tiangroupinnovation@gmail.com">tiangroupinnovation@gmail.com</a> cyangwa uhamagare 0733 700 075.</p>
    </main>
    <footer class="legal-footer">
        <p>MOTA and MOTA HomeMove are operated by ${COMPANY}, Rwanda.</p>
        <p><a href="mailto:tiangroupinnovation@gmail.com">tiangroupinnovation@gmail.com</a> · Calls 0733 700 075 · WhatsApp 0791 364 641</p>
    </footer>
</body>

</html>
`;
}

/** One document's page. */
function render(doc, all = documents) {
  const toc = doc.sections.map(s => `<li><a href="#${anchor(s.heading)}">${esc(s.heading)}</a></li>`).join('');
  const sections = doc.sections.map(s => `            <section id="${anchor(s.heading)}">
                <h2>${esc(s.heading)}</h2>
                <p>${linkify(s.body)}</p>
            </section>`).join('\n');
  const others = all.filter(d => d.slug !== doc.slug).map(d => `<a href="../${d.slug}/">${esc(d.title)}</a>`).join('');
  return page({
    title: doc.title, description: doc.summary, canonical: `${SITE}/legal/${doc.slug}/`, depth: 2,
    body: `        <article class="legal-doc">
            <a class="legal-up" href="../">← All policies</a>
            <h1>${esc(doc.title)}</h1>
            <p class="legal-summary">${esc(doc.summary)}</p>
            <p class="legal-meta">Version ${esc(doc.version)} · Effective ${esc(doc.effectiveDate)}</p>
            <div class="legal-toc" role="navigation" aria-label="On this page"><ol>${toc}</ol></div>
${sections}
        </article>
        <div class="legal-others" role="navigation" aria-label="Other policies"><b>Other policies</b>${others}</div>`,
  });
}

/** The list of all policies. */
function renderIndex(all = documents) {
  const cards = all.map(d => `            <a class="legal-card" href="${d.slug}/"><b>${esc(d.title)}</b><span>${esc(d.summary)}</span><small>Version ${esc(d.version)} · Effective ${esc(d.effectiveDate)}</small></a>`).join('\n');
  return page({
    title: 'Policies and terms', description: 'MOTA and MOTA HomeMove privacy policy, terms and rules.', canonical: `${SITE}/legal/`, depth: 1,
    body: `        <section class="legal-doc">
            <h1>Policies and terms</h1>
            <p class="legal-summary">The rules for using MOTA rides and MOTA HomeMove, and how we handle your information. The same documents are in the MOTA app.</p>
            <div class="legal-cards">
${cards}
            </div>
        </section>`,
  });
}

/** Every file this script writes, keyed by path from the site root. */
function outputs() {
  const files = { 'legal/index.html': renderIndex() };
  for (const doc of documents) files[`legal/${doc.slug}/index.html`] = render(doc);
  return files;
}

if (require.main === module) {
  for (const [file, html] of Object.entries(outputs())) {
    fs.mkdirSync(path.dirname(path.join(ROOT, file)), { recursive: true });
    fs.writeFileSync(path.join(ROOT, file), html);
    console.log('wrote', file);
  }
}

module.exports = { documents, render, renderIndex, outputs };
