// Why Clero page: the mission statement lights up word by word as it scrolls up the screen.
(function () {
  const st = document.querySelector('.mission__statement');
  if (!st || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const lines = Array.from(st.children);

  // Screen readers get the sentence once, in one piece; the split-up words are hidden from them.
  const whole = document.createElement('span');
  whole.className = 'visually-hidden';
  whole.textContent = lines.map((l) => l.textContent.trim()).join(' ');

  const words = [];
  lines.forEach((line) => {
    const parts = line.textContent.trim().split(/\s+/);
    line.textContent = '';
    parts.forEach((text, i) => {
      const w = document.createElement('span');
      w.className = 'mission__word';
      w.textContent = text;
      line.append(w);
      if (i < parts.length - 1) line.append(' ');
      words.push(w);
    });
    line.setAttribute('aria-hidden', 'true');
  });
  st.prepend(whole);
  st.classList.add('is-scrub');

  let lit = -1;
  let ticking = false;
  function update() {
    ticking = false;
    const r = st.getBoundingClientRect();
    const vh = window.innerHeight;
    // Starts when the statement's top is 80% down the screen; done when its bottom is ~45% down.
    const p = Math.min(1, Math.max(0, (vh * 0.8 - r.top) / (vh * 0.35 + r.height)));
    const n = Math.round(p * words.length);
    if (n === lit) return;
    lit = n;
    words.forEach((w, i) => w.classList.toggle('is-lit', i < n));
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
