// ReniGames site: progressive enhancement only. The page works without this file.
(() => {
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');

  // Sticky nav: solid background after scrolling
  const nav = document.querySelector('[data-nav]');
  const onScrollNav = () => nav.classList.toggle('is-scrolled', scrollY > 24);
  onScrollNav();
  addEventListener('scroll', onScrollNav, { passive: true });

  // Mobile menu
  const toggle = document.querySelector('[data-nav-toggle]');
  if (toggle) {
    const setOpen = (open) => {
      nav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
    };
    toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
    nav.querySelectorAll('.nav__menu a').forEach((a) => a.addEventListener('click', () => setOpen(false)));
    addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) { setOpen(false); toggle.focus(); }
    });
  }

  // Scroll reveal with a small stagger inside each group
  const items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add('is-visible');
        io.unobserve(e.target);
      }
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
    items.forEach((el) => {
      const siblings = [...el.parentElement.children].filter((c) => c.classList.contains('reveal'));
      el.style.setProperty('--d', `${Math.min(siblings.indexOf(el), 4) * 0.08}s`);
      io.observe(el);
    });
  } else {
    items.forEach((el) => el.classList.add('is-visible'));
  }

  // Hero parallax: layers move at their own speed while the hero is on screen
  const root = document.querySelector('[data-parallax-root]');
  const layers = root ? [...root.querySelectorAll('[data-speed]')] : [];
  let heroVisible = true;
  let ticking = false;
  const paint = () => {
    ticking = false;
    if (reduceMotion.matches || !heroVisible) return;
    const y = scrollY;
    for (const el of layers) el.style.transform = `translate3d(0, ${(y * Number(el.dataset.speed)).toFixed(1)}px, 0)`;
  };
  const request = () => { if (!ticking) { ticking = true; requestAnimationFrame(paint); } };
  if (root && 'IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => { heroVisible = e.isIntersecting; if (heroVisible) request(); }).observe(root);
  }
  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', request, { passive: true });
  reduceMotion.addEventListener?.('change', () => layers.forEach((el) => { el.style.transform = ''; }));
  request();

  // Phones tilt toward the pointer (desktop only)
  const phones = document.querySelector('.phones');
  if (phones) {
    phones.addEventListener('pointermove', (e) => {
      if (!finePointer.matches || reduceMotion.matches) return;
      const r = phones.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      phones.querySelectorAll('[data-tilt]').forEach((p) => {
        p.style.setProperty('--ry', `${(x * 14).toFixed(2)}deg`);
        p.style.setProperty('--rx', `${(-y * 10).toFixed(2)}deg`);
      });
    });
    phones.addEventListener('pointerleave', () => {
      phones.querySelectorAll('[data-tilt]').forEach((p) => { p.style.removeProperty('--ry'); p.style.removeProperty('--rx'); });
    });
  }

  // Copy email
  document.querySelectorAll('[data-copy]').forEach((btn) => {
    const status = btn.parentElement.querySelector('[role="status"]');
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(btn.dataset.copy);
        if (status) status.textContent = 'Email copied to clipboard.';
      } catch {
        if (status) status.textContent = 'Copy failed. Please select the address above.';
      }
      setTimeout(() => { if (status) status.textContent = ''; }, 3000);
    });
  });
})();
