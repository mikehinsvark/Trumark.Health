/* Section navigation and decorative card lighting. No calculator state is changed. */
(() => {
  'use strict';
  const sections = [
    ['top', 'Introduction'], ['calculator', 'Savings calculator'],
    ['employees', 'Employee take-home pay'], ['value', 'Business value'],
    ['benefits', 'Benefits'], ['resources', 'Video & brochures'],
    ['stories', 'Client stories'], ['contact', 'Book a review']
  ].map(([id, label]) => ({id, label, element: document.getElementById(id)})).filter(s => s.element);
  if (!sections.length) return;
  const compact = matchMedia('(max-width: 1399px)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let active = 0;
  let expanded = !compact.matches;
  const rail = document.createElement('nav');
  rail.className = 'section-nav';
  rail.setAttribute('aria-label', 'Page sections');
  rail.innerHTML = `
    <button class="section-arrow section-prev" type="button" aria-label="Previous section" title="Previous section"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 15 6-6 6 6"/></svg></button>
    <div class="section-dots" id="section-dots">${sections.map(s => `<a class="section-dot" href="#${s.id}" aria-label="Go to ${s.label}"><i aria-hidden="true"></i><span>${s.label}</span></a>`).join('')}</div>
    <button class="section-arrow section-next" type="button" aria-label="Next section" title="Next section"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>
    <button class="section-toggle" type="button" aria-controls="section-dots"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h12M9 12h12M9 18h12"/><circle cx="3" cy="6" r=".75"/><circle cx="3" cy="12" r=".75"/><circle cx="3" cy="18" r=".75"/></svg><span>Sections</span></button>`;
  document.body.append(rail);
  const dots = [...rail.querySelectorAll('.section-dot')];
  const panel = rail.querySelector('.section-dots');
  const previous = rail.querySelector('.section-prev');
  const next = rail.querySelector('.section-next');
  const toggle = rail.querySelector('.section-toggle');
  function setExpanded(value) {
    expanded = value;
    rail.classList.toggle('is-expanded', expanded);
    panel.hidden = !expanded;
    toggle.setAttribute('aria-expanded', String(expanded));
    toggle.setAttribute('aria-label', expanded ? 'Collapse section navigation' : 'Expand section navigation');
    toggle.title = expanded ? 'Collapse navigation' : 'Open navigation';
  }
  function updateActive() {
    // Compare ordered starting positions; the calculator is nested inside the hero.
    const headerHeight = document.querySelector('.site-header')?.getBoundingClientRect().height || 0;
    const readingLine = headerHeight + Math.min(150, innerHeight * .2);
    let current = 0;
    sections.forEach((section, i) => { if (section.element.getBoundingClientRect().top <= readingLine) current = i; });
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 4) current = sections.length - 1;
    active = current;
    dots.forEach((dot, i) => {
      if (i === active) dot.setAttribute('aria-current', 'location');
      else dot.removeAttribute('aria-current');
    });
    previous.disabled = active === 0;
    next.disabled = active === sections.length - 1;
    previous.title = active ? `Previous: ${sections[active - 1].label}` : 'You are at the first section';
    next.title = active < sections.length - 1 ? `Next: ${sections[active + 1].label}` : 'You are at the last section';
  }
  function go(index, focusHeading = false) {
    const target = sections[Math.max(0, Math.min(sections.length - 1, index))];
    const heading = target.element.querySelector('h1,h2,h3');
    if (focusHeading && heading) {
      heading.setAttribute('tabindex', '-1');
      heading.focus({preventScroll: true});
      heading.addEventListener('blur', () => heading.removeAttribute('tabindex'), {once: true});
    }
    target.element.scrollIntoView({behavior: reducedMotion.matches ? 'instant' : 'smooth', block: 'start'});
    const url = new URL(location.href);
    url.hash = target.id;
    history.replaceState(null, '', url);
  }
  dots.forEach((dot, i) => dot.addEventListener('click', event => {
    event.preventDefault();
    go(i, true);
    if (compact.matches) setExpanded(false);
  }));
  previous.addEventListener('click', () => go(active - 1));
  next.addEventListener('click', () => go(active + 1));
  toggle.addEventListener('click', () => setExpanded(!expanded));
  rail.addEventListener('keydown', event => {
    if (event.key === 'Escape' && expanded) { setExpanded(false); toggle.focus(); }
    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault(); go(event.key === 'Home' ? 0 : sections.length - 1);
    }
  });
  document.addEventListener('pointerdown', event => {
    if (compact.matches && expanded && !rail.contains(event.target)) setExpanded(false);
  });
  compact.addEventListener('change', () => setExpanded(!compact.matches));
  let scrollFrame = 0;
  const queueActive = () => {
    if (scrollFrame) return;
    scrollFrame = requestAnimationFrame(() => { scrollFrame = 0; updateActive(); });
  };
  addEventListener('scroll', queueActive, {passive: true});
  addEventListener('resize', queueActive, {passive: true});
  addEventListener('load', queueActive, {once: true});
  setExpanded(expanded);
  updateActive();

  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const cards = document.querySelectorAll('.controls-panel,.results-panel,.benefit-card,.value-card,.video-card,.brochure-card,.hero-video,.savings-grid>div,.mix>div,.pay-row,.story,.documents a');
  cards.forEach(card => {
    card.classList.add('glow-card');
    let frame = 0;
    let x = 0, y = 0;
    function light(event) {
      if (!finePointer.matches || event.pointerType === 'touch') return;
      card.classList.add('glow-active');
      if (reducedMotion.matches) return;
      const rect = card.getBoundingClientRect();
      x = event.clientX - rect.left;
      y = event.clientY - rect.top;
      if (!frame) frame = requestAnimationFrame(() => {
        card.style.setProperty('--glow-x', `${x}px`);
        card.style.setProperty('--glow-y', `${y}px`);
        frame = 0;
      });
    }
    card.addEventListener('pointerenter', light, {passive:true});
    card.addEventListener('pointermove', light, {passive:true});
    card.addEventListener('pointerleave', () => {
      cancelAnimationFrame(frame); frame = 0;
      card.classList.remove('glow-active');
      card.style.removeProperty('--glow-x'); card.style.removeProperty('--glow-y');
    });
  });
})();

