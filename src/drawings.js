/*
 * Northbound's drawings. One visual language for all of them: a field chart.
 * Hatching, survey ticks, italic serif annotations, real coordinates.
 */
import { sunMonth } from './sun.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const f = (n) => n.toFixed(1);
const RAD = Math.PI / 180;

/* deterministic noise, so every drawing is the same on every visit */
const rnd = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

/* ── the chart of Iceland ──────────────────────────────── */
const px = (lon) => 20 + ((lon + 24.8) / 11.8) * 960;
const py = (lat) => 30 + ((66.72 - lat) / 3.45) * 650;
const COAST = [
  [63.81,-22.72],[64.0,-22.6],[64.15,-21.95],[64.32,-22.05],[64.4,-21.75],[64.55,-22.4],[64.8,-23.5],[64.85,-23.95],
  [64.98,-23.6],[65.05,-22.6],[65.02,-21.8],[65.3,-22.4],[65.45,-24.0],[65.6,-24.5],[65.95,-23.8],[66.2,-23.2],
  [66.45,-22.4],[66.1,-21.4],[65.7,-21.3],[65.45,-21.1],[66.1,-20.1],[65.75,-19.6],[66.05,-19.0],[66.15,-18.4],
  [65.7,-18.1],[66.05,-17.6],[66.2,-16.8],[66.53,-16.1],[66.38,-14.53],[65.95,-14.9],[65.75,-14.8],[65.55,-13.8],
  [65.27,-13.5],[64.9,-13.7],[64.55,-14.4],[64.25,-15.2],[64.05,-15.9],[63.8,-16.6],[63.62,-17.6],[63.55,-18.0],
  [63.42,-18.95],[63.4,-19.13],[63.55,-19.9],[63.7,-20.4],[63.85,-21.4],[63.83,-22.2],
];
const ICE = [
  [[64.75,-17.9],[64.8,-17.2],[64.65,-16.3],[64.45,-15.6],[64.28,-15.7],[64.07,-16.4],[63.98,-16.95],[64.12,-17.6],[64.3,-18.25],[64.55,-18.2]],
  [[64.88,-19.95],[64.78,-19.7],[64.56,-20.2],[64.62,-20.55],[64.76,-20.3]],
  [[64.98,-18.9],[64.9,-18.45],[64.72,-18.6],[64.7,-19.05],[64.85,-19.2]],
  [[63.76,-19.25],[63.73,-18.9],[63.58,-18.9],[63.57,-19.3],[63.64,-19.75],[63.7,-19.55]],
];
const VOLCANOES = [
  ['Snæfellsjökull',64.81,-23.78,1],['Reykjanes',63.88,-22.5],['Krýsuvík',63.93,-22.05],['Hengill',64.05,-21.3],
  ['Hekla',63.99,-19.67,1],['Eyjafjallajökull',63.63,-19.62],['Katla',63.63,-19.05,1],['Vestmannaeyjar',63.43,-20.28],
  ['Torfajökull',63.92,-19.17],['Grímsvötn',64.42,-17.33,1],['Bárðarbunga',64.64,-17.53],['Öræfajökull',64.0,-16.65],
  ['Kverkfjöll',64.65,-16.72],['Askja',65.03,-16.75,1],['Krafla',65.73,-16.78,1],['Þeistareykir',65.88,-16.95],
];

/* roughen a polygon by midpoint displacement: fjords instead of straight lines */
function rough(points, depth, amp, seed) {
  const r = rnd(seed);
  let pts = points.map(([la, lo]) => [px(lo), py(la)]);
  for (let d = 0; d < depth; d++) {
    const next = [];
    pts.forEach((a, i) => {
      const b = pts[(i + 1) % pts.length];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const off = (r() - 0.5) * len * amp;
      next.push(a, [(a[0] + b[0]) / 2 - ((b[1] - a[1]) / len) * off, (a[1] + b[1]) / 2 + ((b[0] - a[0]) / len) * off]);
    });
    pts = next;
  }
  return 'M' + pts.map((p) => `${f(p[0])} ${f(p[1])}`).join('L') + 'Z';
}

