// HomeMove quick request page (move/index.html + move/move.js): links, preselect, sending and translation.
const vm = require('node:vm'), fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const ROOT = path.join(__dirname, '..');
const read = p => fs.readFileSync(path.join(ROOT, p), 'utf8');

// ---- i18n.js in a bare simulated page: gives us t() and setLang() ----
function loadI18n(store = {}) {
  const win = { localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } }, location: { search: '' } };
  const doc = {
    title: 'MOTA HomeMove: request a house move', documentElement: {}, body: { querySelectorAll: () => [] },
    querySelector: () => null, querySelectorAll: () => [], createTreeWalker: () => ({ nextNode: () => null }),
  };
  vm.runInNewContext(read('i18n.js'), { window: win, document: doc, navigator: { languages: ['en'] }, NodeFilter: { SHOW_TEXT: 4 }, URLSearchParams, setTimeout: () => 1, WeakMap });
  return win.MOTA_I18N;
}

// ---- move.js with a tiny fake DOM ----
function loadMove({ fetchImpl, search = '', lang = 'en' } = {}) {
  const els = new Map();
  const el = id => { if (!els.has(id)) els.set(id, { id, innerHTML: '', textContent: '', hidden: false, disabled: false, href: '', checked: false, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, addEventListener() {}, focus() {} }); return els.get(id); };
  const i18n = loadI18n(); i18n.setLang(lang);
  const win = { MOTA_I18N: i18n, MOTA_API: 'https://api.example.rw/api', MOTA_CALENDLY: 'https://calendly.com/tiangroupinnovation/30min', location: { search } };
  const doc = { getElementById: el, querySelector: sel => el(sel), querySelectorAll: () => [] };
  vm.runInNewContext(read('move/move.js'), { window: win, document: doc, fetch: fetchImpl || (() => Promise.reject(new Error('offline'))), URLSearchParams, encodeURIComponent, setTimeout, console });
  return { api: win.MOTA_MOVE, el };
}

const fields = { name: 'Aline', phone: '0788 123 456', email: '', from: 'Kicukiro', to: 'Kimironko', homeSize: 'two_bedroom', moveDate: '', check: 'none', notes: '', website: '' };

