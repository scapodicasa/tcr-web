(function () {
  'use strict';

  /* --- Menu --------------------------------------------------------------- */

  const header = document.querySelector('.site-header');
  const toggle = document.querySelector('.menu-toggle');
  const links = [...document.querySelectorAll('.menu a[href^="#"]')];
  const sections = links.map((a) => document.querySelector(a.hash));
  const hero = document.querySelector('.hero');

  function setMenu(open) {
    header.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? toggle.dataset.close : 'Menu';
  }

  toggle.addEventListener('click', () => setMenu(!header.classList.contains('is-open')));
  links.forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && header.classList.contains('is-open')) {
      setMenu(false);
      toggle.focus();
    }
  });
  document.addEventListener('click', (e) => {
    if (!header.contains(e.target)) setMenu(false);
  });

  // Sfondo del menu e voce della sezione corrente
  function onScroll() {
    const overHero = window.scrollY < hero.offsetHeight - header.offsetHeight - 1;
    header.classList.toggle('over-hero', overHero);
    header.classList.toggle('is-solid', !overHero);

    const line = window.innerHeight * 0.35;
    const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
    let current = -1;
    sections.forEach((s, i) => { if (s.getBoundingClientRect().top <= line) current = i; });
    if (atEnd) current = sections.length - 1;
    links.forEach((a, i) => {
      if (i === current) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  // Arrivo con un'ancora (es. cambio lingua): salto immediato, ripetuto quando font e
  // immagini hanno finito di spostare la pagina. Lo scorrimento morbido parte solo dopo.
  const target = location.hash && document.getElementById(location.hash.slice(1));
  let moved = false;
  ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach((type) =>
    window.addEventListener(type, () => { moved = true; }, { once: true, passive: true }));
  function align() {
    if (!target || moved) return;
    target.scrollIntoView();
    onScroll();
  }
  function ready() {
    align();
    document.documentElement.classList.add('is-ready');
  }
  align();
  window.addEventListener('load', () => document.fonts.ready.then(ready, ready));

  /* --- Lingua ------------------------------------------------------------- */
  // Ricorda la scelta (la legge index.html) e riapre l'altra lingua nella stessa sezione

  const lang = document.querySelector('.lang');
  lang.addEventListener('click', () => {
    try { localStorage.setItem('lang', lang.hreflang); } catch (e) { /* senza memoria il link funziona comunque */ }
    const current = document.querySelector('.menu a[aria-current]');
    lang.hash = current ? current.hash : '';
  });

  /* --- Player su richiesta ------------------------------------------------ */
  // Spotify e YouTube ricevono dati (e possono usare cookie) solo dopo il clic

  document.querySelectorAll('[data-embed]').forEach((link) => link.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    const frame = document.createElement('iframe');
    frame.src = link.dataset.embed;
    frame.title = link.dataset.title;
    frame.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.allowFullscreen = true;
    const card = link.closest('.embed');
    const video = card.querySelector('.video');
    if (video) {
      // Il player copre la miniatura, che resta visibile finché YouTube non ha caricato
      video.append(frame);
      card.querySelector('.embed-note').remove();
      link.remove();
    } else {
      card.replaceChildren(frame);
    }
    frame.focus();
  }));

  // Anche copertina e miniatura avviano il player
  document.querySelectorAll('.embed-cover').forEach((img) => img.addEventListener('click', () => {
    img.closest('.embed').querySelector('[data-embed]').click();
  }));

  /* --- Gallery ------------------------------------------------------------ */
  // Si vedono 6 foto; ogni INTERVAL ms un riquadro a caso sfuma su una foto non
  // visibile. Si ferma fuori schermo, con mouse o focus sulla griglia, con la foto
  // ingrandita e se il sistema chiede di ridurre le animazioni.

  const SLOTS = 6;
  const INTERVAL = 3000;
  const FADE = 900; // come nel CSS

  const grid = document.querySelector('.gallery-grid');
  const items = [...grid.children];
  const pictures = items.map((li) => {
    const a = li.querySelector('a');
    return {
      full: a.getAttribute('href'),
      thumb: a.querySelector('img').getAttribute('src'),
      title: a.dataset.title,
      credit: a.dataset.credit,
    };
  });
  items.slice(SLOTS).forEach((li) => li.remove());
  const slots = items.slice(0, SLOTS).map((li, i) => ({ link: li.querySelector('a'), picture: i, busy: false }));

  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  let lastSlot = null;

  async function swap() {
    if (lightbox.open || grid.matches(':hover') || grid.querySelector(':focus-visible')) return;
    const slot = pick(slots.filter((s) => s !== lastSlot && !s.busy));
    const hidden = pictures.map((_, i) => i).filter((i) => !slots.some((s) => s.picture === i));
    if (!slot || !hidden.length) return;

    const next = pick(hidden);
    const picture = pictures[next];
    const preload = new Image();
    preload.src = picture.thumb;
    slot.busy = true;
    try { await preload.decode(); } catch (e) { slot.busy = false; return; }

    lastSlot = slot;
    slot.link.classList.add('is-swapping');
    setTimeout(() => {
      const img = slot.link.querySelector('img');
      img.src = picture.thumb;
      img.alt = picture.title;
      slot.link.href = picture.full;
      slot.picture = next;
      slot.link.classList.remove('is-swapping');
      slot.busy = false;
    }, FADE);
  }

  if (pictures.length > SLOTS && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    let timer = null;
    new IntersectionObserver(([entry]) => {
      clearInterval(timer);
      if (entry.isIntersecting) timer = setInterval(swap, INTERVAL);
    }, { threshold: 0.2 }).observe(grid);
  }

  /* --- Foto ingrandita ---------------------------------------------------- */

  const lightbox = document.querySelector('.lightbox');
  const big = lightbox.querySelector('img');
  let shown = 0;

  function show(i) {
    shown = (i + pictures.length) % pictures.length;
    const p = pictures[shown];
    big.src = p.full;
    big.alt = p.title;
    lightbox.querySelector('strong').textContent = p.title;
    lightbox.querySelector('figcaption span').textContent = p.credit;
  }

  slots.forEach((slot) => slot.link.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return; // apri in una nuova scheda
    e.preventDefault();
    show(slot.picture);
    lightbox.showModal();
  }));

  lightbox.querySelector('.lightbox-prev').addEventListener('click', () => show(shown - 1));
  lightbox.querySelector('.lightbox-next').addEventListener('click', () => show(shown + 1));
  lightbox.addEventListener('click', (e) => {
    if (e.target.closest('.lightbox-close') || !e.target.closest('button, img, figcaption')) lightbox.close();
  });
  lightbox.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') show(shown - 1);
    if (e.key === 'ArrowRight') show(shown + 1);
  });
})();
