// Motion layer. Progressive enhancement: every page is complete and readable without it.
// Lenis for smooth scroll, GSAP + ScrollTrigger for scroll-linked motion,
// IntersectionObserver for one-shot reveals. Everything respects prefers-reduced-motion.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];
const EASE = 'expo.out';

// ---------- smooth scroll ----------
let lenis: Lenis | null = null;
if (!reduce) {
  lenis = new Lenis({ lerp: 0.095, anchors: { offset: -80 } });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis!.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}

// ---------- nav ----------
const nav = $('[data-nav]');
if (nav) {
  let last = scrollY;
  const onScroll = () => {
    const y = scrollY;
    nav.classList.toggle('is-scrolled', y > 40);
    if (!nav.classList.contains('is-open')) {
      if (y > 500 && y > last + 6) nav.classList.add('is-hidden');
      else if (y < last - 6 || y < 500) nav.classList.remove('is-hidden');
    }
    last = y;
  };
  onScroll();
  addEventListener('scroll', onScroll, { passive: true });
}

// ---------- mobile menu ----------
const toggle = $<HTMLButtonElement>('[data-menu-toggle]');
const menu = $('[data-menu]');
if (toggle && menu && nav) {
  const label = $('.nav__toggle-label', toggle);
  const items = $$('.menu__list li, .menu__mail', menu);
  const setOpen = (open: boolean) => {
    toggle.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
    if (label) label.textContent = open ? 'Close' : 'Menu';
    menu.hidden = !open;
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) {
      lenis?.stop();
      if (!reduce) gsap.fromTo(items, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: EASE, stagger: 0.04 });
      $('a', menu)?.focus();
    } else lenis?.start();
  };
  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  $$('a', menu).forEach((a) => a.addEventListener('click', () => setOpen(false)));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { setOpen(false); toggle.focus(); } });
  matchMedia('(min-width: 861px)').addEventListener('change', (e) => { if (e.matches) setOpen(false); });
}

// ---------- one-shot reveals via IntersectionObserver ----------
function onEnter(els: Element[], cb: (el: HTMLElement) => void, margin = '0px 0px -8% 0px') {
  if (!('IntersectionObserver' in window)) { els.forEach((e) => cb(e as HTMLElement)); return; }
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { io.unobserve(e.target); cb(e.target as HTMLElement); }
  }, { rootMargin: margin, threshold: 0.01 });
  els.forEach((e) => io.observe(e));
}

// headings: each child <span> is a line that rises out of a mask
const lineHeads = $$('[data-lines]');
lineHeads.forEach((h) => {
  const lines = [...h.children].filter((c) => c.tagName === 'SPAN') as HTMLElement[];
  lines.forEach((l) => {
    const mask = document.createElement('span');
    mask.className = 'line';
    l.replaceWith(mask);
    mask.append(l);
  });
});