function chart() {
  const el = $('[data-draw="chart"]');
  if (!el) return;
  const coast = rough(COAST, 4, 0.5, 11);
  const cx = px(-18.8), cy = py(65);
  const water = [1.018, 1.038, 1.062].map((k, i) =>
    `<path class="waterline" style="opacity:${0.5 - i * 0.15}" transform="translate(${cx} ${cy}) scale(${k} ${k * 1.01}) translate(${-cx} ${-cy})" d="${coast}"/>`).join('');
  const ice = ICE.map((p, i) => `<path class="ice" d="${rough(p, 3, 0.45, 40 + i)}"/>`).join('');
  const volc = VOLCANOES.map(([n, la, lo, label], i) =>
    `<g class="volcano" style="--d:${i * 0.05}s" transform="translate(${f(px(lo))} ${f(py(la))})"><g><circle r="17"/><path d="M-7 5L0 -8L7 5Z"/></g>${label ? `<text x="0" y="22" text-anchor="middle">${n}</text>` : ''}</g>`).join('');
  const graticule = [-22, -20, -18, -16, -14].map((lo) => `<line class="grid" x1="${px(lo)}" x2="${px(lo)}" y1="10" y2="690"/><text class="small" x="${px(lo) + 4}" y="696">${-lo}°O</text>`).join('') +
    [64, 65, 66].map((la) => `<line class="grid" x1="10" x2="990" y1="${py(la)}" y2="${py(la)}"/><text class="small" x="12" y="${py(la) - 5}">${la}°N</text>`).join('');
  const town = (n, la, lo, dx, anchor) => `<g class="town"><circle cx="${px(lo)}" cy="${py(la)}" r="4"/><text x="${px(lo) + dx}" y="${py(la) + 5}" text-anchor="${anchor}">${n}</text></g>`;

  el.innerHTML = `<svg viewBox="0 0 1000 700" role="img" aria-label="Carta da Islândia com as quatro maiores geleiras, os principais vulcões, Reykjavík, Höfn e o Círculo Polar Ártico.">
    <defs><pattern id="icehatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)"><rect width="7" height="7" class="ice-bg"/><line x1="0" y1="0" x2="0" y2="7" class="ice-line"/></pattern></defs>
    ${graticule}
    <line class="arctic" x1="10" x2="990" y1="${py(66.55)}" y2="${py(66.55)}"/><text class="note" x="985" y="${py(66.55) - 8}" text-anchor="end">Círculo Polar Ártico</text>
    ${water}<path class="land" d="${coast}"/>
    <g class="layer-ice">${ice}<text class="big" x="${px(-16.95)}" y="${py(64.22)}" text-anchor="middle">Vatnajökull</text></g>
    <g class="layer-fire">${volc}</g>
    ${town('Reykjavík', 64.15, -21.94, -10, 'end')}${town('Höfn', 64.25, -15.21, 10, 'start')}
    <g transform="translate(70 610)" class="rose"><circle r="34"/><path d="M0 -44L7 0L0 44L-7 0Z"/><path d="M-44 0L0 -5L44 0L0 5Z"/><text y="-50" text-anchor="middle">N</text></g>
    <g transform="translate(800 650)" class="scale"><path d="M0 0H${f((100 / (111.2 * Math.cos(65 * RAD))) / 11.8 * 960)}M0 -5V5M${f((100 / (111.2 * Math.cos(65 * RAD))) / 11.8 * 960)} -5V5"/><text class="small" y="-9">100 km</text></g>
  </svg>`;

  // the figures beside the chart light up their layer
  const buttons = $$('.fact[data-layer]');
  const set = (layer) => {
    el.dataset.focus = layer || '';
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.layer === layer)));
  };
  buttons.forEach((b) => {
    b.addEventListener('click', () => set(el.dataset.focus === b.dataset.layer ? '' : b.dataset.layer));
    b.addEventListener('mouseenter', () => set(b.dataset.layer));
    b.addEventListener('mouseleave', () => set(''));
  });
}

