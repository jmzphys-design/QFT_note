/* Advanced QFT lecture notes: page behaviour.
   - typesets the mathematics with KaTeX (the TeX source sits in .m / .md elements)
   - starts the interactive figures (registered in AQFT.widgets by widgets-p*.js)
   - moves between weeks without leaving the document when the pages are served over http(s)
     (the address then reads #w3, #w3-eq-14, ...); opened from disk, or in the "site" build for a
     static web host, links are plain page links. */
(function () {
  'use strict';
  const A = window.AQFT = window.AQFT || {};
  A.widgets = A.widgets || {};
  const root = document.documentElement;
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));

  // ---------- theme: the host page may set data-theme; otherwise the system setting applies
  A.isDark = function () {
    const t = root.dataset.theme;
    return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  };
  const themeListeners = [];
  A.onTheme = fn => themeListeners.push(fn);
  const themeBtn = $('#theme-toggle');
  function themeChanged() {
    if (themeBtn) themeBtn.textContent = A.isDark() ? 'Light theme' : 'Dark theme';
    themeListeners.forEach(fn => { try { fn(); } catch (e) { console.error(e); } });
  }
  try {
    const saved = localStorage.getItem('aqft-theme');
    if (saved && !root.dataset.theme) root.dataset.theme = saved;
  } catch (e) { /* storage may be unavailable */ }
  new MutationObserver(themeChanged).observe(root, {attributes: true, attributeFilter: ['data-theme']});
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', themeChanged);
  if (themeBtn) themeBtn.addEventListener('click', () => {
    const next = A.isDark() ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('aqft-theme', next); } catch (e) { /* ignore */ }
  });

  // ---------- mathematics
  A.renderMath = function (scope) {
    if (!window.katex) return;
    $$('.m:not(.done), .md:not(.done)', scope).forEach(el => {
      try {
        window.katex.render(el.textContent, el, {
          displayMode: el.classList.contains('md'), throwOnError: false,
          macros: window.AQFT_MACROS, strict: 'ignore'
        });
      } catch (e) { el.title = String(e); }
      el.classList.add('done');
    });
    A.fitMath(scope);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => A.fitMath(scope));     // widths change when the maths fonts arrive
  };
  // a display wider than the column is scaled down (to 72% at most); beyond that it scrolls
  A.fitMath = function (scope) {
    $$('.md.done', scope).forEach(el => {
      el.style.fontSize = '';
      const k = el.querySelector('.katex-html');
      if (!k || !el.clientWidth) return;
      const need = k.scrollWidth, avail = el.clientWidth;
      if (need > avail + 1) el.style.fontSize = Math.max(0.72, (avail - 2) / need) * 100 + '%';
    });
  };
  let fitTimer = 0;
  window.addEventListener('resize', () => { clearTimeout(fitTimer); fitTimer = setTimeout(() => A.fitMath(document), 150); });
  window.addEventListener('load', () => A.fitMath(document));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => A.fitMath(document));

  // ---------- interactive figures
  A.initWidgets = function (scope) {
    $$('figure.widget:not(.ready)', scope).forEach(fig => {
      const fn = A.widgets[fig.dataset.widget], stage = $('.stage', fig);
      fig.classList.add('ready');
      if (!fn) { stage.textContent = 'This interactive figure is not available in this copy of the notes.'; return; }
      try { fn(stage, fig); } catch (e) {
        stage.textContent = 'This interactive figure could not start (' + e.message + ').';
        console.error(e);
      }
    });
  };

  // ---------- section index: mark the section being read
  let spy = null;
  function watchSections() {
    if (spy) spy.disconnect();
    const links = new Map($$('#toc a').map(a => [a.getAttribute('href').slice(1), a]));
    if (!links.size || !('IntersectionObserver' in window)) return;
    spy = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        links.forEach(a => a.classList.remove('active'));
        const a = links.get(en.target.id);
        if (a) a.classList.add('active');
      });
    }, {rootMargin: '-15% 0px -75% 0px'});
    links.forEach((a, id) => { const el = document.getElementById(id); if (el) spy.observe(el); });
  }

  function boot(scope) {
    A.renderMath(scope);
    A.initWidgets(scope);
    watchSections();
  }

  // ---------- navigation
  // one document that swaps its content, unless opened from disk or built as a plain web site (data-nav="pages")
  const SPA = location.protocol !== 'file:' && document.body.dataset.nav !== 'pages';
  const origin = document.body.dataset.page;
  let current = origin;

  function target(hash) {
    const h = (hash || '').replace(/^#/, '');
    if (!h) return {page: origin, anchor: ''};
    if (h === 'home') return {page: 'index', anchor: ''};
    const m = /^w(\d{1,2})(?:-|$)/.exec(h);
    if (m) return {page: 'week' + m[1].padStart(2, '0'), anchor: h.indexOf('-') > 0 ? h : ''};
    return {page: current, anchor: h};
  }

  function swap(doc, page) {
    $('#main').innerHTML = $('#main', doc).innerHTML;
    $('#toc').innerHTML = $('#toc', doc).innerHTML;
    $('#crumb').textContent = $('#crumb', doc).textContent;
    document.body.dataset.page = current = page;
    document.body.dataset.part = doc.body.dataset.part;
    $$('#nav a').forEach(a => a.classList.toggle('here', a.getAttribute('href') === page + '.html'));
    boot($('#main'));
  }

  async function route() {
    const t = target(location.hash);
    if (t.page !== current) {
      const url = t.page + '.html' + (t.anchor ? '#' + t.anchor : '');
      if (!SPA) { location.replace(url); return; }
      let doc;
      try {
        const r = await fetch(t.page + '.html');
        if (!r.ok) throw new Error('HTTP ' + r.status);
        doc = new DOMParser().parseFromString(await r.text(), 'text/html');
        if (!$('#main', doc)) throw new Error('unexpected page');
      } catch (e) { location.replace(url); return; }
      swap(doc, t.page);
    }
    const el = t.anchor && document.getElementById(t.anchor);
    if (el) {
      el.scrollIntoView();
      el.classList.remove('flash');
      void el.offsetWidth;
      el.classList.add('flash');
    } else window.scrollTo(0, 0);
  }

  function closeNav() {
    document.body.classList.remove('nav-open');
    const b = $('#nav-toggle');
    if (b) b.setAttribute('aria-expanded', 'false');
  }
  const navBtn = $('#nav-toggle');
  if (navBtn) navBtn.addEventListener('click', () => {
    const open = document.body.classList.toggle('nav-open');
    navBtn.setAttribute('aria-expanded', String(open));
  });

  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const href = a.getAttribute('href');
    let h = null;
    if (href.charAt(0) === '#') h = href.slice(1);
    else if (SPA) {
      const m = /^(index|week(\d\d))\.html(?:#(.+))?$/.exec(href);
      if (m) h = m[3] || (m[1] === 'index' ? 'home' : 'w' + parseInt(m[2], 10));
    }
    if (h === null) return;                 // other sites, and page links when opened from disk
    e.preventDefault();
    closeNav();
    if (location.hash === '#' + h) route(); else location.hash = h;
  });
  window.addEventListener('hashchange', route);

  // ---------- start (keeps the reading position across a hot reload of the page)
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => ({y: Math.round(window.scrollY)}));
  function start(d) {
    themeChanged();
    boot(document);
    const back = () => { if (d && d.y) window.scrollTo(0, d.y); };
    if (location.hash) route().then(back); else back();
  }
  if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
})();
