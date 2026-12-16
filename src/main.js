import { drawings } from './drawings.js';
import { NOON, halfArc, sunMonth } from './sun.js';

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

const root = document.documentElement;
root.classList.add('js');
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

/* ── smooth scroll ─────────────────────────────────────── */
let lenis = null;
if (!reduce) {
  lenis = new Lenis({ duration: 1.15, easing: (t) => 1 - Math.pow(1 - t, 3.2) });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}

function goTo(target) {
  const el = typeof target === 'string' ? $(target) : target;
  if (!el) return;
  if (lenis) lenis.scrollTo(el, { offset: 0, duration: 1.6 });
  else el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
}

/* ── hero load sequence: the one orchestrated moment ──── */
function heroIn() {
  const img = $('.hero__media img');
  const lines = $$('[data-hero-line]');
  const bits = $$('[data-hero-in]');
  if (reduce) return;
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  tl.fromTo(img, { scale: 1.14, filter: 'brightness(0.4)' }, { scale: 1, filter: 'brightness(1)', duration: 2.6 }, 0)
    .fromTo(lines, { yPercent: 110 }, { yPercent: 0, duration: 1.6, stagger: 0.12 }, 0.35)
    .fromTo(bits, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 1.2, stagger: 0.08 }, 1.0)
    .fromTo('.nav', { opacity: 0 }, { opacity: 1, duration: 1.2 }, 1.1)
    .fromTo('.meridian', { opacity: 0 }, { opacity: 1, duration: 1.2 }, 1.3);

  // hero drifts and darkens as you leave it
  gsap.to(img, {
    yPercent: 12, ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
  });
  gsap.to('.hero__content', {
    yPercent: -18, opacity: 0.2, ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
  });
}

/* the scroll cue only loops while the opening screen is in view */
function heroRest() {
  const hero = $('.hero');
  new IntersectionObserver(([e]) => hero.classList.toggle('is-away', !e.isIntersecting)).observe(hero);
}

/* ── meridian: latitude follows the journey ────────────── */
function meridian() {
  const fill = $('.meridian__fill');
  const tick = $('.meridian__tick');
  const latEl = $('.meridian__lat');
  const placeEl = $('.meridian__place');
  const START = 63.4; // Reynisfjara
  const END = 66.55; // Arctic Circle
  const fmt = (d) => {
    const deg = Math.floor(d);
    const min = Math.round((d - deg) * 60);
    return `${deg}°${String(min).padStart(2, '0')}′N`;
  };

  const update = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    const p = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
    fill.style.transform = `scaleY(${p})`;
    tick.style.top = `${p * 100}%`;
    latEl.textContent = fmt(START + (END - START) * p);
  };
  if (lenis) lenis.on('scroll', update); else addEventListener('scroll', update, { passive: true });
  update();

  // place name: whichever marked section/panel crosses the middle of the screen
  const marked = $$('[data-place]:not(.panel)');
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      // inside the stacked chapters, the chapter on stage names the place
      if (e.target.id === 'expeditions' && root.classList.contains('staged') && $('.stack').getBoundingClientRect().top <= 0) return;
      if (e.isIntersecting && placeEl.textContent !== e.target.dataset.place) {
        placeEl.textContent = e.target.dataset.place;
      }
    });
  }, { rootMargin: '-50% 0px -50% 0px' });
  marked.forEach((s) => io.observe(s));
}

