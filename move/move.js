// MOTA HomeMove quick request: a short form anyone can send without a MOTA account.
// It posts to POST {MOTA_API}/moves/quick; the team calls back with the price.
// Text this file renders goes through MOTA_I18N.t(), so it follows the language switch.
(function () {
  'use strict';

  const T = text => (window.MOTA_I18N ? window.MOTA_I18N.t(text) : text);
  const API = (window.MOTA_API || 'https://mota-be-v1-0-0-1.onrender.com/api').replace(/\/$/, '');
  const CALENDLY = window.MOTA_CALENDLY || 'https://calendly.com/tiangroupinnovation/30min';
  const WHATSAPP = 'https://wa.me/250791364641';
  const CALL = 'tel:+250733700075';
  const SIZE_FROM_TRUCK = { pickup: 'few_items', small: 'one_bedroom', medium: 'two_bedroom', large: 'four_plus' };
  const SIZE_LABEL = { few_items: 'A few items', one_bedroom: 'Studio or 1 bedroom', two_bedroom: '2–3 bedrooms', four_plus: '4+ bedrooms', office: 'Office' };
  const CHECK_LABEL = { none: 'Suggest a truck for me', home_visit: 'Visit my home', online_meeting: 'Online meeting' };
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const fill = (text, values) => T(text).replace(/\{(\w+)\}/g, (m, key) => (key in values ? values[key] : m));
  const rwf = n => `${Math.round(n).toLocaleString('en-US')} RWF`;

  const params = new URLSearchParams(window.location.search || '');
  const truckFromUrl = SIZE_FROM_TRUCK[params.get('size')] ? params.get('size') : '';

  /** The request body for the API, from the form's field values. */
  function buildPayload(values) {
    const v = key => String(values[key] ?? '').trim();
    return {
      name: v('name'), phone: v('phone'), email: v('email'),
      from: v('from'), to: v('to'), homeSize: v('homeSize'),
      moveDate: v('moveDate'), check: v('check') || 'none', notes: v('notes'),
      truckKey: truckFromUrl,
      source: params.get('src') || 'website', campaign: params.get('c') || '',
      website: v('website'),
    };
  }

  /** WhatsApp chat to 0791 364 641 with the request typed in. */
  function whatsappLink(p) {
    const lines = [
      'MOTA HomeMove request',
      `Name: ${p.name || '-'}`,
      `Phone: ${p.phone || '-'}`,
      p.email ? `Email: ${p.email}` : '',
      `From: ${p.from || '-'}`,
      `To: ${p.to || '-'}`,
      `Home size: ${SIZE_LABEL[p.homeSize] || '-'}`,
      p.moveDate ? `Date: ${p.moveDate}` : '',
      `Check: ${CHECK_LABEL[p.check] || CHECK_LABEL.none}`,
      p.notes ? `Notes: ${p.notes}` : '',
    ].filter(Boolean);
    return `${WHATSAPP}?text=${encodeURIComponent(lines.join('\n'))}`;
  }

  /** Calendly booking page with the name, email (if given) and request ref filled in. */
  function calendlyLink({ name, email, ref }) {
    const q = [`name=${encodeURIComponent(name || '')}`];
    if (email) q.push(`email=${encodeURIComponent(email)}`);
    if (ref) q.push(`a1=${encodeURIComponent(ref)}`);
    return `${CALENDLY}?${q.join('&')}`;
  }

  const $ = id => document.getElementById(id);
  let sending = false;
  let last = null; // { kind: 'ok' | 'error', payload, data, message } — redrawn when the language changes

  function contactLinks(payload) {
    return `<p class="move-alt"><a href="${esc(whatsappLink(payload))}" target="_blank" rel="noopener"><i class="fa-brands fa-whatsapp" aria-hidden="true"></i> ${esc(T('Send it on WhatsApp (0791 364 641)'))}</a>`
      + ` <a href="${CALL}"><i class="fa-solid fa-phone" aria-hidden="true"></i> ${esc(T('Call 0733 700 075'))}</a></p>`;
  }

  function render() {
    const result = $('move-result'); const error = $('move-error');
    const label = $('move-submit-label'); if (label) label.textContent = T(sending ? 'Sending…' : 'Send my request');
    if (!last) return;
    if (last.kind === 'ok') {
      const { payload, data } = last;
      let html = `<h2>${esc(fill('Request {ref} received.', { ref: data.ref }))}</h2>`
        + `<p>${esc(fill("We'll call you on {phone} to confirm the price.", { phone: payload.phone }))}</p>`;
      if (data.estimate && data.estimate.min) html += `<p class="move-guide">${esc(fill('Guide price for this home size: {min} – {max} (truck only).', { min: rwf(data.estimate.min), max: rwf(data.estimate.max) }))}</p>`;
      if (data.check === 'online_meeting') {
        html += `<a class="button red move-calendly" href="${esc(calendlyLink({ name: payload.name, email: payload.email, ref: data.ref }))}" target="_blank" rel="noopener">${esc(T('Pick a time for your 30-min meeting'))} <span aria-hidden="true">→</span></a>`;
      } else if (data.check === 'home_visit') {
        html += `<p>${esc(T('We will agree a day for the home visit when we call. The visit costs 10,000 RWF, paid to our supervisor after the check-up.'))}</p>`;
      }
      html += contactLinks(payload);
      result.innerHTML = html;
      result.hidden = false;
      $('move-form').hidden = true;
      error.innerHTML = ''; error.hidden = true;
    } else {
      const lead = last.message ? esc(last.message) : esc(T("Couldn't send. Please send it on WhatsApp instead."));
      error.innerHTML = `<p>${lead}</p>${contactLinks(last.payload)}`;
      error.hidden = false;
    }
  }

  /** Sends the request once, then shows the result or a way to send it on WhatsApp. */
  async function submit(values) {
    if (sending) return;
    sending = true;
    const button = $('move-submit'); button.disabled = true;
    render();
    const payload = buildPayload(values);
    try {
      const res = await fetch(`${API}/moves/quick`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) last = { kind: 'error', payload, message: body.message || '' };
      else last = { kind: 'ok', payload, data: body.data || {} };
    } catch (e) {
      last = { kind: 'error', payload, message: '' };
    } finally {
      sending = false;
      button.disabled = false;
    }
    render();
  }

  function formValues(form) {
    const out = {};
    for (const element of form.elements) {
      if (!element.name || ((element.type === 'radio' || element.type === 'checkbox') && !element.checked)) continue;
      out[element.name] = element.value;
    }
    return out;
  }

  function init() {
    const size = SIZE_FROM_TRUCK[params.get('size')];
    if (size) { const radio = document.querySelector(`input[name="homeSize"][value="${size}"]`); if (radio) radio.checked = true; }
    const form = $('move-form');
    if (form && form.addEventListener) {
      form.addEventListener('submit', event => { event.preventDefault(); if (form.reportValidity && !form.reportValidity()) return; submit(formValues(form)); });
      const wa = $('move-whatsapp');
      const syncWa = () => { if (wa && form.elements) wa.href = whatsappLink(buildPayload(formValues(form))); };
      form.addEventListener('input', syncWa); form.addEventListener('change', syncWa); syncWa();
    }
    const date = $('move-date');
    if (date && date.setAttribute) date.setAttribute('min', new Date().toISOString().slice(0, 10));
    window.MOTA_I18N?.onChange(render);
    render();
  }

  window.MOTA_MOVE = { buildPayload, whatsappLink, calendlyLink, submit, init, render };
  if (document.readyState !== undefined) init();
})();
