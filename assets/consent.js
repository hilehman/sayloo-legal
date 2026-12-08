// The website's cookie banner. Google Analytics 4 and Microsoft Clarity load only after the
// visitor says yes; the answer is kept in localStorage, and the "cookie settings" link at the end
// of every page asks again. tools/make_site.py adds this script to the built site's pages, with
// the two IDs as data attributes; the sources never carry it (docs/legal/ is also shown inside
// the app, which must count nothing). The privacy policy's "website" section describes all this.
(function () {
  'use strict';
  const me = document.currentScript;
  const GA = me.dataset.ga || '';
  const CLARITY = me.dataset.clarity || '';
  if (!GA && !CLARITY) return;
  const KEY = 'sayloo-consent';
  const he = !(document.documentElement.lang || 'he').startsWith('en');
  // The banner names only the tools this build loads.
  const tools = [GA && 'Google Analytics', CLARITY && 'Microsoft Clarity'].filter(Boolean);
  const named = he ? tools.join(' ו-') : tools.join(' and ');
  const text = he
    ? {
        body: 'כדי להבין איך משתמשים באתר (אילו חלקים קוראים ועל מה לוחצים) נרצה להשתמש בעוגיות של ' + named + '. רק אם תסכימו.',
        policy: 'מדיניות הפרטיות',
        href: 'privacy-policy.he.html',
        yes: 'אישור',
        no: 'לא, תודה',
        settings: 'הגדרות עוגיות',
      }
    : {
        body: 'To understand how the site is used (which parts are read and what is clicked) we would like to use cookies from ' + named + '. Only if you agree.',
        policy: 'Privacy policy',
        href: 'privacy-policy.en.html',
        yes: 'Accept',
        no: 'No, thanks',
        settings: 'Cookie settings',
      };

  const read = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
  const write = (value) => { try { localStorage.setItem(KEY, value); } catch (e) { /* private mode */ } };

  let loaded = false;
  function load() {
    if (loaded) return;
    loaded = true;
    if (GA) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date());
      window.gtag('config', GA);
      add('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA));
    }
    if (CLARITY) {
      window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
      window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' });
      add('https://www.clarity.ms/tag/' + encodeURIComponent(CLARITY));
    }
  }
  function add(src) {
    const s = document.createElement('script');
    s.async = true;
    s.src = src;
    document.head.appendChild(s);
  }

  // A tap on a store badge is the site's goal: count it in both tools.
  document.addEventListener('click', (event) => {
    const a = event.target.closest && event.target.closest('a[href*="play.google.com"], a[href*="apps.apple.com"]');
    if (!a || !loaded) return;
    const store = a.href.includes('apps.apple.com') ? 'app_store' : 'google_play';
    if (window.gtag) window.gtag('event', 'store_click', { store: store, transport_type: 'beacon' });
    if (window.clarity) window.clarity('event', 'store_click_' + store);
  }, true);

  const css = document.createElement('style');
  css.textContent =
    '.sl-consent{position:fixed;inset:auto 12px 12px 12px;z-index:2147483000;max-width:560px;margin:0 auto;' +
    'background:#fff;color:#2A2238;border-radius:16px;box-shadow:0 8px 32px rgba(0,0,0,.18);padding:16px 18px;' +
    'font:15px/1.5 Rubik,"Segoe UI",Arial,sans-serif}' +
    '.sl-consent p{margin:0 0 12px}.sl-consent a{color:inherit}' +
    '.sl-consent .sl-row{display:flex;gap:10px;flex-wrap:wrap}' +
    '.sl-consent button{font:inherit;font-weight:600;border-radius:999px;padding:8px 20px;cursor:pointer;border:2px solid #B85417}' +
    '.sl-consent .sl-yes{background:#B85417;color:#fff}.sl-consent .sl-no{background:#fff;color:#B85417}' +
    '.sl-settings{display:block;text-align:center;font:13px Rubik,"Segoe UI",Arial,sans-serif;color:#6B5F73;padding:8px 0 16px;' +
    'background:none;border:0;margin:0 auto;cursor:pointer;text-decoration:underline}';
  document.head.appendChild(css);

  function banner() {
    if (document.querySelector('.sl-consent')) return;
    const box = document.createElement('div');
    box.className = 'sl-consent';
    box.dir = he ? 'rtl' : 'ltr';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', text.settings);
    const p = document.createElement('p');
    p.textContent = text.body + ' ';
    const link = document.createElement('a');
    link.href = text.href;
    link.textContent = text.policy;
    p.appendChild(link);
    const row = document.createElement('div');
    row.className = 'sl-row';
    const yes = button(text.yes, 'sl-yes', () => { write('yes'); box.remove(); load(); });
    const no = button(text.no, 'sl-no', () => {
      const was = read();
      write('no');
      box.remove();
      // Scripts already running cannot be unloaded: drop their cookies and start the page afresh.
      if (was === 'yes' || loaded) { forget(); location.reload(); }
    });
    row.append(yes, no);
    box.append(p, row);
    document.body.appendChild(box);
  }
  function button(label, cls, onClick) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = cls;
    b.textContent = label;
    b.addEventListener('click', onClick);
    return b;
  }
  function forget() {
    document.cookie.split(';').map((c) => c.split('=')[0].trim())
      .filter((name) => /^(_ga|_gid|_clck|_clsk|CLID|MUID)/.test(name))
      .forEach((name) => {
        const host = location.hostname;
        [host, '.' + host, '.' + host.split('.').slice(-2).join('.')].forEach((domain) => {
          document.cookie = name + '=; Max-Age=0; path=/; domain=' + domain;
        });
        document.cookie = name + '=; Max-Age=0; path=/';
      });
  }

  function start() {
    const settings = button(text.settings, 'sl-settings', banner);
    settings.dir = he ? 'rtl' : 'ltr';
    document.body.appendChild(settings);
    const answer = read();
    if (answer === 'yes') load();
    else if (answer !== 'no') banner();
  }
  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start);
})();