/* ── nav: compact on scroll, hides going down, reads background ── */
function nav() {
  const bar = $('.nav');
  const links = $$('.nav__links a');
  let last = 0;
  const onScroll = () => {
    const y = scrollY;
    bar.classList.toggle('is-scrolled', y > 40);
    const menuOpen = $('.menu').classList.contains('is-open');
    bar.classList.toggle('is-hidden', !menuOpen && y > last && y > innerHeight * 0.8);
    last = y;
  };
  if (lenis) lenis.on('scroll', onScroll); else addEventListener('scroll', onScroll, { passive: true });

  // light sections flip the bar's ink
  const lights = $$('[data-theme="light"]');
  const ioLight = new IntersectionObserver(() => {
    const probe = 36;
    const onLight = lights.some((s) => {
      const r = s.getBoundingClientRect();
      return r.top <= probe && r.bottom >= probe;
    });
    bar.classList.toggle('on-light', onLight);
  }, { threshold: [0, 0.02, 0.98, 1], rootMargin: '0px 0px -95% 0px' });
  lights.forEach((s) => ioLight.observe(s));
  // keep it honest during fast scrolls
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: () => {
    const onLight = lights.some((s) => { const r = s.getBoundingClientRect(); return r.top <= 36 && r.bottom >= 36; });
    bar.classList.toggle('on-light', onLight);
  } });

  // current section underline
  const sections = links.map((a) => $(a.getAttribute('href')));
  const ioSec = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      links.forEach((a) => a.classList.toggle('is-current', a.getAttribute('href') === `#${e.target.id}`));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach((s) => s && ioSec.observe(s));
}

/* ── mobile menu ───────────────────────────────────────── */
function menu() {
  const btn = $('.nav__menu');
  const panel = $('#menu');
  const label = $('.nav__menu-label');
  const set = (open) => {
    btn.setAttribute('aria-expanded', String(open));
    label.textContent = open ? 'Fechar' : 'Menu';
    if (open) {
      panel.hidden = false;
      requestAnimationFrame(() => panel.classList.add('is-open'));
      lenis?.stop();
      $('a', panel).focus({ preventScroll: true });
    } else {
      panel.classList.remove('is-open');
      lenis?.start();
      setTimeout(() => { if (!panel.classList.contains('is-open')) panel.hidden = true; }, reduce ? 0 : 800);
    }
  };
  btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'));
  panel.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && panel.classList.contains('is-open')) { set(false); btn.focus(); } });
}

/* ── anchors go through Lenis ──────────────────────────── */
function anchors() {
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href');
    if (id.length < 2 || !$(id)) return;
    e.preventDefault();
    goTo(id);
    history.replaceState(null, '', id);
  });
}

/* ── intro statement: words surface as you read ────────── */
function words() {
  const el = $('[data-words]');
  if (!el) return;
  const text = el.textContent.trim().split(/\s+/);
  el.setAttribute('aria-label', el.textContent.trim());
  el.innerHTML = text.map((w) => `<span class="w" aria-hidden="true">${w}</span>`).join(' ');
  if (reduce) return;
  const ws = $$('.w', el);
  gsap.fromTo(ws, { opacity: 0.16 }, {
    opacity: 1, stagger: 0.05, ease: 'none',
    scrollTrigger: { trigger: el, start: 'top 80%', end: 'bottom 45%', scrub: 0.6 },
  });
}

/* ── image reveals + parallax ──────────────────────────── */
function images() {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -12% 0px' });
  $$('[data-reveal], .fieldchart').forEach((el) => io.observe(el));

  if (reduce) return;
  $$('[data-parallax]').forEach((frame) => {
    const amt = parseFloat(frame.dataset.parallax) || 0.1;
    gsap.fromTo($('img', frame), { yPercent: -amt * 60 }, {
      yPercent: amt * 60, ease: 'none',
      scrollTrigger: { trigger: frame, start: 'top bottom', end: 'bottom top', scrub: true },
    });
  });
}

/* ── counting facts ────────────────────────────────────── */
function counts() {
  if (reduce) return;
  $$('[data-count]').forEach((el) => {
    const to = Number(el.dataset.count);
    const o = { v: 0 };
    el.textContent = '0';
    ScrollTrigger.create({
      trigger: el, start: 'top 90%', once: true,
      onEnter: () => gsap.to(o, { v: to, duration: 1.6, ease: 'power3.out', onUpdate: () => { el.textContent = Math.round(o.v); } }),
    });
  });
}