if (!reduce) {
  lineHeads.forEach((h) => gsap.set($$('.line > span', h), { yPercent: 110 }));
  onEnter(lineHeads, (h) => gsap.to($$('.line > span', h), { yPercent: 0, duration: 1.4, ease: EASE, stagger: 0.09 }));

  const reveals = $$('[data-reveal]');
  onEnter(reveals, (el) => {
    const group = el.parentElement ? $$(':scope > [data-reveal]', el.parentElement) : [el];
    gsap.to(el, { opacity: 1, y: 0, duration: 1.3, ease: EASE, delay: Math.max(0, group.indexOf(el)) * 0.08 });
  });

  // words brighten as you read
  $$('[data-fill]').forEach((el) => {
    const words = el.textContent!.trim().split(/\s+/);
    const sr = document.createElement('span');
    sr.className = 'sr-only'; sr.textContent = words.join(' ');
    const vis = document.createElement('span');
    vis.setAttribute('aria-hidden', 'true');
    words.forEach((w, i) => { const s = document.createElement('span'); s.textContent = w; vis.append(s, i < words.length - 1 ? ' ' : ''); });
    el.replaceChildren(sr, vis);
    gsap.fromTo(vis.children, { opacity: 0.14 }, {
      opacity: 1, ease: 'none', stagger: 0.12,
      scrollTrigger: { trigger: el, start: 'top 78%', end: 'bottom 50%', scrub: true },
    });
  });

  // hero stage opens to full bleed and its layers drift at different depths
  const stage = $('[data-stage]');
  if (stage) {
    const wrap = stage.parentElement!;
    gsap.fromTo(wrap, { paddingInline: () => getComputedStyle(document.documentElement).getPropertyValue('--gutter') }, {
      paddingInline: 0, ease: 'none',
      scrollTrigger: { trigger: stage, start: 'top 80%', end: 'top 15%', scrub: true, invalidateOnRefresh: true },
    });
    gsap.to(stage, { borderRadius: 0, ease: 'none', scrollTrigger: { trigger: stage, start: 'top 40%', end: 'top 10%', scrub: true } });
    $$('[data-depth]', stage).forEach((layer) => {
      gsap.fromTo(layer, { yPercent: -Number(layer.dataset.depth) * 20 }, {
        yPercent: Number(layer.dataset.depth) * 20, ease: 'none',
        scrollTrigger: { trigger: stage, start: 'top bottom', end: 'bottom top', scrub: true },
      });
    });
  }

  // characters bob gently and squish when tapped
  $$('[data-float]').forEach((el, i) => {
    gsap.to(el, { y: -14, rotate: i % 2 ? 3 : -3, duration: 2.4 + (i % 3) * 0.45, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: i * 0.25 });
    el.addEventListener('pointerdown', () => gsap.fromTo(el, { scaleX: 1.22, scaleY: 0.8 }, { scaleX: 1, scaleY: 1, duration: 1, ease: 'elastic.out(1, 0.3)' }));
  });

  // color mix: two jellies meet, squash, a new color pops
  $$('[data-mix]').forEach((el) => {
    const [a, b, r] = ['[data-a]', '[data-b]', '[data-r]'].map((s) => $(s, el));
    const tl = gsap.timeline({ paused: true })
      .from(a, { xPercent: -70, opacity: 0, duration: 0.8, ease: 'back.out(1.8)' })
      .from(b, { xPercent: 70, opacity: 0, duration: 0.8, ease: 'back.out(1.8)' }, '<')
      .to([a, b], { scaleX: 1.12, scaleY: 0.88, duration: 0.14, yoyo: true, repeat: 1 })
      .from(r, { scale: 0, rotate: -15, duration: 1, ease: 'elastic.out(1, 0.45)' }, '-=0.1');
    onEnter([el], () => tl.play());
  });

  // count-ups
  // the parent row is still faded out (data-reveal), so starting from 0 never flashes
  const counts = $$('[data-count]');
  counts.forEach((el) => { el.textContent = '0'; });
  onEnter(counts, (el) => {
    const to = Number(el.dataset.count); const o = { v: 0 };
    gsap.to(o, { v: to, duration: 1.8, ease: EASE, onUpdate: () => { el.textContent = String(Math.round(o.v)); } });
  });

  // footer word rises into place
  const word = $('[data-word]');
  if (word) gsap.fromTo(word, { yPercent: 35, opacity: 0.2 }, { yPercent: 0, opacity: 1, ease: 'none', scrollTrigger: { trigger: word, start: 'top bottom', end: 'bottom bottom', scrub: true } });

  const mm = gsap.matchMedia();
  mm.add('(min-width: 960px)', () => {
    // pinned story: device screens and backdrop tint follow the active step
    $$('[data-story]').forEach((root) => {
      const steps = $$('[data-step]', root);
      const shots = $$('[data-screen]', root);
      const bg = $('[data-story-bg]', root);
      const count = $('[data-story-i]', root);
      let cur = -1;
      const set = (i: number) => {
        if (i === cur) return; cur = i;
        steps.forEach((s, k) => s.classList.toggle('is-active', k === i));
        shots.forEach((s, k) => gsap.to(s, { opacity: k === i ? 1 : 0, scale: k === i ? 1 : 1.04, duration: 0.7, ease: 'power3.out', overwrite: true }));
        if (bg) bg.style.backgroundColor = steps[i].dataset.tint ?? '';
        if (count) count.textContent = String(i + 1).padStart(2, '0');
      };
      set(0);
      const st = ScrollTrigger.create({
        trigger: root, start: 'top top', end: () => `+=${steps.length * 65}%`, pin: true,
        onUpdate: (s) => set(Math.min(steps.length - 1, Math.floor(s.progress * steps.length * 0.999))),
      });
      gsap.fromTo($('[data-device]', root), { rotate: 2, y: 30 }, { rotate: -2, y: -30, ease: 'none', scrollTrigger: { trigger: root, start: 'top top', end: () => `+=${steps.length * 65}%`, scrub: true } });
      return () => { st.kill(); steps.forEach((s) => s.classList.remove('is-active')); if (bg) bg.style.backgroundColor = ''; };
    });

    // horizontal gallery driven by vertical scroll
    $$('[data-hscroll]').forEach((root) => {
      const track = $('[data-track]', root)!;
      const dist = () => Math.max(0, track.scrollWidth - innerWidth);
      gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: root, start: 'top top', end: () => `+=${dist()}`, pin: true, scrub: 0.8, invalidateOnRefresh: true } });
    });
  });
} else {
  $$('[data-story]').forEach((r) => r.classList.add('is-static'));
}

