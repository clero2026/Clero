// Contact page: the "Book a demo" card – calendar, time slots, stepper, validation and
// the inline confirmation. There is no backend: nothing typed here leaves the browser.
(function () {
  'use strict';

  const form = document.getElementById('booking-form');
  if (!form) return;

  const BOOKABLE_DAYS = 30;     // people can book any of the next 30 working days
  const CLOSED_WEEKDAYS = [0];  // Sunday: no demos
  const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
    'August', 'September', 'October', 'November', 'December'];

  const card = document.getElementById('book-demo');
  const done = document.getElementById('booking-done');
  const doneTitle = document.getElementById('booking-done-title');
  const grid = document.getElementById('cal-grid');
  const monthLabel = document.getElementById('cal-month');
  const prevBtn = document.getElementById('cal-prev');
  const nextBtn = document.getElementById('cal-next');
  const timesDay = document.getElementById('times-day');
  const summaryValue = document.getElementById('summary-value');
  const dateInput = document.getElementById('bk-date');
  const dateError = document.getElementById('date-error');
  const timeError = document.getElementById('time-error');
  const timeInputs = Array.from(form.querySelectorAll('input[name="time"]'));
  const steps = Array.from(card.querySelectorAll('.stepper__step'));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const shortDay = (d) => `${WEEKDAYS[d.getDay()].slice(0, 3)}, ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`;
  const longDay = (d) => `${WEEKDAYS[d.getDay()].slice(0, 3)}, ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  const monthIndex = (d) => d.getFullYear() * 12 + d.getMonth();

  // ---------- Bookable dates: the next N working days, starting tomorrow ----------
  const bookable = [];
  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);
  while (bookable.length < BOOKABLE_DAYS) {
    cursor.setDate(cursor.getDate() + 1);
    if (!CLOSED_WEEKDAYS.includes(cursor.getDay())) bookable.push(new Date(cursor));
  }
  const bookableIso = new Set(bookable.map(iso));
  const firstDay = bookable[0];
  const lastDay = bookable[bookable.length - 1];

  let selectedDate = firstDay;   // the first free working day is preselected
  let selectedTime = null;       // { value, label }
  let view = new Date(firstDay.getFullYear(), firstDay.getMonth(), 1);
  let submitted = false;

  // ---------- Calendar ----------
  function renderMonth() {
    const y = view.getFullYear();
    const m = view.getMonth();
    monthLabel.textContent = `${MONTHS[m]} ${y}`;

    const offset = (view.getDay() + 6) % 7;            // weeks start on Monday
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const cells = Math.ceil((offset + daysInMonth) / 7) * 7;
    const selectedIso = selectedDate ? iso(selectedDate) : '';
    const frag = document.createDocumentFragment();

    for (let i = 0; i < cells; i++) {
      const d = new Date(y, m, 1 - offset + i);
      if (d.getMonth() !== m) {
        const filler = document.createElement('span');
        filler.className = 'cal__day is-outside';
        filler.setAttribute('aria-hidden', 'true');
        filler.textContent = pad(d.getDate());
        frag.appendChild(filler);
        continue;
      }

      const value = iso(d);
      const open = bookableIso.has(value);
      const label = document.createElement('label');
      label.className = open ? 'cal__day' : 'cal__day is-disabled';

      const input = document.createElement('input');
      input.type = 'radio';
      input.name = 'day';
      input.value = value;
      input.className = 'visually-hidden';
      input.disabled = !open;
      input.checked = open && value === selectedIso;
      input.setAttribute('aria-describedby', 'date-error');

      const num = document.createElement('span');
      num.className = 'cal__num';
      num.setAttribute('aria-hidden', 'true');
      num.textContent = pad(d.getDate());

      const name = document.createElement('span');
      name.className = 'visually-hidden';
      name.textContent = `${WEEKDAYS[d.getDay()]} ${d.getDate()} ${MONTHS[m]}${open ? '' : ', not available'}`;

      label.append(input, num, name);
      frag.appendChild(label);
    }

    grid.replaceChildren(frag);
    prevBtn.disabled = monthIndex(view) <= monthIndex(firstDay);
    nextBtn.disabled = monthIndex(view) >= monthIndex(lastDay);
  }

  function changeMonth(delta, button) {
    view = new Date(view.getFullYear(), view.getMonth() + delta, 1);
    renderMonth();
    if (button.disabled) (button === prevBtn ? nextBtn : prevBtn).focus();
  }

  prevBtn.addEventListener('click', () => changeMonth(-1, prevBtn));
  nextBtn.addEventListener('click', () => changeMonth(1, nextBtn));

  grid.addEventListener('change', (e) => {
    const input = e.target;
    if (input.name !== 'day') return;
    const [y, m, d] = input.value.split('-').map(Number);
    selectedDate = new Date(y, m - 1, d);
    showError(null, dateError, '');
    refresh();
  });

  timeInputs.forEach((input) => {
    input.addEventListener('change', () => {
      selectedTime = { value: input.value, label: input.dataset.label };
      showError(null, timeError, '');
      refresh();
    });
  });

  // ---------- Fields and validation ----------
  function phoneDigits(raw) {
    const trimmed = raw.trim();
    const international = trimmed.startsWith('+');
    let digits = trimmed.replace(/\D/g, '');
    if (international && !digits.startsWith('91')) return { digits, international: true };
    if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
    if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
    return { digits, international: false };
  }

  const rules = [
    { id: 'bk-name', check: (v) => (v ? '' : 'Please enter your name.') },
    { id: 'bk-shop', check: (v) => (v ? '' : 'Please enter your shop name.') },
    {
      id: 'bk-phone',
      check: (v) => {
        if (!v) return 'Please enter your phone or WhatsApp number.';
        const { digits, international } = phoneDigits(v);
        const ok = international ? digits.length >= 8 && digits.length <= 15 : digits.length === 10;
        return ok ? '' : 'Please enter a 10-digit number, for example 98765 43210.';
      },
    },
    { id: 'bk-city', check: (v) => (v ? '' : 'Please enter your city.') },
    { id: 'bk-shops', check: (v) => (v ? '' : 'Please choose how many shops you run.') },
  ].map((rule) => {
    const el = document.getElementById(rule.id);
    return { el, error: document.getElementById(`${rule.id}-error`), check: rule.check };
  });

  const messageFor = (rule) => rule.check(rule.el.value.trim());

  function showError(control, errorEl, message) {
    errorEl.textContent = message;
    errorEl.hidden = !message;
    if (!control) return;
    if (message) control.setAttribute('aria-invalid', 'true');
    else control.removeAttribute('aria-invalid');
  }

  rules.forEach((rule) => {
    const update = () => {
      // Once a field has been flagged, re-check it as the person types so the error clears.
      if (rule.el.getAttribute('aria-invalid') === 'true') showError(rule.el, rule.error, messageFor(rule));
      updateStepper();
    };
    rule.el.addEventListener('input', update);
    rule.el.addEventListener('change', update);
    rule.el.addEventListener('blur', () => {
      if (rule.el.value.trim()) showError(rule.el, rule.error, messageFor(rule));
    });
  });

  // ---------- Stepper + summary ----------
  function setStep(step, state) {
    step.dataset.state = state;
    if (state === 'current') step.setAttribute('aria-current', 'step');
    else step.removeAttribute('aria-current');
    step.querySelector('.stepper__status').textContent =
      state === 'done' ? ' (done)' : state === 'current' ? ' (current step)' : '';
  }

  function updateStepper() {
    const detailsDone = rules.every((rule) => !messageFor(rule));
    const timeDone = Boolean(selectedDate && selectedTime);
    setStep(steps[0], detailsDone ? 'done' : 'current');
    setStep(steps[1], timeDone ? 'done' : detailsDone ? 'current' : 'upcoming');
    setStep(steps[2], submitted ? 'done' : detailsDone && timeDone ? 'current' : 'upcoming');
  }

  function refresh() {
    dateInput.value = selectedDate ? iso(selectedDate) : '';
    timesDay.textContent = selectedDate ? ` · ${shortDay(selectedDate)}` : '';

    summaryValue.textContent = selectedDate ? `${longDay(selectedDate)} · ` : '';
    if (selectedTime) {
      summaryValue.append(selectedTime.label);
    } else {
      const hint = document.createElement('span');
      hint.className = 'summary__muted';
      hint.textContent = selectedDate ? 'pick a time' : 'Pick a date and time';
      summaryValue.append(hint);
    }
    updateStepper();
  }

  // ---------- Submit ----------
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    let firstInvalid = null;

    rules.forEach((rule) => {
      const message = messageFor(rule);
      showError(rule.el, rule.error, message);
      if (message && !firstInvalid) firstInvalid = rule.el;
    });

    if (!selectedDate) {
      showError(null, dateError, 'Please pick a date for your demo.');
      if (!firstInvalid) firstInvalid = grid.querySelector('input:not(:disabled)') || nextBtn;
    }
    if (!selectedTime) {
      showError(null, timeError, 'Please pick a time for your demo.');
      if (!firstInvalid) firstInvalid = timeInputs[0];
    }

    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }
    handleSuccess();
  });

  function handleSuccess() {
    // Backend / WhatsApp hook: no server yet, so nothing is sent. To take real bookings, send
    // new FormData(form) (name, shop, phone, city, shops, date, time) to a booking endpoint here,
    // or open https://wa.me/919970811984?text=<booking summary>, then show the confirmation.
    const name = document.getElementById('bk-name').value.trim();
    document.getElementById('done-name').textContent = name.split(/\s+/)[0];
    document.getElementById('done-when').textContent = `${longDay(selectedDate)} · ${selectedTime.label}`;
    document.getElementById('done-phone').textContent = document.getElementById('bk-phone').value.trim();

    submitted = true;
    form.hidden = true;
    done.hidden = false;
    updateStepper();
    doneTitle.focus({ preventScroll: true });
    card.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
  }

  document.getElementById('booking-edit').addEventListener('click', () => {
    submitted = false;
    done.hidden = true;
    form.hidden = false;
    updateStepper();
    document.getElementById('bk-name').focus();
  });

  // ---------- Start ----------
  renderMonth();
  refresh();
  // Announce later month changes and slot choices, but not the initial fill on page load.
  monthLabel.setAttribute('aria-live', 'polite');
  summaryValue.setAttribute('aria-live', 'polite');
})();
