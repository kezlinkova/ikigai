/* Ikigai směr – small progressive enhancements, no libraries */
(function () {
  'use strict';

  // Google Tag Manager container (GA4 is configured inside GTM)
  var GTM_ID = 'GTM-5FV5Z7T5';
  var CONSENT_KEY = 'ikigai-consent';

  /* Mobile menu */
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('menu');
  function setMenu(open) {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Zavřít menu' : 'Otevřít menu');
  }
  toggle.addEventListener('click', function () { setMenu(!nav.classList.contains('is-open')); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

  /* Header border + mobile sticky CTA */
  var header = document.querySelector('.site-header');
  var mobileCta = document.querySelector('.mobile-cta');
  var hero = document.querySelector('.hero');
  var contact = document.getElementById('kontakt');
  function onScroll() {
    var y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 8);
    var pastHero = y > hero.offsetHeight - 80;
    var r = contact.getBoundingClientRect();
    var footer = document.querySelector('.site-footer');
    var atContact = (r.top < window.innerHeight && r.bottom > 0) || footer.getBoundingClientRect().top < window.innerHeight;
    var cookieOpen = !document.querySelector('.cookie-bar').hidden;
    mobileCta.classList.toggle('is-visible', pastHero && !atContact && !cookieOpen);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Cookie consent (Consent Mode v2, GTM loads only after "Přijmout vše") */
  var bar = document.querySelector('.cookie-bar');
  function readConsent() { try { return localStorage.getItem(CONSENT_KEY); } catch (e) { return null; } }
  function saveConsent(v) { try { localStorage.setItem(CONSENT_KEY, v); } catch (e) {} }
  var gtmLoaded = false;
  function loadGTM() {
    if (gtmLoaded) return;
    gtmLoaded = true;
    // Google's current GTM snippet (one block, loaded here so it runs only after consent)
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtm.js?id=' + GTM_ID;
    document.head.appendChild(s);
    gtag('js', new Date());
  }
  function applyConsent(v) {
    gtag('consent', 'update', { analytics_storage: v === 'granted' ? 'granted' : 'denied' });
    if (v === 'granted') loadGTM();
  }
  var stored = readConsent();
  if (stored) applyConsent(stored); else bar.hidden = false;
  var settings = document.getElementById('cookie-settings');
  var toggleBtn = bar.querySelector('[data-cookie-toggle]');
  var analyticsBox = bar.querySelector('[data-cookie-analytics]');
  function showSettings(open) {
    settings.hidden = !open;
    toggleBtn.setAttribute('aria-expanded', String(open));
    if (open) analyticsBox.checked = readConsent() === 'granted';
  }
  function choose(v) { saveConsent(v); applyConsent(v); showSettings(false); bar.hidden = true; onScroll(); }
  bar.addEventListener('click', function (e) {
    var b = e.target.closest('[data-consent]');
    if (b) { choose(b.getAttribute('data-consent')); return; }
    if (e.target.closest('[data-cookie-toggle]')) { showSettings(settings.hidden); return; }
    if (e.target.closest('[data-cookie-save]')) choose(analyticsBox.checked ? 'granted' : 'denied');
  });
  // Footer link "Nastavení cookies" reopens the bar with the settings already open
  document.querySelector('[data-cookie-settings]').addEventListener('click', function () {
    bar.hidden = false; showSettings(true); onScroll();
  });

  /* Contact form – client-side check, then sent to Formspree (delivers to vendy@ikigaismer.cz). */
  var form = document.getElementById('contact-form');
  var status = form.querySelector('.form-status');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var firstInvalid = null;
    form.querySelectorAll('[required]').forEach(function (el) {
      var ok = el.value.trim() !== '' && (el.type !== 'email' || /.+@.+\..+/.test(el.value));
      el.setAttribute('aria-invalid', String(!ok));
      if (!ok && !firstInvalid) firstInvalid = el;
    });
    if (firstInvalid) {
      status.textContent = 'Vyplňte prosím jméno, telefon, e-mail a věk nebo třídu dítěte.';
      status.classList.add('is-visible', 'is-error');
      firstInvalid.focus();
      return;
    }
    var btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    status.classList.remove('is-error');
    status.textContent = 'Odesílám…';
    status.classList.add('is-visible');
    fetch(form.action, { method: 'POST', body: new FormData(form), headers: { 'Accept': 'application/json' } })
      .then(function (res) {
        if (!res.ok) throw new Error('send failed');
        // Lead for GA4 (Google tag): only after Formspree answered OK and only with analytics consent
        if (readConsent() === 'granted') {
          gtag('event', 'generate_lead', { form_name: 'kontakt' });
        }
        form.reset();
        form.querySelectorAll('[aria-invalid]').forEach(function (el) { el.removeAttribute('aria-invalid'); });
        status.textContent = 'Děkuji! Do 2–3 pracovních dnů vám zavolám v čase, který jste vybrali.';
      })
      .catch(function () {
        status.textContent = 'Formulář se nepodařilo odeslat. Zkuste to prosím znovu, nebo mi zavolejte na +420 778 474 313.';
        status.classList.add('is-error');
      })
      .then(function () { btn.disabled = false; });
  });
})();