/* two real days side by side, each one a 24-hour strip */
function sunCompare() {
  const el = $('[data-draw="suns"]');
  if (!el) return;
  const pct = (t) => `${f((t / 24) * 100)}%`;
  const day = ({ name, hours, rise, set, riseText, setText, dusk }) => `<div class="day">
    <p class="day__name"><b>${name}</b> ${hours} horas de sol</p>
    <div class="day__bar${dusk ? '' : ' day__bar--bright'}" style="--rise:${pct(rise)};--set:${pct(set)};${dusk ? `--dawn:${pct(dusk[0])};--nightfall:${pct(dusk[1])}` : ''}" role="img" aria-label="${name}: o sol nasce às ${riseText} e se põe às ${setText}.">
      <i class="day__sun"></i>
    </div>
    <p class="day__times" aria-hidden="true" style="--rise:${pct(rise)};--set:${pct(set)}"><span>nasce ${riseText}</span><span>se põe ${setText}</span></p>
  </div>`;
  el.innerHTML = `<h3 class="suns__title">O mesmo lugar, dois dias bem diferentes</h3>
    <p class="suns__how">Cada barra são as 24 horas do dia 15 em Reykjavík. O amarelo é o tempo com sol.</p>
    ${day(sunMonth(5))}
    ${day(sunMonth(11))}
    <div class="suns__axis" aria-hidden="true"><span>meia-noite</span><span>6h</span><span>meio-dia</span><span>18h</span><span>meia-noite</span></div>
    <ul class="suns__legend"><li class="is-day">Sol no céu</li><li class="is-dusk">Claro, mas sem sol</li><li class="is-night">Escuro</li></ul>`;
}

/* ── 1. aurora: a sky you can turn up ──────────────────── */
const KP_TEXT = ['Céu quieto. Vale esperar.', 'Um arco fraco no horizonte norte.', 'Cortinas verdes já visíveis no norte.', 'A aurora começa a se mover.',
  'Ondas claras cruzando o céu.', 'Tempestade leve: verde forte e bordas rosadas.', 'Coroa de luz bem acima da cabeça.', 'O céu inteiro aceso.',
  'Raríssimo: tons vermelhos no alto.', 'O máximo da escala.'];

function aurora(reduce) {
  const el = $('[data-draw="aurora"]');
  if (!el) return;
  el.innerHTML = `<div class="plate"><canvas width="720" height="280" aria-hidden="true"></canvas>
      <p class="plate__read"><b>Kp <span>4</span></b><em></em></p></div>
    <label class="kp-range"><span>Arraste para acender o céu</span><input type="range" min="0" max="9" step="1" value="4" aria-label="Índice Kp da aurora"></label>`;
  const cv = $('canvas', el), g = cv.getContext('2d'), input = $('input', el);
  const W = cv.width, H = cv.height, state = { kp: 0 };
  let raf = 0;
  const draw = () => {
    const k = state.kp / 9;
    g.clearRect(0, 0, W, H);
    const r = rnd(7);
    g.fillStyle = '#e8ebe7';
    for (let i = 0; i < 90; i++) { g.globalAlpha = r() * 0.7; g.fillRect(r() * W, r() * H * 0.7, 1.5, 1.5); }
    g.globalCompositeOperation = 'lighter';
    [[0.64, 1, 0], [0.5, 0.7, 2.1], [0.4, 0.45, 4.3]].forEach(([base, strength, phase], band) => {
      if (band > 0 && state.kp < band * 3) return;
      for (let x = 0; x < W; x += 3) {
        const y = H * base + Math.sin(x / 90 + phase) * (10 + 26 * k) + Math.sin(x / 31 + phase * 2) * 7;
        const flick = 0.55 + 0.45 * Math.abs(Math.sin(x / 17 + phase) * Math.sin(x / 53));
        const len = (60 + 170 * k) * flick * strength;
        const grad = g.createLinearGradient(0, y, 0, y - len);
        grad.addColorStop(0, `rgba(150,255,190,${(0.45 + 0.5 * k) * strength})`);
        grad.addColorStop(0.45, `rgba(70,210,160,${(0.25 + 0.3 * k) * strength})`);
        grad.addColorStop(1, `rgba(${state.kp >= 8 ? '235,70,90' : '190,100,210'},${state.kp >= 5 ? 0.14 * strength : 0})`);
        g.fillStyle = grad;
        g.fillRect(x, y - len, 2.4, len);
      }
    });
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    const ridge = rnd(23);
    g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W; x += 24) g.lineTo(x, H - 30 - ridge() * 26 - Math.max(0, 70 - Math.abs(x - 520) * 0.5));
    g.lineTo(W, H); g.fillStyle = '#0d1012'; g.fill();
  };
  const set = (v, animate) => {
    $('.plate__read span', el).textContent = v;
    $('.plate__read em', el).textContent = KP_TEXT[v];
    input.setAttribute('aria-valuetext', `Kp ${v}: ${KP_TEXT[v]}`);
    cancelAnimationFrame(raf);
    if (!animate || reduce) { state.kp = v; draw(); return; }
    const from = state.kp, t0 = performance.now();
    const step = (t) => {
      const p = Math.min(1, (t - t0) / 500);
      state.kp = from + (v - from) * (1 - Math.pow(1 - p, 3));
      draw();
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };
  input.addEventListener('input', () => set(Number(input.value), true));
  set(4, false);
}