// Keep both views of the introduction on the page and let just one play at a time.
(() => {
  const players = document.querySelectorAll('.intro-frame wistia-player');
  players.forEach(player => {
    const button = document.querySelector('button[aria-controls="' + player.id + '"]');
    const frame = player.closest('.intro-frame');
    const icon = button.querySelector('.play-icon');
    function showAction(action) {
      if (icon) {
        icon.textContent = action === 'Pause' ? '\u275a\u275a' : '\u25b6';
        button.setAttribute('aria-label', action + ' the 85-second Trumark Health introduction');
      } else {
        button.textContent = action + ' the introduction';
      }
    }
    player.addEventListener('play', () => {
      players.forEach(other => {
        if (other !== player && other.state === 'playing') other.pause();
      });
      player.closest('.hero-video')?.classList.add('expanded');
      frame.scrollIntoView({ block: 'nearest' });
      showAction('Pause');
    });
    player.addEventListener('pause', () => showAction('Resume'));
    player.addEventListener('ended', () => showAction('Replay'));

    function play() {
      player.play();
    }
    function togglePlayback() {
      if (player.state === 'playing') player.pause();
      else if (typeof player.play === 'function') play();
      else player.addEventListener('api-ready', play, { once: true });
    }
    button.addEventListener('click', togglePlayback);
    // A visitor may tap the artwork before the asynchronous embed is ready.
    player.addEventListener('click', () => {
      if (!player.matches(':defined')) togglePlayback();
    });
  });
})();