/* ── atlas: list drives image + locator map ────────────── */
const PLACES = [
  { name: 'Jökulsárlón', lat: 64.05, lon: -16.18 },
  { name: 'Reynisdrangar', lat: 63.40, lon: -19.05 },
  { name: 'Landmannalaugar', lat: 63.98, lon: -19.06 },
  { name: 'Vestrahorn', lat: 64.25, lon: -14.98 },
  { name: 'Skógafoss', lat: 63.53, lon: -19.51 },
  { name: 'Breiðamerkursandur', lat: 64.03, lon: -16.18 },
];
// a deliberately rough coastline, drawn from a few dozen real points
const COAST = [
  [63.81, -22.72], [64.0, -22.6], [64.15, -21.95], [64.32, -22.05], [64.4, -21.75], [64.55, -22.4],
  [64.8, -23.5], [64.85, -23.95], [64.98, -23.6], [65.05, -22.6], [65.3, -22.4], [65.45, -24.0],
  [65.6, -24.5], [65.95, -23.8], [66.2, -23.2], [66.45, -22.4], [66.1, -21.4], [65.7, -20.9],
  [66.1, -20.1], [65.75, -19.6], [66.05, -19.0], [66.15, -18.4], [65.7, -18.1], [66.05, -17.6],
  [66.2, -16.8], [66.53, -16.1], [66.38, -14.53], [65.95, -14.9], [65.75, -14.8], [65.55, -13.8],
  [65.27, -13.5], [64.9, -13.7], [64.55, -14.4], [64.25, -15.2], [64.05, -15.9], [63.8, -16.6],
  [63.62, -17.6], [63.55, -18.0], [63.42, -18.95], [63.4, -19.13], [63.55, -19.9], [63.7, -20.4],
  [63.85, -21.4], [63.83, -22.2],
];

