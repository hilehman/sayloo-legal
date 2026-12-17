// Sends each visitor to the landing page for them (user, 2026-12-17): a device on Israeli time
// gets the Hebrew page about learning English (sayloo.app/), whatever its language, since an
// Israeli parent nearly always reads Hebrew and wants English for the kids; every other device
// gets the English page about learning Hebrew (sayloo.app/en/). The time zone is the same signal
// the cookie banner uses (consent.js): no network, nothing stored about the visitor.
//
// The footer's language link (landing.js) records a deliberate choice for this visit only
// (sessionStorage), which wins. Crawlers and link previews stay on the page they asked for, so
// search engines index both pages. Loaded at the top of <head>, before the page draws, with
// data-page="he" or "en" saying which page this is.
(function () {
  'use strict';
  var me = document.currentScript;
  var page = me && me.dataset.page;
  if (!page) return;
  try {
    if (/bot|crawl|spider|slurp|facebookexternalhit|preview|lighthouse/i.test(navigator.userAgent)) return;
    var pick = null;
    try { pick = sessionStorage.getItem('sayloo-page'); } catch (e) { /* storage blocked */ }
    var tz = '';
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { /* unknown */ }
    var want = pick === 'he' || pick === 'en' ? pick
      : !tz ? page
      : /^Asia\/(Jerusalem|Tel_Aviv)$/.test(tz) ? 'he' : 'en';
    if (want === page) return;
    location.replace((page === 'en' ? '../' : 'en/') + location.search + location.hash);
  } catch (e) { /* stay on this page */ }
})();