(async () => {
  // Calendly and WhatsApp links
  {
    const { api } = loadMove();
    assert.equal(api.calendlyLink({ name: 'Aline', email: '', ref: 'HM-ABC123' }), 'https://calendly.com/tiangroupinnovation/30min?name=Aline&a1=HM-ABC123');
    assert.equal(api.calendlyLink({ name: 'Aline U', email: 'a@b.rw', ref: 'HM-ABC123' }), 'https://calendly.com/tiangroupinnovation/30min?name=Aline%20U&email=a%40b.rw&a1=HM-ABC123');
    const wa = api.whatsappLink(api.buildPayload(fields));
    assert.ok(wa.startsWith('https://wa.me/250791364641?text='));
    assert.match(decodeURIComponent(wa.split('text=')[1]), /From: Kicukiro/);
    const p = api.buildPayload({ ...fields, email: ' A@B.RW ' });
    assert.deepEqual([p.email, p.source, p.check], ['A@B.RW', 'website', 'none']);
    console.log('Calendly, WhatsApp links and payload checks pass.');
  }

  // ?size=small preselects the home size and the truck; src/c become source/campaign
  {
    const { api, el } = loadMove({ search: '?size=small&src=website&c=truck_small' });
    api.init();
    assert.equal(el('input[name="homeSize"][value="one_bedroom"]').checked, true);
    const p = api.buildPayload(fields);
    assert.deepEqual([p.truckKey, p.source, p.campaign], ['small', 'website', 'truck_small']);
    console.log('Size preselect and lead tracking checks pass.');
  }

  // Successful send shows the ref, and the Calendly button only for an online meeting
  {
    let calls = 0;
    const ok = check => () => { calls++; return Promise.resolve({ ok: true, status: 201, json: () => Promise.resolve({ data: { ref: 'HM-ABC123', check, estimate: { min: 100000, max: 170000 } } }) }); };
    let { api, el } = loadMove({ fetchImpl: ok('online_meeting') });
    await api.submit({ ...fields, check: 'online_meeting' });
    assert.match(el('move-result').innerHTML, /Request HM-ABC123 received/);
    assert.match(el('move-result').innerHTML, /href="https:\/\/calendly\.com\/tiangroupinnovation\/30min\?name=Aline&amp;a1=HM-ABC123"/);
    ({ api, el } = loadMove({ fetchImpl: ok('none') }));
    await api.submit(fields);
    assert.match(el('move-result').innerHTML, /We(?:&#39;|')ll call you on 0788 123 456 to confirm the price/);
    assert.doesNotMatch(el('move-result').innerHTML, /calendly/);
    assert.equal(el('move-form').hidden, true);
    console.log('Success message and Calendly button checks pass.');

    // Double click sends once
    calls = 0;
    ({ api } = loadMove({ fetchImpl: ok('none') }));
    await Promise.all([api.submit(fields), api.submit(fields)]);
    assert.equal(calls, 1);
    console.log('Double-click sends once.');
  }

  // Network error and server refusal
  {
    let { api, el } = loadMove();
    await api.submit(fields);
    assert.match(el('move-error').innerHTML, /send it on WhatsApp/);
    assert.match(el('move-error').innerHTML, /https:\/\/wa\.me\/250791364641\?text=/);
    assert.equal(el('move-submit').disabled, false);
    ({ api, el } = loadMove({ fetchImpl: () => Promise.resolve({ ok: false, status: 400, json: () => Promise.resolve({ message: 'Enter your name.' }) }) }));
    await api.submit({ ...fields, name: '' });
    assert.match(el('move-error').innerHTML, /Enter your name\./);
    console.log('Network error and refusal checks pass.');
  }

  // Kinyarwanda: JS-rendered text is translated
  {
    const ok = () => Promise.resolve({ ok: true, status: 201, json: () => Promise.resolve({ data: { ref: 'HM-ABC123', check: 'online_meeting', estimate: null } }) });
    let { api, el } = loadMove({ fetchImpl: ok, lang: 'rw' });
    await api.submit({ ...fields, check: 'online_meeting' });
    assert.doesNotMatch(el('move-result').innerHTML, /received|We'll call you|Pick a time/);
    assert.match(el('move-result').innerHTML, /HM-ABC123/);
    ({ api, el } = loadMove({ lang: 'rw' }));
    api.init();
    assert.equal(el('move-submit-label').textContent, 'Ohereza ubusabe bwanjye');
    await api.submit(fields);
    assert.doesNotMatch(el('move-error').innerHTML, /Couldn't send/);
    console.log('Kinyarwanda JS-rendered text checks pass.');
  }

  // Every visible string on the page has a Kinyarwanda translation
  {
    const i18n = loadI18n(); i18n.setLang('rw');
    const html = read('move/index.html').replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<code[\s\S]*?<\/code>/g, '').replace(/<head>[\s\S]*?<\/head>/, m => (m.match(/<title>[\s\S]*?<\/title>/) || [''])[0]);
    const decode = s => s.replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/&rarr;/g, '→').replace(/&#39;/g, "'").replace(/&quot;/g, '"');
    const texts = [...html.matchAll(/>([^<>]+)</g)].map(m => decode(m[1]).replace(/\s+/g, ' ').trim());
    const attrs = [...html.matchAll(/\s(?:aria-label|alt|placeholder|title)="([^"]*)"/g)].map(m => decode(m[1]).trim());
    const skip = s => !s || !/[a-z]{2}/i.test(s) || /^(MOTA|HomeMove|MOTA HOMEMOVE|Language \/ Ururimi|EN|RW|English|Kinyarwanda|WhatsApp|×|☰)$/.test(s) || /^[\d\s+()\-]+$/.test(s);
    const missing = [...new Set([...texts, ...attrs])].filter(s => !skip(s) && i18n.t(s) === s);
    assert.deepEqual(missing, [], 'Missing Kinyarwanda for: ' + missing.join(' | '));
    console.log('Every visible string on the move page has Kinyarwanda.');
  }

  // The page has the language switch and loads i18n before move.js
  {
    const html = read('move/index.html');
    assert.match(html, /class="lang-switch"/);
    assert.match(html, /data-lang="rw"/);
    assert.ok(html.indexOf('../i18n.js') > 0 && html.indexOf('../i18n.js') < html.indexOf('move.js'));
    assert.match(read('config.js'), /MOTA_CALENDLY = "https:\/\/calendly\.com\/tiangroupinnovation\/30min"/);
    console.log('Language switch and script order checks pass.');
  }
  // The home page sends HomeMove visitors to the quick request page, and no text calls the visit free
  {
    const home = read('index.html');
    for (const key of ['pickup', 'small', 'medium', 'large']) assert.match(home, new RegExp(`class="truck-card" href="move/\\?size=${key}&amp;src=website&amp;c=truck_${key}"`));
    assert.match(home, /class="button red" href="move\/\?src=website&amp;c=homemove_section">Book a house move/);
    // The HomeMove section keeps a single action: Book a house move (calls and WhatsApp live in Contact us).
    const section = home.slice(home.indexOf('id="homemove"'), home.indexOf('class="homemove-steps"'));
    assert.equal((section.match(/<a /g) || []).length, 1, 'HomeMove intro should only have the Book a house move link');
    assert.doesNotMatch(section, /tel:|wa\.me|calendly|homemove-contact-note/);
    const freeVisit = /(free[^.'"<]{0,40}visit|visit[^.'"<]{0,40}free|kureba ku buntu|ku buntu[^.'"<]{0,20}kureba)/i;
    for (const file of ['index.html', 'i18n.js', 'marketing/video-kit/examples/homemove-cost.json']) {
      if (!fs.existsSync(path.join(ROOT, file))) continue;
      const hits = read(file).split('\n').filter(line => freeVisit.test(line));
      assert.deepEqual(hits, [], `${file} still calls the visit free`);
    }
    console.log('Home page HomeMove links and visit wording checks pass.');
  }
})().catch(e => { console.error(e); process.exit(1); });