function atlas() {
  const buttons = $$('.place');
  const frames = $$('.atlas__frame');
  const svg = $('.graticule');
  const W = 240, H = 166, P = 12;
  const LAT0 = 63.25, LAT1 = 66.65, LON0 = -24.7, LON1 = -13.3;
  const x = (lon) => P + ((lon - LON0) / (LON1 - LON0)) * (W - 2 * P);
  const y = (lat) => P + ((LAT1 - lat) / (LAT1 - LAT0)) * (H - 2 * P);
  const ns = 'http://www.w3.org/2000/svg';
  const make = (tag, attrs, parent) => {
    const n = document.createElementNS(ns, tag);
    Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v));
    parent.appendChild(n);
    return n;
  };

  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const grid = $('.graticule__grid', svg);
  [64, 65, 66].forEach((la) => {
    make('line', { x1: P, x2: W - P, y1: y(la), y2: y(la) }, grid);
    make('text', { x: W - P + 3, y: y(la) + 3 }, grid).textContent = `${la}°`;
  });
  [-22, -18, -14].forEach((lo) => {
    make('line', { x1: x(lo), x2: x(lo), y1: P, y2: H - P }, grid);
    make('text', { x: x(lo) - 7, y: H - 1 }, grid).textContent = `${-lo}°O`;
  });
  make('path', { class: 'coast', d: 'M' + COAST.map(([la, lo]) => `${x(lo).toFixed(1)} ${y(la).toFixed(1)}`).join('L') + 'Z' }, grid);

  const dotsG = $('.graticule__dots', svg);
  const dots = PLACES.map((p) => make('circle', { class: 'dot', cx: x(p.lon), cy: y(p.lat), r: 2.2 }, dotsG));
  const ring = make('circle', { class: 'ring', cx: 0, cy: 0, r: 7 }, dotsG);

  let current = 0;
  let z = 1;
  const load = (i) => {
    const img = $('img', frames[i]);
    img.loading = 'eager';
    return img.decode().catch(() => {});
  };
  // fetch all six as the section approaches, so switching is immediate
  const near = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    frames.forEach((_, i) => load(i));
    near.disconnect();
  }, { rootMargin: '150% 0px' });
  near.observe(svg.closest('.atlas'));

  const activate = async (i) => {
    if (i === current) return;
    current = i;
    buttons.forEach((b, k) => { b.classList.toggle('is-active', k === i); b.setAttribute('aria-pressed', String(k === i)); });
    placeRing(i);
    await load(i);
    if (current !== i) return; // the pointer has already moved on
    const frame = frames[i];
    frame.style.zIndex = ++z;
    frames.forEach((f, k) => { f.classList.toggle('is-active', k === i); f.setAttribute('aria-hidden', String(k !== i)); });
    if (reduce) return;
    const ease = 'cubic-bezier(0.22, 1, 0.36, 1)';
    frame.animate([{ clipPath: 'inset(0 0 0 100%)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 520, easing: ease });
    $('img', frame).animate([{ transform: 'scale(1.08)' }, { transform: 'scale(1)' }], { duration: 800, easing: ease });
  };
  const placeRing = (i) => {
    dots.forEach((d, k) => d.classList.toggle('is-active', k === i));
    ring.style.transform = `translate(${x(PLACES[i].lon)}px, ${y(PLACES[i].lat)}px)`;
  };

  buttons.forEach((b, i) => {
    b.addEventListener('click', () => activate(i));
    b.addEventListener('focus', () => activate(i));
    if (matchMedia('(hover: hover)').matches) {
      let wait;
      b.addEventListener('mouseenter', () => { wait = setTimeout(() => activate(i), 60); });
      b.addEventListener('mouseleave', () => clearTimeout(wait));
    }
  });
  frames.forEach((f, k) => f.setAttribute('aria-hidden', String(k !== 0)));
  placeRing(0);
}

/* ── expeditions: one stage, one chapter at a time ─────── */
function stack() {
  const track = $('.stack');
  const panels = $$('.panel');
  // short screens and reduced motion: the chapters simply follow one another
  if (reduce || !matchMedia('(min-height: 560px)').matches) {
    const seen = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); seen.unobserve(e.target); } });
    }, { threshold: 0.4 });
    panels.forEach((p) => seen.observe(p));
    return;
  }
  root.classList.add('staged');
  const last = panels.length - 1;
  const placeEl = $('.meridian__place');
  const ramp = (u, a, b) => { const x = Math.min(1, Math.max(0, (u - a) / (b - a))); return x * x * (3 - 2 * x); };
  let at = 0;

  // at = 0 is the first chapter at rest, 1 the second, and so on
  const render = (progress) => {
    at = progress * last;
    const current = Math.round(at);
    panels.forEach((panel, i) => {
      const photo = i === 0 ? 1 : ramp(at - (i - 1), 0.25, 0.75);
      const words = (i === 0 ? 1 : ramp(at - (i - 1), 0.62, 0.86)) * (1 - ramp(at - i, 0.14, 0.38));
      panel.style.opacity = photo;
      panel.style.setProperty('--c', words);
      panel.classList.toggle('is-current', i === current);
      if (i === current && words > 0.5) panel.classList.add('is-in');
      $('.panel__media img', panel).style.transform = `scale(${1.06 - 0.06 * photo})`;
    });
  };

  const st = ScrollTrigger.create({
    trigger: track, start: 'top top', end: 'bottom bottom',
    onUpdate: (self) => { render(self.progress); placeEl.textContent = panels[Math.round(at)].dataset.place; },
    onRefresh: (self) => render(self.progress),
    onToggle: (self) => { placeEl.textContent = panels[Math.round(at)].dataset.place; },
  });
  const restAt = (i) => st.start + ((st.end - st.start) * i) / last;
  render(st.progress);

  // when scrolling stops between two chapters, finish the move
  let timer = 0, direction = 1, touching = false;
  const settle = () => {
    if (touching || scrollY <= st.start || scrollY >= st.end) return;
    const from = Math.floor(at), u = at - from;
    if (u < 0.01 || u > 0.99) return;
    const to = direction > 0 ? (u > 0.1 ? from + 1 : from) : (u < 0.9 ? from : from + 1);
    lenis.scrollTo(restAt(to), { duration: 0.8 });
  };
  const wait = () => { clearTimeout(timer); timer = setTimeout(settle, 220); };
  lenis.on('scroll', (l) => { if (l.direction) direction = l.direction; wait(); });
  addEventListener('touchstart', () => { touching = true; }, { passive: true });
  addEventListener('touchend', () => { touching = false; wait(); }, { passive: true });

  // keyboard focus on a hidden chapter brings it on stage
  panels.forEach((panel, i) => panel.addEventListener('focusin', () => {
    if (Math.abs(at - i) > 0.05) lenis.scrollTo(restAt(i), { immediate: true });
  }));
}