/* ── 2. glacier: cross-section of a day on the ice ─────── */
function glacier() {
  const el = $('[data-draw="glacier"]');
  if (!el) return;
  const top = 'M0 188 C40 186 70 170 104 172 C150 150 170 120 230 108 L262 106 L272 150 L282 104 L330 92 L340 128 L352 90 C400 74 450 62 520 56 L600 40';
  const stop = (n, x, y) => `<g class="stop" transform="translate(${x} ${y})"><circle r="15"/><text y="6" text-anchor="middle">${n}</text></g>`;
  const step = (n, t, what) => `<li><b>${n}</b><time>${t}</time>${what}</li>`;
  el.innerHTML = `<p class="tool__title">Um dia no gelo, visto de lado</p>
    <svg class="section-ice" viewBox="0 0 600 224" role="img" aria-label="Geleira vista em corte. A rota sai do chão, sobe pela borda do gelo, cruza as fendas e termina numa caverna dentro da geleira.">
      <path class="glacier" d="${top} L600 214 L104 214 Z"/>
      <path class="bed" d="M0 214 H600"/>
      <path class="cave" d="M420 180 C424 130 452 112 486 118 C524 124 540 150 548 180 Z"/>
      <path class="draw edge" pathLength="1" d="${top}"/>
      <path class="route-line" d="M30 182 C80 160 110 160 150 138 C200 100 240 90 262 92 C300 80 330 70 370 68 C420 70 450 100 484 146"/>
      ${stop(1, 30, 182)}${stop(2, 150, 138)}${stop(3, 306, 78)}${stop(4, 486, 150)}
      <text x="220" y="192">gelo</text>
    </svg>
    <ol class="steps">
      ${step(1, '8h', 'Saída de Skaftafell')}${step(2, '10h', 'Borda do gelo: crampons')}
      ${step(3, '12h', 'Fendas azuis')}${step(4, '15h', 'Caverna de gelo')}
    </ol>`;
}

/* ── 3. volcano: eruptions year by year ────────────────── */
function eruptions() {
  const el = $('[data-draw="eruptions"]');
  if (!el) return;
  const years = [[2021, 1], [2022, 1], [2023, 2], [2024, 6], [2025, 2]];
  el.innerHTML = `<p class="tool__title">Erupções em Reykjanes</p>
    <ol class="erupt">${years.map(([y, n]) => `<li>
      <span class="erupt__dots" aria-hidden="true">${'<i></i>'.repeat(n)}</span>
      <time>${y}</time><span class="erupt__count">${n}</span></li>`).join('')}</ol>
    <p class="tool__note">Cada ponto é uma erupção, e o número é o total do ano. Antes de 2021, foram cerca de 800 anos sem nenhuma. Registro até agosto de 2025.</p>`;
}

/* ── 4. thermal: three temperatures side by side ───────── */
function temps() {
  const el = $('[data-draw="temps"]');
  if (!el) return;
  const rows = [['Ar', 4, 'cold'], ['Mar', 9, 'mild'], ['Piscina', 38, 'hot']];
  el.innerHTML = `<p class="tool__title">A água do seu fim de tarde</p>
    <dl class="temps">${rows.map(([name, t, cls]) => `<div class="temps__row temps__row--${cls}">
      <dt>${name}</dt><dd><i style="--w:${(t / 38) * 100}%" aria-hidden="true"></i><b>${t} °C</b></dd></div>`).join('')}</dl>
    <p class="tool__note">Valores aproximados de um dia frio.</p>`;
}

export function drawings({ reduce }) {
  chart();
  sunCompare();
  aurora(reduce);
  glacier();
  eruptions();
  temps();
}