// ---------- pointer details (fine pointers only) ----------
if (fine && !reduce) {
  // games index: a preview follows the cursor over each row
  const float = $('[data-preview-float]');
  if (float) {
    const xTo = gsap.quickTo(float, 'x', { duration: 0.6, ease: 'power3.out' });
    const yTo = gsap.quickTo(float, 'y', { duration: 0.6, ease: 'power3.out' });
    const hide = () => {
      $$('.is-on', float).forEach((p) => p.classList.remove('is-on'));
      gsap.to(float, { opacity: 0, scale: 0.85, duration: 0.4, ease: 'power3.out' });
    };
    addEventListener('scroll', () => { if (Number(gsap.getProperty(float, 'opacity')) > 0) hide(); }, { passive: true });
    $$('[data-preview]').forEach((row) => {
      const img = document.getElementById(row.dataset.preview!);
      row.addEventListener('pointerenter', () => {
        img?.parentElement?.classList.add('is-on');
        gsap.to(float, { opacity: 1, scale: 1, duration: 0.5, ease: 'power3.out' });
      });
      row.addEventListener('pointerleave', hide);
      row.addEventListener('pointermove', (e) => { xTo(e.clientX - float.offsetWidth / 2); yTo(e.clientY - float.offsetHeight / 2); });
    });
  }

  // stage reacts to the pointer
  const stage = $('[data-stage]');
  if (stage) {
    const layers = $$('[data-depth]', stage).map((l) => ({ l, d: Number(l.dataset.depth), x: gsap.quickTo(l, 'x', { duration: 1.2, ease: 'power3.out' }) }));
    stage.addEventListener('pointermove', (e) => {
      const r = stage.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      layers.forEach(({ d, x }) => x(-px * d * 160));
    });
    stage.addEventListener('pointerleave', () => layers.forEach(({ x }) => x(0)));
  }
}

// ---------- copy email ----------
$$('[data-copy]').forEach((btn) => {
  const status = $('[role="status"]', btn.parentElement!);
  btn.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(btn.dataset.copy!); if (status) status.textContent = 'Email address copied.'; }
    catch { if (status) status.textContent = 'Copy failed. Select the address instead.'; }
    setTimeout(() => { if (status) status.textContent = ''; }, 2800);
  });
});

addEventListener('load', () => ScrollTrigger.refresh());
document.fonts?.ready.then(() => ScrollTrigger.refresh());