/* ── light: a year of daylight ─────────────────────────── */
const NOTES = [
  'Dias curtos, sol baixo e as melhores chances para as cavernas de gelo. A luz fica rosada por horas perto do meio-dia.',
  'Dias mais longos com neve funda ainda no chão. Um mês ótimo para juntar aurora e caminhadas na geleira.',
  'O mês do equinócio. Dia e noite do mesmo tamanho, auroras fortes e as primeiras estradas de montanha reabrindo.',
  'A neve recua das planícies. Estradas tranquilas, aves migratórias e uma luz suave no fim do dia.',
  'As noites quase não escurecem. Os papagaios-do-mar voltam às falésias e a costa fica verde.',
  'O sol da meia-noite. O sol mal desce abaixo do horizonte e o céu nunca escurece.',
  'As estradas do planalto estão abertas. O mês mais quente e a única época de chegar fácil a Landmannalaugar.',
  'Fim do verão, o primeiro anoitecer de verdade e, nas noites limpas do fim do mês, a primeira aurora.',
  'Cores de outono no musgo e nas bétulas, e a temporada de auroras começa para valer.',
  'Luz de tempestade, primeira neve nos picos e noites longas perto da lareira.',
  'As cavernas de gelo reabrem. Dias curtos ao ar livre e noites longas olhando o céu.',
  'Hora azul ao meio-dia, noites longas para a aurora e estradas que pedem um motorista cuidadoso.',
];

/* the year in Reykjavík: hours of the day against months */
function yearChart(svg) {
  const band = (alt, cls) => {
    const top = [], bottom = [];
    for (let day = 0; day <= 365; day += 5) {
      const x = (day / 365) * 1200;
      const h = halfArc(day, alt);
      top.push(`${x.toFixed(1)} ${(h >= 12 ? 0 : Math.max(0, (NOON - h) * 10)).toFixed(1)}`);
      bottom.unshift(`${x.toFixed(1)} ${(h >= 12 ? 240 : Math.min(240, (NOON + h) * 10)).toFixed(1)}`);
    }
    return `<path class="${cls}" d="M${[...top, ...bottom].join('L')}Z"/>`;
  };
  let grid = '';
  for (let k = 1; k < 12; k++) grid += `<line class="yearchart__grid" x1="${k * 100}" x2="${k * 100}" y1="0" y2="240"/>`;
  for (let h = 6; h < 24; h += 6) grid += `<line class="yearchart__grid" x1="0" x2="1200" y1="${h * 10}" y2="${h * 10}"/>`;
  svg.innerHTML = `<rect class="yearchart__night" width="1200" height="240"/>${band(-6, 'yearchart__dusk')}${band(-0.83, 'yearchart__day')}${grid}`;
}

