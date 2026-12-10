// Google Analytics 4 and Microsoft Clarity on the website (D16, revised 2026-12-10).
//
// Israeli law has no cookie-consent requirement (the privacy policy discloses the tools), so
// visitors outside Europe get both tools with no banner. Visitors whose time zone is in Europe,
// where the GDPR and ePrivacy rules ask for consent first, see a short generic banner in English;
// their answer is kept in localStorage and a small "Cookie settings" link lets them change it.
// A stored "no" from the earlier banner is still honoured everywhere.
//
// tools/make_site.py adds this script to the built site's pages, with the two IDs as data
// attributes; the sources never carry it (docs/legal/ is also shown inside the app, which must
// count nothing). The privacy policy's "website" section describes all this.
(function () {
  'use strict';
  const me = document.currentScript;
  const GA = me.dataset.ga || '';
  const CLARITY = me.dataset.clarity || '';
  if (!GA && !CLARITY) return;
  const KEY = 'sayloo-consent';

  let tz = '';
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { /* unknown */ }
  const europe = /^Europe\//.test(tz) || /^Atlantic\/(Reykjavik|Canary|Madeira|Azores|Faroe)/.test(tz);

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

  const answer = read();
  if (!europe) {
    if (answer !== 'no') load();
    return;
  }

  // Europe only: a short banner, in English for everyone.
  const css = document.createElement('style');
  css.textContent =
    '.sl-consent{position:fixed;inset:auto 12px 12px 12px;z-index:2147483000;max-width:420px;margin:0 auto;' +
    'background:#fff;color:#2A2238;border-radius:14px;box-shadow:0 6px 24px rgba(0,0,0,.16);padding:12px 14px;' +
    'font:14px/1.4 Rubik,"Segoe UI",Arial,sans-serif;display:flex;align-items:center;gap:12px;flex-wrap:wrap}' +
    '.sl-consent p{margin:0;flex:1 1 180px}.sl-consent a{color:inherit}' +
    '.sl-consent button{font:inherit;font-weight:600;border-radius:999px;padding:6px 16px;cursor:pointer;border:2px solid #B85417}' +
    '.sl-consent .sl-yes{background:#B85417;color:#fff}.sl-consent .sl-no{background:#fff;color:#B85417}' +
    '.sl-settings{display:block;text-align:center;font:12px Rubik,"Segoe UI",Arial,sans-serif;color:#6B5F73;padding:8px 0 16px;' +
    'background:none;border:0;margin:0 auto;cursor:pointer;text-decoration:underline}';
  document.head.appendChild(css);

  function banner() {
    if (document.querySelector('.sl-consent')) return;
    const box = document.createElement('div');
    box.className = 'sl-consent';
    box.dir = 'ltr';
    box.lang = 'en';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', 'Cookies');
    const p = document.createElement('p');
    p.textContent = 'We use cookies for analytics. ';
    const link = document.createElement('a');
    link.href = 'privacy-policy.en.html';
    link.textContent = 'Privacy';
    p.appendChild(link);
    const yes = button('OK', 'sl-yes', () => { write('yes'); box.remove(); load(); });
    const no = button('No', 'sl-no', () => {
      const was = read();
      write('no');
      box.remove();
      // Scripts already running cannot be unloaded: drop their cookies and start the page afresh.
      if (was === 'yes' || loaded) { forget(); location.reload(); }
    });
    box.append(p, yes, no);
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
    const settings = button('Cookie settings', 'sl-settings', banner);
    settings.lang = 'en';
    document.body.appendChild(settings);
    if (answer === 'yes') load();
    else if (answer !== 'no') banner();
  }
  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start);
})();
