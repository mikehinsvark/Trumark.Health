/* Trumark Health calculator. All figures are illustrative estimates. */
(function () {
  'use strict';

  const DEFAULTS = Object.freeze({ n: 50, ft: 80, m: 5 });
  const EMPLOYEE_PRESETS = [20, 50, 100, 250, 500, 1000, 2500, 5000, 10000];
  const MULTIPLE_PRESETS = [3, 5, 8, 10, 15];
  const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  const count = new Intl.NumberFormat('en-US');
  const usd = value => money.format(value);
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  function numeric(value, fallback) {
    if (typeof value !== 'number' && typeof value !== 'string') return fallback;
    if (typeof value === 'string' && value.trim() === '') return fallback;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  }

  function normalize(value) {
    const source = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
    return {
      n: clamp(Math.round(numeric(source.n, DEFAULTS.n)), 20, 100000),
      ft: clamp(Math.round(numeric(source.ft, DEFAULTS.ft) / 5) * 5, 0, 100),
      m: clamp(Math.round(numeric(source.m, DEFAULTS.m) * 2) / 2, 1, 20)
    };
  }

  function calc(value) {
    const state = normalize(value);
    const ftN = Math.round(state.n * state.ft / 100);
    const ptN = state.n - ftN;
    const ftS = ftN * 850;
    const ptS = ptN * 650;
    const annual = ftS + ptS;
    const teamLo = ftN * 1000 + ptN * 600;
    const teamHi = ftN * 1200 + ptN * 750;
    return {
      ...state, ftN, ptN, ftS, ptS, annual,
      monthly: annual / 12, per: annual / state.n,
      five: annual * 5, ten: annual * 10,
      teamLo, teamHi, teamMonthlyLo: teamLo / 12, teamMonthlyHi: teamHi / 12,
      valuation: annual * state.m
    };
  }

  function summary(value, refid) {
    const r = calc(value);
    const video = new URL('https://trumark.health/calculator/#video');
    if (/^AA\d{4}$/.test(refid)) video.searchParams.set('refid', refid);
    return `Trumark Health — Section 125 Savings Estimate
Employees: ${count.format(r.n)} (${count.format(r.ftN)} full-time, ${count.format(r.ptN)} part-time)
Estimated annual employer payroll tax savings: ${usd(r.annual)} (${usd(r.monthly)}/month, ${usd(r.five)} over 5 years, ${usd(r.ten)} over 10 years)
Average annual savings per employee: ${usd(r.per)}
Potential business value increase: ${usd(r.valuation)} (at a ${r.m.toFixed(1)}× earnings multiple)
Potential employee take-home pay: full-time +$83–$100/month (+$1,000–$1,200/year); part-time +$50–$63/month (+$600–$750/year). Across the team: ${usd(r.teamMonthlyLo)}–${usd(r.teamMonthlyHi)} per month and ${usd(r.teamLo)}–${usd(r.teamHi)} per year.
The illustrated plan is designed for $0 employee out-of-pocket cost, subject to eligibility and plan terms.
Benefits described in the program materials: 24/7 virtual urgent care, $0-copay prescriptions on 1,000+ medications, hospital indemnity up to $1,000/day, critical illness $2,500, accident $1,000, ER & ambulance up to $500, surgery & anesthesia, behavioral health, family telemedicine, Zig Ziglar life coaching, and virtual vet care.
Watch the 85-second video: ${video.href}
Estimates only; not guaranteed. Savings and take-home pay vary by eligibility, participation, wages, plan terms, and tax treatment. Benefit amounts shown are plan maximums and may vary by plan design. Multi-year figures assume the same workforce and annual savings; they do not account for future changes.
Multiples vary by industry, size, growth and market conditions. Use the multiple your CPA, banker or M&A advisor uses for your business.`;
  }

  if (typeof module === 'object' && module.exports) {
    module.exports = { DEFAULTS, normalize, calc, summary, usd };
  }
  if (typeof document === 'undefined') return;

  function boot() {
    const $ = id => document.getElementById(id);
    if (!$('emp')) return;
    const write = (id, value) => { const element = $(id); if (element) element.textContent = value; };
    const on = (id, event, listener) => { const element = $(id); if (element) element.addEventListener(event, listener); };
    const range = (low, high) => `+${usd(low)} – ${usd(high)}`;
    let state = { ...DEFAULTS };
    let announcementTimer;
    try { state = normalize(JSON.parse(localStorage.getItem('tmh-calc') || 'null')); } catch (_) { /* Storage is optional. */ }

    if ($('chips')) $('chips').innerHTML = EMPLOYEE_PRESETS.map(n => `<button type="button" class="chip" data-n="${n}" aria-pressed="false">${count.format(n)}</button>`).join('');
    if ($('mchips')) $('mchips').innerHTML = MULTIPLE_PRESETS.map(m => `<button type="button" class="chip" data-m="${m}" aria-pressed="false">${m}×</button>`).join('');

    function fitMoney(id, value) {
      const element = $(id);
      if (!element) return;
      const formatted = usd(value);
      element.textContent = formatted;
      element.dataset.digits = String(formatted.length);
      // Size long amounts against their card, not the viewport. Reserving room
      // for the annual suffix also protects two-column tablet layouts.
      const estimatedEmWidth = Array.from(formatted).reduce((width, character) => width + (character === ',' ? 0.34 : character === '$' ? 0.7 : 0.68), 0);
      const reservedSpace = id === 'annual' ? '4rem' : '0rem';
      element.style.fontSize = formatted.length > 10
        ? `clamp(1rem, calc((100cqw - ${reservedSpace}) / ${estimatedEmWidth.toFixed(2)}), ${id === 'annual' ? '5rem' : '3.875rem'})`
        : '';
    }

    function render(announce = true, preserveEmployeeInput = false) {
      state = normalize(state);
      const r = calc(state);
      if (!preserveEmployeeInput) $('emp').value = r.n;
      if ($('ft')) {
        $('ft').value = r.ft;
        $('ft').style.setProperty('--p', `${r.ft}%`);
        $('ft').setAttribute('aria-valuetext', `${r.ft}% full-time; ${count.format(r.ftN)} full-time and ${count.format(r.ptN)} part-time employees`);
      }
      write('ftPct', `${r.ft}%`);
      write('ftN', count.format(r.ftN));
      write('ptN', count.format(r.ptN));
      fitMoney('annual', r.annual);
      write('monthly', usd(r.monthly));
      write('per', usd(r.per));
      write('five', usd(r.five));
      write('yearly', usd(r.annual));
      write('ten', usd(r.ten));
      write('sticky-annual', usd(r.annual));
      write('ftSave', usd(r.ftS));
      write('ptSave', usd(r.ptS));
      if ($('barFt')) $('barFt').style.width = `${r.ftS / r.annual * 100}%`;
      if ($('barPt')) $('barPt').style.width = `${r.ptS / r.annual * 100}%`;
      write('ftM', range(1000 / 12, 1200 / 12));
      write('ftY', range(1000, 1200));
      write('ptM', range(600 / 12, 750 / 12));
      write('ptY', range(600, 750));
      write('teamM', range(r.teamMonthlyLo, r.teamMonthlyHi));
      write('team', range(r.teamLo, r.teamHi));
      write('ftCount', `${count.format(r.ftN)} full-time employee${r.ftN === 1 ? '' : 's'}`);
      write('ptCount', `${count.format(r.ptN)} part-time employee${r.ptN === 1 ? '' : 's'}`);
      write('teamNote', `all ${count.format(r.n)} employees combined`);
      const multiple = `${r.m.toFixed(1)}×`;
      if ($('mult')) {
        $('mult').value = r.m;
        $('mult').style.setProperty('--p', `${(r.m - 1) / 19 * 100}%`);
        $('mult').setAttribute('aria-valuetext', `${r.m.toFixed(1)} times annual earnings`);
      }
      write('multV', multiple);
      fitMoney('valInc', r.valuation);
      write('eqS', usd(r.annual));
      write('eqM', multiple);
      write('valBase', usd(r.annual));
      document.querySelectorAll('#chips .chip').forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.n) === r.n)));
      document.querySelectorAll('#mchips .chip').forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.m) === r.m)));
      if ($('minus')) $('minus').disabled = r.n <= 20;
      if ($('plus')) $('plus').disabled = r.n >= 100000;
      try { localStorage.setItem('tmh-calc', JSON.stringify(state)); } catch (_) { /* Calculator still works without storage. */ }
      if (announce && $('live-summary')) {
        clearTimeout(announcementTimer);
        announcementTimer = setTimeout(() => write('live-summary', `Estimate updated: ${count.format(r.n)} employees, ${usd(r.annual)} annual employer savings and ${usd(r.valuation)} potential business value increase at ${multiple}.`), 400);
      }
    }

    function setEmployees(value, preserveInput = false) {
      state.n = clamp(Math.round(numeric(value, 20)), 20, 100000);
      render(true, preserveInput);
    }

    function commitEmployeeInput() {
      setEmployees($('emp').value);
    }

    on('emp', 'input', event => {
      const raw = event.target.value;
      const value = Number(raw);
      if (raw !== '' && Number.isFinite(value) && value >= 20) setEmployees(value, value <= 100000);
    });
    on('emp', 'blur', commitEmployeeInput);
    on('emp', 'keydown', event => { if (event.key === 'Enter') { event.preventDefault(); commitEmployeeInput(); } });
    on('minus', 'click', () => setEmployees(state.n - 1));
    on('plus', 'click', () => setEmployees(state.n + 1));
    on('chips', 'click', event => { const button = event.target.closest('button[data-n]'); if (button) setEmployees(button.dataset.n); });
    on('ft', 'input', event => { state.ft = event.target.value; render(); });
    on('mult', 'input', event => { state.m = event.target.value; render(); });
    on('mchips', 'click', event => {
      const button = event.target.closest('button[data-m]');
      if (button) { state.m = button.dataset.m; render(); }
    });
    on('reset', 'click', () => {
      state = { ...DEFAULTS };
      render();
      if ($('fallback')) { $('fallback').hidden = true; $('fallback').style.display = 'none'; }
      write('msg', 'Reset to 50 employees, 80% full-time, and a 5× earnings multiple.');
    });
    on('print-estimate', 'click', () => { commitEmployeeInput(); window.print(); });
    on('copy', 'click', async () => {
      commitEmployeeInput();
      // Reuse the normalized booking ID without copying any other query parameters.
      const booking = document.querySelector('[data-booking-referral]');
      const text = summary(state, booking && new URL(booking.href).searchParams.get('refid'));
      const fallback = $('fallback');
      try {
        await navigator.clipboard.writeText(text);
        if (fallback) { fallback.hidden = true; fallback.style.display = 'none'; }
        write('msg', 'Estimate copied. Paste it into a text or email.');
      } catch (_) {
        if (fallback) {
          fallback.value = text;
          fallback.hidden = false;
          fallback.style.display = 'block';
          fallback.focus();
          fallback.select();
          write('msg', 'Select and copy the estimate below.');
        } else write('msg', 'Clipboard is unavailable in this browser. Use Print / Save PDF to keep your estimate.');
      }
    });
    render(false);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