function light() {
  const sec = $('.light');
  const area = $('.yearchart__area');
  const radios = $$('input[name="light-month"]');
  const num = $('.light__num');
  const shown = { v: 4 };
  const svg = $('.yearchart__area svg');
  yearChart(svg);

  const set = (i, animate = true) => {
    const s = sunMonth(i);
    radios[i].checked = true;
    $('.light__month').textContent = s.name;
    $('.light__note').textContent = NOTES[i];
    $$('[data-time="rise"]').forEach((el) => { el.textContent = s.riseText; });
    $$('[data-time="set"]').forEach((el) => { el.textContent = s.setText; });
    svg.setAttribute('aria-label', `Gráfico do ano em Reykjavík. ${s.name}: cerca de ${s.hours} horas de sol, das ${s.riseText} às ${s.setText}.`);
    // tags sit on the side of the line that has room
    $('.yearchart__cursor').classList.toggle('is-left', i > 6);
    area.style.setProperty('--x', `${((i + 0.5) / 12) * 100}%`);
    area.style.setProperty('--rise', `${(s.rise / 24) * 100}%`);
    area.style.setProperty('--set', `${Math.min(100, (s.set / 24) * 100)}%`);
    sec.style.setProperty('--summer', String(Math.max(0, Math.min(1, (s.hours - 9) / 8))));
    if (animate && !reduce) {
      gsap.to(shown, { v: s.hours, duration: 0.6, ease: 'power3.out', overwrite: true, onUpdate: () => { num.textContent = Math.round(shown.v); } });
    } else {
      shown.v = s.hours;
      num.textContent = s.hours;
    }
  };

  radios.forEach((r, i) => r.addEventListener('change', () => set(i)));
  // click or drag straight on the chart
  const pick = (e) => {
    const r = area.getBoundingClientRect();
    const i = Math.max(0, Math.min(11, Math.floor(((e.clientX - r.left) / r.width) * 12)));
    if (!radios[i].checked) set(i);
  };
  area.addEventListener('pointerdown', (e) => { pick(e); area.setPointerCapture(e.pointerId); });
  area.addEventListener('pointermove', (e) => { if (area.hasPointerCapture(e.pointerId)) pick(e); });
  set(11, false);
}

/* ── enquiry form (no backend: confirms locally) ───────── */
function form() {
  const f = $('.enquire');
  const stub = (k) => $(`[data-stub="${k}"]`, f);
  const all = Array.from({ length: 12 }, (_, i) => sunMonth(i).hours);
  const fill = () => {
    const i = f.elements.month.selectedIndex - 1;
    stub('month').textContent = i < 0 ? 'A definir' : sunMonth(i).name;
    stub('light').textContent = i < 0 ? `${Math.min(...all)} a ${Math.max(...all)} h` : `${sunMonth(i).hours} h`;
    stub('aurora').textContent = i < 0 ? 'Set a mar' : (i <= 2 || i >= 8) ? 'Temporada' : i === 7 ? 'Fim do mês' : 'Sem noite';
  };
  f.elements.month.addEventListener('change', fill);
  f.addEventListener('reset', () => setTimeout(fill));
  const status = $('.enquire__status');
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = f.elements.name;
    const email = f.elements.email;
    name.setAttribute('aria-invalid', String(!name.value.trim()));
    email.setAttribute('aria-invalid', String(!email.validity.valid || !email.value));
    if (!name.value.trim()) { status.textContent = 'Informe seu nome para sabermos a quem responder.'; name.focus(); return; }
    if (!email.value || !email.validity.valid) { status.textContent = 'Informe um e-mail válido, como nome@exemplo.com.'; email.focus(); return; }
    status.textContent = `Tudo certo, ${name.value.trim().split(' ')[0]}. Como este site é uma demonstração, nada foi enviado.`;
    f.reset();
  });
}

/* ── boot ──────────────────────────────────────────────── */
drawings({ reduce });
heroIn();
heroRest();
meridian();
nav();
menu();
anchors();
words();
images();
counts();
atlas();
stack();
light();
form();

// fonts and lazy images change heights: keep triggers accurate
document.fonts?.ready.then(() => ScrollTrigger.refresh());
addEventListener('load', () => ScrollTrigger.refresh());
