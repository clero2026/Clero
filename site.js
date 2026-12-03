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

// Shared on every page: the nav tucks away while scrolling down and returns as a slim bar
// when scrolling up (styles in base.css, "Floating nav").
(function () {
  const nav = document.querySelector('.nav');
  const inner = nav && nav.querySelector('.nav__inner');
  if (!inner) return;

  let floating = false;
  let shown = false;
  let lastY = window.scrollY;
  let ticking = false;

  // Switching between "in the page" and "floating" must never animate: the bar would
  // visibly slide at the top of the screen. Only show/hide animates.
  function setFloating(on) {
    if (on === floating) return;
    floating = on;
    nav.classList.add('is-instant');
    nav.classList.toggle('is-floating', on);
    if (!on) setShown(false);
    void inner.offsetHeight;
    nav.classList.remove('is-instant');
  }
  function setShown(on) {
    if (on === shown) return;
    shown = on;
    nav.classList.toggle('is-shown', on);
  }

  function update() {
    ticking = false;
    const y = window.scrollY;
    const dy = y - lastY;
    if (y > 0 && Math.abs(dy) < 6) return; // ignore tiny jitter; deltas add up until they count
    lastY = y;
    const navBottom = nav.offsetTop + nav.offsetHeight;

    if (y <= 0) return setFloating(false);
    if (y <= navBottom) {
      // The nav's own place is still on screen: keep a shown bar only while scrolling up.
      if (!shown || dy > 0) setFloating(false);
      return;
    }
    setFloating(true);
    setShown(dy < 0 || nav.classList.contains('is-open'));
  }

  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }, { passive: true });

  // Opened part-way down the page (e.g. contact.html#book-demo): start tucked away.
  if (lastY > nav.offsetTop + nav.offsetHeight) setFloating(true);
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
    ['.modules__title', 'rise'], ['.tabs', 'rise'],
    ['.banner__copy', 'stagger'],
    ['.strip__head', 'stagger'], ['.strip__list', 'stagger'],
    ['.reader__copy', 'stagger'], ['.specs', 'stagger'],
    ['.seo__head', 'stagger'], ['.seo__cols', 'stagger'],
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
