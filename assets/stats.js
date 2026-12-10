// The website's own anonymous statistics, for every visitor, with no cookies and nothing stored in
// the browser (decision D17; the privacy policy's "website" section says so). Each page load gets a
// random id that lives only in memory, so two visits cannot be linked. It reports:
//   view     the page, the ad's utm_* tags, the referring site, language and screen width
//   section  each part of the page the first time it is mostly on screen, and when
//   click     what was tapped: a store badge, a link, a button, or plain content in a section
//   faq      an FAQ question opened
//   video    the video played or watched to the end
//   leave    when the page is hidden: the deepest scroll (percent) and how long it was visible
// Events go in small batches to tools/site_stats/worker.js. tools/make_site.py adds this script to
// the built site's pages only; the sources and the app never carry it.
(function () {
  'use strict';
  const me = document.currentScript;
  const URL_ = (me && me.dataset.endpoint) || 'https://api.sayloo.app/e';
  if (!/(^|\.)sayloo\.app$/.test(location.hostname)) return;
  if (navigator.webdriver || navigator.globalPrivacyControl) return;

  const visit = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now().toString(36));
  const start = performance.now();
  const since = () => Math.round(performance.now() - start); // since the page loaded, seen or not
  let queue = [];

  function add(event) {
    queue.push(event);
    if (queue.length >= 40) flush();
  }
  function flush() {
    if (!queue.length) return;
    const body = JSON.stringify({ v: visit, e: queue });
    queue = [];
    // text/plain needs no CORS preflight; a beacon survives the page closing.
    if (!(navigator.sendBeacon && navigator.sendBeacon(URL_, body))) {
      fetch(URL_, { method: 'POST', body: body, keepalive: true, mode: 'no-cors' }).catch(() => {});
    }
  }
  setInterval(flush, 10000);

  // The visit.
  const q = new URLSearchParams(location.search);
  let ref = '';
  try { ref = document.referrer ? new URL(document.referrer).hostname : ''; } catch (e) { /* none */ }
  if (ref === location.hostname) ref = '';
  // Facebook's in-app browser loads an ad's page in the background before (and without) the
  // tap: a page nobody has seen yet is no visit. It counts once it is first on screen, marked
  // "preloaded" when it was loaded hidden.
  const preloaded = document.visibilityState !== 'visible';
  let started = false;
  function begin() {
    if (started) return;
    started = true;
    add({
      k: 'view',
      l: preloaded ? 'preloaded' : '',
      p: location.pathname,
      us: q.get('utm_source') || '',
      um: q.get('utm_medium') || '',
      uc: q.get('utm_campaign') || '',
      ux: q.get('utm_content') || '',
      r: ref,
      lg: navigator.language || '',
      w: window.screen ? screen.width : 0,
    });
    flush();
  }
  if (!preloaded) begin();

  // Parts of the page seen.
  function sectionName(el, i) {
    return el.id || (el.className && String(el.className).split(' ')[0]) || 'section-' + (i + 1);
  }
  const sections = Array.from(document.querySelectorAll('main section, header, footer'));
  const names = new Map(sections.map((el, i) => [el, sectionName(el, i)]));
  if ('IntersectionObserver' in window) {
    const seen = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        // Mostly on screen: 40% of the section, or 40% of the screen for a tall one.
        const enough = entry.intersectionRatio >= 0.4 ||
          entry.intersectionRect.height >= window.innerHeight * 0.4;
        if (!entry.isIntersecting || !enough) return;
        add({ k: 'section', l: names.get(entry.target), t: since() });
        seen.unobserve(entry.target);
      });
    }, { threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.6] });
    sections.forEach((el) => seen.observe(el));
  }

  // What was tapped.
  document.addEventListener('click', (event) => {
    const t = event.target;
    if (!t || !t.closest) return;
    const a = t.closest('a[href]');
    const button = t.closest('button, summary, [role="button"]');
    let label;
    if (a) {
      const href = a.getAttribute('href');
      if (/play\.google\.com/.test(href)) label = 'store:google_play';
      else if (/apps\.apple\.com/.test(href)) label = 'store:app_store';
      else if (href.startsWith('#')) label = 'link:' + href;
      else {
        try {
          const u = new URL(href, location.href);
          label = 'link:' + (u.hostname === location.hostname ? u.pathname.split('/').pop() || '/' : u.hostname);
        } catch (e) { label = 'link:?'; }
      }
    } else if (button) {
      if (button.tagName === 'SUMMARY') return; // counted as "faq" when it opens
      label = 'button:' + (button.id || (button.className && String(button.className).split(' ')[0]) ||
        (button.textContent || '').trim().slice(0, 30));
    } else {
      const section = t.closest('section, header, footer');
      label = 'tap:' + (section ? names.get(section) || sectionName(section, 0) : t.tagName.toLowerCase());
    }
    add({ k: 'click', l: label, t: since() });
    if (a) flush(); // the page may be about to go
  }, true);

  // FAQ questions opened.
  document.addEventListener('toggle', (event) => {
    const d = event.target;
    if (!d || d.tagName !== 'DETAILS' || !d.open) return;
    const summary = d.querySelector('summary');
    add({ k: 'faq', l: summary ? summary.textContent.trim().slice(0, 80) : '?', t: since() });
  }, true);

  // The video.
  document.addEventListener('play', (event) => {
    if (event.target.tagName === 'VIDEO') add({ k: 'video', l: 'play', t: since() });
  }, true);
  document.addEventListener('ended', (event) => {
    if (event.target.tagName === 'VIDEO') add({ k: 'video', l: 'ended', t: since() });
  }, true);

  // Scroll depth and time on screen.
  let deepest = 0;
  function measure() {
    const doc = document.documentElement;
    const height = Math.max(doc.scrollHeight, document.body ? document.body.scrollHeight : 0);
    if (height > 0) deepest = Math.max(deepest, Math.min(100, Math.round((window.scrollY + window.innerHeight) / height * 100)));
  }
  window.addEventListener('scroll', measure, { passive: true });
  window.addEventListener('load', measure);
  measure();

  let visibleMs = 0;
  let visibleSince = document.visibilityState === 'visible' ? performance.now() : null;
  function leave() {
    if (visibleSince != null) { visibleMs += performance.now() - visibleSince; visibleSince = null; }
    if (!started) return;
    measure();
    add({ k: 'leave', n: deepest, t: Math.round(visibleMs) });
    flush();
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') leave();
    else { visibleSince = performance.now(); begin(); }
  });
  window.addEventListener('pagehide', () => { if (visibleSince != null) leave(); });
})();
