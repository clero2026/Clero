// Contact page: the "Book a demo" card – validation, stepper, sending and the inline confirmation.
// The site has no server of its own, so a valid form is posted to Web3Forms, which emails it to
// heyclero@gmail.com. If no access key is set below, Send opens a pre-filled email instead.
(function () {
  'use strict';

  const form = document.getElementById('booking-form');
  if (!form) return;

  // Web3Forms access key for heyclero@gmail.com (free at web3forms.com). It is meant to sit in
  // public code: it can only deliver messages to that one inbox. Leave it empty to fall back to
  // opening a pre-filled email.
  const WEB3FORMS_KEY = '7e915050-b9e0-4732-a19f-1b0915b1f0a2';
  const ENDPOINT = 'https://api.web3forms.com/submit';
  const TIMEOUT_MS = 20000;

  const TO = 'heyclero@gmail.com';

  const card = document.getElementById('book-demo');
  const done = document.getElementById('booking-done');
  const doneTitle = document.getElementById('booking-done-title');
  const doneMailto = document.getElementById('done-mailto');
  const doneGmail = document.getElementById('done-gmail');
  const submitBtn = document.getElementById('booking-submit');
  const submitLabel = submitBtn.innerHTML;
  const sendError = document.getElementById('booking-send-error');
  const trap = document.getElementById('bk-trap');
  const steps = Array.from(card.querySelectorAll('.stepper__step'));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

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

  // ---------- Stepper: 1 Your details, 2 Send ----------
  let submitted = false;

  function setStep(step, state) {
    step.dataset.state = state;
    if (state === 'current') step.setAttribute('aria-current', 'step');
    else step.removeAttribute('aria-current');
    step.querySelector('.stepper__status').textContent =
      state === 'done' ? ' (done)' : state === 'current' ? ' (current step)' : '';
  }

  function updateStepper() {
    const detailsDone = rules.every((rule) => !messageFor(rule));
    setStep(steps[0], detailsDone ? 'done' : 'current');
    setStep(steps[1], submitted ? 'done' : detailsDone ? 'current' : 'upcoming');
  }

  // ---------- What gets sent ----------
  const value = (id) => document.getElementById(id).value.trim();
  const shopsText = () => {
    const shops = document.getElementById('bk-shops');
    return shops.options[shops.selectedIndex].text;
  };
  const subjectLine = () => `Demo request: ${value('bk-shop')}, ${value('bk-city')}`;

  // Web3Forms emails every field as a row, under these names.
  function payload() {
    return {
      access_key: WEB3FORMS_KEY,
      subject: subjectLine(),
      from_name: 'Clero website',
      Name: value('bk-name'),
      Shop: value('bk-shop'),
      'Phone / WhatsApp': value('bk-phone'),
      City: value('bk-city'),
      Shops: shopsText(),
    };
  }

  // The same details as a ready-to-send email (fallback when there is no key, or sending fails).
  function buildEmail() {
    const subject = subjectLine();
    const body = [
      'Hi Clero team,',
      '',
      'I would like a free demo of Clero.',
      '',
      `Name: ${value('bk-name')}`,
      `Shop: ${value('bk-shop')}`,
      `Phone / WhatsApp: ${value('bk-phone')}`,
      `City: ${value('bk-city')}`,
      `Shops: ${shopsText()}`,
      '',
      'Please call me to fix a time.',
    ].join('\r\n');
    const su = encodeURIComponent(subject);
    const b = encodeURIComponent(body);
    return {
      mailto: `mailto:${TO}?subject=${su}&body=${b}`,
      gmail: `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(TO)}&su=${su}&body=${b}`,
    };
  }

  // ---------- Submit ----------
  let sending = false;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (sending) return;
    let firstInvalid = null;

    rules.forEach((rule) => {
      const message = messageFor(rule);
      showError(rule.el, rule.error, message);
      if (message && !firstInvalid) firstInvalid = rule.el;
    });

    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }
    hideSendError();

    // A bot filled in the hidden field: look as if it worked, send nothing.
    if (trap.value) return showDone('sent');

    if (!WEB3FORMS_KEY) {
      showDone('email');
      // Open the pre-filled email (same link as "Try again"), still inside the click on Send.
      doneMailto.click();
      return;
    }
    send();
  });

  async function send() {
    setSending(true);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload()),
        signal: controller.signal,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.message || `HTTP ${res.status}`);
      showDone('sent');
    } catch (err) {
      showSendError();
    } finally {
      clearTimeout(timer);
      setSending(false);
    }
  }

  function setSending(on) {
    sending = on;
    submitBtn.disabled = on;
    submitBtn.innerHTML = on ? 'Sending…' : submitLabel;
    form.setAttribute('aria-busy', String(on));
  }

  // Sending failed (no internet, timeout, service error): keep the form as it is and offer email.
  function showSendError() {
    const link = document.createElement('a');
    link.href = buildEmail().mailto;
    link.textContent = 'send it by email';
    sendError.replaceChildren(
      'Sorry, your request didn’t go through. Check your internet and press Send again, or ',
      link,
      ' instead.'
    );
    sendError.hidden = false;
  }

  function hideSendError() {
    sendError.hidden = true;
    sendError.replaceChildren();
  }

  // mode "sent": the request reached our inbox. mode "email": a pre-filled email was opened.
  function showDone(mode) {
    const email = buildEmail();
    done.querySelectorAll('.done-name').forEach((el) => { el.textContent = value('bk-name').split(/\s+/)[0]; });
    done.querySelectorAll('.done-phone').forEach((el) => { el.textContent = value('bk-phone'); });
    done.querySelectorAll('[data-when]').forEach((el) => { el.hidden = el.dataset.when !== mode; });
    doneMailto.href = email.mailto;
    doneGmail.href = email.gmail;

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
  updateStepper();
})();
