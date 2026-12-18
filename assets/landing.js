// The landing pages' script (index.html and en/index.html): store links that carry an ad's tags,
// the header's download button, the header shadow, the reveal on scroll, and the footer's
// language link, which records the visitor's choice for this visit (route.js reads it).
(function () {
  const header = document.getElementById('top');
  // A visitor who came from an ad carries its tags on to the store, so the store's own reports
  // can tell (Google Play: the install referrer; App Store: the campaign token, ct).
  const query = new URLSearchParams(location.search);
  const tags = new URLSearchParams();
  ['utm_source', 'utm_medium', 'utm_campaign'].forEach((key) => { if (query.get(key)) tags.set(key, query.get(key)); });
  if ([...tags].length) {
    const ct = (tags.get('utm_campaign') || tags.get('utm_source') || '').slice(0, 40);
    document.querySelectorAll('a.store-play').forEach((a) => { a.href += '&referrer=' + encodeURIComponent(tags.toString()); });
    if (ct) document.querySelectorAll('a.store-apple').forEach((a) => { a.href += (a.href.includes('?') ? '&' : '?') + 'ct=' + encodeURIComponent(ct) + '&mt=8'; });
  }
  // The header's download button goes straight to the phone's store; elsewhere it scrolls to both.
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const store = ios ? '.store-apple' : /Android/.test(ua) ? '.store-play' : null;
  if (store) document.getElementById('get-app').href = document.querySelector(store).href;
  addEventListener('scroll', () => header.classList.toggle('scrolled', scrollY > 8), { passive: true });
  // The header's download button hides while store buttons are on screen (user, 2026-12-17):
  // next to two big store badges it says nothing; once they scroll away, it is the way to download.
  if ('IntersectionObserver' in window) {
    const inView = new Set();
    const watch = new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? inView.add(e.target) : inView.delete(e.target)));
      header.classList.toggle('stores-in-view', inView.size > 0);
    });
    document.querySelectorAll('main .stores').forEach((el) => watch.observe(el));
  }
  document.querySelectorAll('a[data-switch]').forEach((a) => a.addEventListener('click', () => {
    try { sessionStorage.setItem('sayloo-page', a.dataset.switch); } catch (e) { /* storage blocked */ }
  }));
  // Text is hidden only once this script runs, so a failed script never hides it.
  let waiting = [...document.querySelectorAll('.reveal')];
  const check = () => {
    const limit = innerHeight * 0.95;
    waiting = waiting.filter((el) => {
      if (el.getBoundingClientRect().top < limit) { el.classList.add('in'); return false; }
      return true;
    });
  };
  document.documentElement.classList.add('js');
  check();
  addEventListener('scroll', check, { passive: true });
  addEventListener('resize', check);
  // Never leave anything hidden (print, odd browsers, jumping to an anchor).
  setTimeout(() => waiting.forEach((el) => el.classList.add('in')), 4000);
})();
