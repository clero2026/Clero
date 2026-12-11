// Shared on every page: the phone-size menu button in the nav.
(function () {
  const nav = document.querySelector('.nav');
  const toggle = nav && nav.querySelector('.nav__toggle');
  if (!toggle) return;

  function setOpen(open) {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }

  toggle.addEventListener('click', () => setOpen(!nav.classList.contains('is-open')));
  nav.querySelectorAll('.nav__links a').forEach((a) => a.addEventListener('click', () => setOpen(false)));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) {
      setOpen(false);
      toggle.focus();
    }
  });
})();

// Shared on every page: the nav stays fixed at the top; once the page scrolls it gets a solid
// background (styles in base.css, "Fixed nav").
(function () {
  const nav = document.querySelector('.nav');
  if (!nav) return;
  let ticking = false;

  function update() {
    ticking = false;
    nav.classList.toggle('is-scrolled', window.scrollY > 4);
  }

  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }, { passive: true });
  update();
})();

// Every section: blocks below the first screen arrive as they scroll into view
// (styles in base.css, "Section interactions"). rise = the block lifts into place,
// stagger = its items arrive one after another, pop = small pieces scale in.
// Photos and screenshots are deliberately left out: they never animate.
(function () {
  if (!('IntersectionObserver' in window)) return;
  const groups = [
    // shared
    ['.cta-band__inner', 'stagger'], ['.footer__info', 'stagger'], ['.footer__bottom', 'rise'],
    // home
    ['.why__head', 'stagger'], ['.why__col', 'stagger'],
    ['.modules__title', 'rise'], ['.tabs', 'rise'], ['.mod__copy', 'stagger'],
    ['.strip__head', 'stagger'], ['.strip__list', 'stagger'],
    ['.reader__copy', 'stagger'], ['.specs', 'stagger'],
    ['.seo__head', 'stagger'], ['.seo__cols', 'stagger'],
    ['.train__head', 'rise'], ['.train__cards', 'stagger'], ['.train__foot', 'rise'],
    ['.blogs__head', 'stagger'], ['.posts', 'stagger'], ['.cta', 'stagger'],
    // about
    ['.story__text', 'stagger'],
    ['.steps__title', 'rise'], ['.steps > .container > .btn', 'rise'],
    ['.integrations__head', 'stagger'], ['.orbit__pills', 'pop'],
    ['.features__head', 'stagger'], ['.features__grid', 'stagger'],
    ['.details__title', 'rise'], ['.details__row', 'stagger'],
    ['.promise__title', 'rise'], ['.promise__cols', 'stagger'],
    ['.faq__intro', 'stagger'], ['.faq__list', 'stagger'],
    // why us
    ['.compare__head', 'stagger'], ['.compare__table tbody', 'stagger'],
    ['.flow__title', 'stagger'], ['.flow__steps', 'stagger'],
    ['.reasons__intro', 'stagger'], ['.reasons__list', 'stagger'],
    ['.mission__eyebrow', 'rise'],
    // blogs
    ['.latest__head', 'stagger'], ['.latest__more', 'rise'],
    // contact
    ['.c-info > .eyebrow', 'rise'], ['.c-info__title', 'rise'], ['.c-info__lead', 'rise'],
    ['.c-cards', 'stagger'], ['.c-info__sub', 'rise'], ['.c-checklist', 'stagger'], ['.booking', 'rise'],
    ['.next__head', 'stagger'], ['.next__steps', 'stagger'],
  ];
  const kinds = ['rv-rise', 'rv-stagger', 'rv-pop'];

  function reveal(el) {
    el.classList.add('rv-in');
    // Once everything has arrived, drop the classes so the block is back to its plain styles.
    setTimeout(() => {
      el.classList.remove('rv-in', ...kinds);
      Array.from(el.children).forEach((c) => c.style.removeProperty('--rv-i'));
    }, 1500 + Math.min(el.children.length, 8) * 250);
  }

  // A block arrives once a quarter of it is on screen, or a tenth of the screen's height of it
  // for tall blocks. (Measuring against the full viewport means rows at the very end of the
  // page, which can never scroll higher, still arrive.)
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      if (entry.intersectionRatio < 0.25 && entry.intersectionRect.height < window.innerHeight * 0.1) return;
      io.unobserve(entry.target);
      reveal(entry.target);
    });
  }, { threshold: [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.5, 1] });

  const fold = window.innerHeight * 0.92;
  groups.forEach(([selector, kind]) => {
    document.querySelectorAll(selector).forEach((el) => {
      if (kinds.some((k) => el.classList.contains(k))) return;
      if (!el.getClientRects().length) return; // not shown at this screen size
      if (el.getBoundingClientRect().top < fold) return; // already on screen (or above it): leave as is
      el.classList.add(`rv-${kind}`);
      if (kind === 'stagger' || kind === 'pop') {
        Array.from(el.children).forEach((c, i) => c.style.setProperty('--rv-i', String(Math.min(i, 7))));
      }
      io.observe(el);
    });
  });

  // Looping details (the orbit's turning rings) only run while their section is on screen.
  const live = new IntersectionObserver((entries) => {
    entries.forEach((e) => e.target.classList.toggle('is-live', e.isIntersecting));
  });
  document.querySelectorAll('.orbit').forEach((el) => live.observe(el));
})();

// Dark tiles: a soft light follows the pointer across the tile (styles in base.css).
(function () {
  document.querySelectorAll('.spec, .dcard--dark').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });
})();

// Shared on every page: email links. On a computer, a mailto: link only works if the PC has an
// email app set up, which many people don't (their mail lives in Gmail in the browser). So on
// mouse-driven screens a plain click opens a Gmail "new message" window in a new tab instead, with
// the same To, subject and body. Phones and tablets keep the normal mailto: (their mail app opens).
// Ctrl/Cmd/Shift/middle clicks are left alone.
(function () {
  const desktop = window.matchMedia('(hover: hover) and (pointer: fine)');

  function gmailUrl(mailto) {
    const [address, query = ''] = mailto.replace(/^mailto:/i, '').split('?');
    const params = new URLSearchParams(query);
    const out = new URLSearchParams({ view: 'cm', fs: '1', to: decodeURIComponent(address) });
    if (params.get('subject')) out.set('su', params.get('subject'));
    if (params.get('body')) out.set('body', params.get('body'));
    return `https://mail.google.com/mail/?${out.toString()}`;
  }

  document.addEventListener('click', (e) => {
    if (!desktop.matches || e.defaultPrevented) return;
    if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const link = e.target.closest && e.target.closest('a[href^="mailto:" i]');
    if (!link) return;
    e.preventDefault();
    window.open(gmailUrl(link.getAttribute('href')), '_blank', 'noopener');
  });
})();
