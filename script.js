// Modules section: switch the panel when a tab is chosen (click or arrow keys).
(function () {
  const tabs = Array.from(document.querySelectorAll('.tabs [role="tab"]'));
  if (!tabs.length) return;

  // A white tile slides behind the selected tab (styles in home.css).
  const tablist = tabs[0].parentElement;
  const thumb = document.createElement('span');
  thumb.className = 'tabs__thumb';
  thumb.setAttribute('aria-hidden', 'true');
  tablist.prepend(thumb);
  tablist.classList.add('tabs--thumb');

  function placeThumb() {
    const tab = tabs.find((t) => t.getAttribute('aria-selected') === 'true') || tabs[0];
    thumb.style.width = `${tab.offsetWidth}px`;
    thumb.style.height = `${tab.offsetHeight}px`;
    // offsetTop too, so it also follows the tabs onto their second row on tablets and phones
    thumb.style.transform = `translate(${tab.offsetLeft}px, ${tab.offsetTop}px)`;
  }
  placeThumb();
  // Only animate after the first placement, so the tile does not fly in on page load.
  requestAnimationFrame(() => requestAnimationFrame(() => tablist.classList.add('is-ready')));
  if ('ResizeObserver' in window) new ResizeObserver(placeThumb).observe(tablist);
  if (document.fonts) document.fonts.ready.then(placeThumb);

  function select(tab, focus) {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
    placeThumb();
    if (focus) tab.focus();
  }

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(tab));
    tab.addEventListener('keydown', (e) => {
      const keys = {
        ArrowRight: tabs[(i + 1) % tabs.length],
        ArrowLeft: tabs[(i - 1 + tabs.length) % tabs.length],
        Home: tabs[0],
        End: tabs[tabs.length - 1],
      };
      const next = keys[e.key];
      if (next) {
        e.preventDefault();
        select(next, true);
      }
    });
  });

  // Hidden panels' photos are lazy; warm them up once the page has loaded so switching is instant.
  window.addEventListener('load', () => {
    document.querySelectorAll('.mod__panel img[loading="lazy"]').forEach((img) => {
      const pre = new Image();
      pre.src = img.src;
    });
  });
})();

// Final CTA: one glint runs across the big wordmark the first time it comes into view.
(function () {
  const mark = document.querySelector('.cta__wordmark');
  if (!mark || !('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const io = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) {
      mark.classList.add('is-lit');
      io.disconnect();
    }
  }, { threshold: 0.6 });
  io.observe(mark);
})();
