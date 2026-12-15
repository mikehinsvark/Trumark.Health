// Apply the saved mode before the first paint, including on the calculator and document viewer.
(() => {
  'use strict';
  const root = document.documentElement;
  const key = 'trumark.health.theme';
  function savedMode() {
    try { return localStorage.getItem(key); } catch { return null; }
  }
  function show(mode) {
    root.dataset.theme = mode === 'light' ? 'light' : 'dark';
    document.querySelectorAll('.theme-picker button').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.mode === root.dataset.theme));
    });
  }
  show(savedMode());
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) show(savedMode());
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) show(savedMode());
  });
  document.addEventListener('DOMContentLoaded', () => {
    show(root.dataset.theme);
    document.querySelectorAll('.theme-picker button').forEach(button => {
      button.addEventListener('click', () => {
        show(button.dataset.mode);
        try { localStorage.setItem(key, root.dataset.theme); } catch { /* Private browsing can disable storage. */ }
      });
    });

    // The benefits calculator already tracks its cards in interactions.js.
    if (!document.body.classList.contains('sister-page')) return;
    const motion = matchMedia('(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)');
    const surfaces = [
      '.path-strip > a', '.product-signal > div', '.button', '.orbit-card',
      '.brochure-tile', '.training-card', '.faq-list details', '.eco-destination',
      '.editorial-item', '.product-column', '.service-node', '.wide-art', '.vantage-link',
      '.explorer-tabs button', '.career-path', '.calc-tabs button', '.calc-result',
      '.opportunity-resource', '.quantum-training-card', '.quantum-calculator-banner',
      '.quantum-personalizer', '.copy-button', '.appointment-panel', '.product-close'
    ];
    let frame = 0;
    let active = null;
    function clear() {
      cancelAnimationFrame(frame);
      frame = 0;
      if (!active) return;
      active.style.removeProperty('--shine-x');
      active.style.removeProperty('--shine-y');
      active = null;
    }
    document.querySelectorAll(surfaces.join(',')).forEach(card => {
      card.classList.add('pointer-light');
      card.addEventListener('pointermove', event => {
        // A button inside a larger panel gets its own highlight.
        if (!motion.matches || event.pointerType === 'touch' || event.target.closest('.pointer-light') !== card) return;
        if (active !== card) clear();
        active = card;
        if (frame) return;
        frame = requestAnimationFrame(() => {
          frame = 0;
          const bounds = card.getBoundingClientRect();
          card.style.setProperty('--shine-x', Math.round(event.clientX - bounds.left) + 'px');
          card.style.setProperty('--shine-y', Math.round(event.clientY - bounds.top) + 'px');
        });
      }, {passive:true});
      card.addEventListener('pointerleave', () => { if (active === card) clear(); });
    });
    motion.addEventListener('change', clear);
  });
})();
