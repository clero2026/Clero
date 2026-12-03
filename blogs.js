// Blogs page: the topic chips filter the "Latest articles" cards.
// Each card's <li> lists its topics in data-topics (space separated);
// each chip names one topic in data-filter ("all" shows every card).
(function () {
  const group = document.querySelector('[data-filter-group]');
  const list = document.getElementById('posts');
  const status = document.getElementById('filter-status');
  if (!group || !list) return;

  const chips = Array.from(group.querySelectorAll('button[data-filter]'));
  const cards = Array.from(list.querySelectorAll('li[data-topics]'));

  function applyFilter(filter) {
    let shown = 0;
    let entering = 0;
    cards.forEach((card) => {
      const match = filter === 'all' || card.dataset.topics.split(/\s+/).includes(filter);
      const wasHidden = card.hidden;
      card.hidden = !match;
      if (match) shown += 1;
      // Only cards that come back into the list fade in (blogs.css), one after another.
      if (match && wasHidden) {
        card.style.setProperty('--i', Math.min(entering, 4)); // stagger capped at 200 ms
        card.classList.remove('is-entering');
        void card.offsetWidth; // restart the animation if it is still running
        card.classList.add('is-entering');
        entering += 1;
      }
    });

    chips.forEach((chip) => {
      chip.setAttribute('aria-pressed', String(chip.dataset.filter === filter));
    });

    if (status) {
      const chip = chips.find((c) => c.dataset.filter === filter);
      const noun = shown === 1 ? 'article' : 'articles';
      status.textContent = filter === 'all'
        ? `Showing all ${shown} ${noun}`
        : `Showing ${shown} ${noun} in ${chip.textContent.trim()}`;
    }
  }

  list.addEventListener('animationend', (event) => {
    if (event.target.matches('li[data-topics]')) event.target.classList.remove('is-entering');
  });

  group.addEventListener('click', (event) => {
    const chip = event.target.closest('button[data-filter]');
    if (!chip) return;
    const filter = chip.dataset.filter;
    // Pressing the active topic again goes back to "All articles".
    const isActive = chip.getAttribute('aria-pressed') === 'true';
    applyFilter(isActive && filter !== 'all' ? 'all' : filter);
  });
})();
