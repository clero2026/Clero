// About page: FAQ accordion and the "How it works" scroll progress.

// FAQ: each question opens and closes its answer. The first answer starts open.
(function () {
  const list = document.querySelector('.faq__list');
  if (!list) return;
  const items = Array.from(list.querySelectorAll('.faq__item'));

  function setOpen(item, open) {
    item.querySelector('.faq__q').setAttribute('aria-expanded', String(open));
    item.classList.toggle('is-closed', !open);
  }

  list.classList.add('is-accordion');
  items.forEach((item, i) => {
    setOpen(item, i === 0);
    const btn = item.querySelector('.faq__q');
    btn.addEventListener('click', () => setOpen(item, btn.getAttribute('aria-expanded') !== 'true'));
  });
  // Turn transitions on only after the starting state is painted, so nothing collapses on load.
  requestAnimationFrame(() => requestAnimationFrame(() => list.classList.add('is-ready')));
})();

// How it works: as a row of steps moves up the screen, each number lights up in turn and the
// line to the next step fills. Steps that sit side by side form one row; stacked steps are their own row.
(function () {
  const list = document.querySelector('.steps__list');
  if (!list || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const steps = Array.from(list.querySelectorAll('.step'));
  const lines = steps.map((s) => s.querySelector('.step__line'));
  list.classList.add('is-scrub');

  let ticking = false;
  function update() {
    ticking = false;
    const vh = window.innerHeight;
    const rows = [];
    steps.forEach((step, i) => {
      const top = step.getBoundingClientRect().top;
      const row = rows.find((r) => Math.abs(r.top - top) < 4);
      if (row) row.idx.push(i);
      else rows.push({ top, idx: [i] });
    });
    rows.forEach((row) => {
      // 0 when the row's top reaches 85% down the screen, 1 when it reaches 45%.
      const p = Math.min(1, Math.max(0, (vh * 0.85 - row.top) / (vh * 0.4)));
      const t = p * (row.idx.length - 1);
      row.idx.forEach((i, j) => {
        steps[i].classList.toggle('is-on', p > 0 && t >= j - 0.001);
        if (lines[i]) lines[i].style.setProperty('--fill', String(Math.min(1, Math.max(0, t - j))));
      });
    });
  }
  function request() {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', request);
  update();
})();
