/*
 * Northbound's drawings. One visual language for all of them: a field chart.
 * Hatching, survey ticks, italic serif annotations, real coordinates.
 */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const f = (n) => n.toFixed(1);
const RAD = Math.PI / 180;

/* deterministic noise, so every drawing is the same on every visit */
const rnd = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

/* ── sun path, computed for Reykjavík ──────────────────── */
const LAT = 64.15;
const DECL = [-21.3, -13, -2.4, 9.6, 18.8, 23.3, 21.6, 14.2, 3.2, -8.4, -18.4, -23.3];
const altitude = (hour, decl) =>
  Math.asin(Math.sin(LAT * RAD) * Math.sin(decl * RAD) +
    Math.cos(LAT * RAD) * Math.cos(decl * RAD) * Math.cos((hour - 12) * 15 * RAD)) / RAD;

const SW = 600, SH = 290, HORIZON = 136;
const sx = (h) => 20 + (h / 24) * (SW - 40);
const sy = (alt) => HORIZON - alt * 2.2;
const sunPath = (decl) => {
  let d = '';
  for (let h = 0; h <= 24.001; h += 0.5) d += `${d ? 'L' : 'M'}${f(sx(h))} ${f(sy(altitude(h, decl)))}`;
  return d;
};
const sunFrame = () => {
  let s = `<rect x="20" y="${HORIZON}" width="${SW - 40}" height="${SH - HORIZON - 22}" fill="url(#night)"/>
    <line class="horizon" x1="20" x2="${SW - 20}" y1="${HORIZON}" y2="${HORIZON}"/>`;
  for (let h = 0; h <= 24; h += 3) s += `<line class="tick" x1="${sx(h)}" x2="${sx(h)}" y1="${HORIZON - 4}" y2="${HORIZON + 4}"/><text class="small" x="${sx(h)}" y="${SH - 6}" text-anchor="middle">${h}h</text>`;
  return `<defs><pattern id="night" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" class="hatch"/></pattern></defs>${s}`;
};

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

function sunCompare() {
  const el = $('[data-draw="suns"]');
  if (!el) return;
  el.innerHTML = `<svg viewBox="0 0 ${SW} ${SH}" role="img" aria-label="Altura do sol ao longo de 24 horas em Reykjavík: em junho quase não se põe; em dezembro mal passa do horizonte.">
    ${sunFrame()}
    <path class="sun sun--june" pathLength="1" d="${sunPath(23.4)}"/><path class="sun sun--dec" pathLength="1" d="${sunPath(-23.4)}"/>
    <text class="note note--june" x="${sx(12)}" y="${sy(49.3) - 10}" text-anchor="middle">junho, 21 h de sol</text>
    <text class="note" x="${sx(12)}" y="${sy(2.4) - 12}" text-anchor="middle">dezembro, 4 h</text>
  </svg>`;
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
  const strata = [18, 36, 56, 78].map((o) => `<path class="strata" d="M110 ${180 + o * 0.35}C190 ${130 + o} 330 ${100 + o} 600 ${44 + o * 1.5}"/>`).join('');
  const rocks = [[30,196,9],[52,192,6],[70,198,11],[95,188,7],[118,184,5],[14,200,7]].map(([x, y, s]) => `<path class="rock" d="M${x - s} ${y}l${s * 0.6} -${s}l${s} ${s * 0.2}l${s * 0.5} ${s * 0.8}z"/>`).join('');
  const person = (x, y) => `<g class="person" transform="translate(${x} ${y})"><circle cy="-15" r="2.6"/><path d="M0 -12V-5M0 -5L-3 0M0 -5L3 0M-3 -9L4 -8L7 0"/></g>`;
  const stop = (n, x, y) => `<g class="stop" transform="translate(${x} ${y})"><circle r="10"/><text y="4" text-anchor="middle">${n}</text></g>`;
  el.innerHTML = `<p class="tool__title">Um dia no gelo, em corte</p>
    <svg class="section-ice" viewBox="0 0 600 230" role="img" aria-label="Corte de uma geleira: da morena, passando por fendas, até uma caverna de gelo.">
      <path class="glacier" d="${top} L600 230 L104 230 Z"/>${strata}
      <path class="bed" d="M0 204 C90 200 170 214 260 216 C380 214 480 196 600 200"/>
      <path class="cave" d="M420 176 C424 130 452 112 486 118 C524 124 540 150 548 176 Z"/>
      <path class="draw edge" pathLength="1" d="${top}"/>${rocks}
      <path class="route-line" d="M30 182 C80 160 110 160 150 138 C200 100 240 90 262 92 C300 80 330 70 370 68 C420 70 450 100 470 150"/>
      ${person(196, 119)}${person(212, 113)}${person(472, 176)}
      ${stop(1, 30, 172)}${stop(2, 140, 144)}${stop(3, 306, 76)}${stop(4, 486, 140)}
      <text class="label" x="246" y="170">fendas</text><text class="label" x="462" y="196">caverna</text><text class="label" x="4" y="224">morena</text>
    </svg>
    <ol class="steps">
      <li><time>8h</time>Saída de Skaftafell</li><li><time>10h</time>Morena e crampons</li>
      <li><time>12h</time>Fendas azuis</li><li><time>15h</time>Caverna de gelo</li>
    </ol>`;
}

/* ── 3. volcano: the seismograph wakes up ──────────────── */
function seismo() {
  const el = $('[data-draw="seismo"]');
  if (!el) return;
  const r = rnd(91);
  const bursts = [[262, 62], [322, 40], [372, 34], [404, 58], [438, 46], [466, 40], [498, 54], [538, 48], [570, 42]];
  let d = 'M0 80';
  for (let x = 3; x <= 600; x += 3) {
    let amp = 1.6;
    bursts.forEach(([bx, a]) => { const dx = x - bx; if (dx >= 0 && dx < 34) amp = Math.max(amp, a * Math.exp(-dx / 9)); });
    d += `L${x} ${f(80 + (x % 6 ? 1 : -1) * amp * (0.6 + r() * 0.4))}`;
  }
  let grid = '';
  for (let x = 0; x <= 600; x += 20) grid += `<line class="grid" x1="${x}" x2="${x}" y1="8" y2="152"/>`;
  for (let y = 8; y <= 152; y += 24) grid += `<line class="grid" x1="0" x2="600" y1="${y}" y2="${y}"/>`;
  const year = (x, t) => `<text class="year" x="${x}" y="176" text-anchor="middle">${t}</text>`;
  el.innerHTML = `<p class="tool__title">O sismógrafo de Reykjanes</p>
    <svg class="seismo" viewBox="0 0 600 182" role="img" aria-label="Traçado de sismógrafo: calmo desde 1240 por cerca de 780 anos, depois picos a cada erupção de 2021 a 2025.">
      ${grid}<path class="draw trace" pathLength="1" d="${d}"/>
      <path class="break" d="M148 62l-10 36M164 62l-10 36"/>
      <text class="label" x="14" y="40">780 anos de silêncio</text><text class="label lava" x="262" y="14">acorda</text>
      ${year(20, '1240')}${year(262, '2021')}${year(322, '22')}${year(384, '23')}${year(468, '24')}${year(554, '25')}
    </svg>
    <p class="tool__note">Cada pico é uma fase de atividade. A amplitude é ilustrativa.</p>`;
}

/* ── 4. thermal: a dial that climbs to the pool ────────── */
function gauge() {
  const el = $('[data-draw="gauge"]');
  if (!el) return;
  const C = [230, 190];
  const at = (t, r) => { const a = (180 + (t / 45) * 180) * RAD; return [C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r]; };
  const arc = (a, b, r) => { const [x1, y1] = at(a, r), [x2, y2] = at(b, r); return `M${f(x1)} ${f(y1)}A${r} ${r} 0 0 1 ${f(x2)} ${f(y2)}`; };
  let ticks = '';
  for (let t = 0; t <= 45; t += 1) {
    const major = t % 5 === 0;
    const [x1, y1] = at(t, 148), [x2, y2] = at(t, major ? 134 : 141);
    ticks += `<line class="tick" x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}"/>`;
    if (t % 15 === 0) { const [tx, ty] = at(t, 120); ticks += `<text class="small" x="${f(tx)}" y="${f(ty + 4)}" text-anchor="middle">${t}°</text>`; }
  }
  const flag = (t, label, anchor) => { const [x1, y1] = at(t, 150), [x2, y2] = at(t, 172); return `<line class="flag" x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}"/><text class="label" x="${f(x2 + (anchor === 'end' ? -4 : 4))}" y="${f(y2)}" text-anchor="${anchor}">${label}</text>`; };
  const steam = [0, 1, 2].map((i) => `<path class="steam" style="--d:${i * 0.4}s" d="M${200 + i * 30} 150c-10 -12 10 -18 0 -32s10 -20 2 -32"/>`).join('');
  el.innerHTML = `<p class="tool__title">A água do seu fim de tarde</p>
    <svg class="gauge" viewBox="0 0 460 232" role="img" aria-label="Mostrador de temperatura: ar a 4 graus, mar a 9 graus, piscina a 38 graus.">
      <path class="band cold" d="${arc(0, 15, 158)}"/><path class="band mild" d="${arc(15, 30, 158)}"/><path class="band hot" d="${arc(30, 45, 158)}"/>
      ${ticks}${flag(4, 'ar 4°', 'end')}${flag(9, 'mar 9°', 'end')}${flag(38, 'piscina 38°', 'start')}
      ${steam}
      <g class="needle"><path d="M${C[0] - 128} ${C[1]}L${C[0]} ${C[1] - 4}L${C[0]} ${C[1] + 4}Z"/></g><circle class="pin" cx="${C[0]}" cy="${C[1]}" r="9"/>
      <text class="reading" x="${C[0]}" y="228" text-anchor="middle">38 °C</text>
    </svg>`;
}

/* ── houses: architectural sections on a drawing sheet ─── */
function sheet(id, title, coords, label, body) {
  let grid = '';
  for (let x = 40; x < 800; x += 40) grid += `<line class="grid" x1="${x}" x2="${x}" y1="0" y2="360"/>`;
  for (let y = 40; y < 360; y += 40) grid += `<line class="grid" x1="0" x2="800" y1="${y}" y2="${y}"/>`;
  return `<div class="sheet"><svg viewBox="0 0 800 360" role="img" aria-label="${label}">
    <defs><pattern id="earth-${id}" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="9" class="hatch"/></pattern></defs>
    ${grid}${body.replaceAll('EARTH', `url(#earth-${id})`)}
    <g class="titleblock"><path d="M548 14H786V66H548Z M548 42H786"/><text x="558" y="33">${title}</text><text class="small" x="558" y="59">corte A-A, ${coords}</text></g>
  </svg></div>`;
}
const L = (d, c = '') => `<path class="ln ${c}" pathLength="1" d="${d}"/>`;
const P = (d, c) => `<path class="${c}" d="${d}"/>`;
const E = (d) => `<path class="earth" fill="EARTH" d="${d}"/>`;
const T = (x, y, t, c = 'label', a = 'start') => `<text class="${c}" x="${x}" y="${y}" text-anchor="${a}">${t}</text>`;
const who = (x, y) => `<g class="person" transform="translate(${x} ${y}) scale(1.5)"><circle cy="-22" r="3.2"/><path d="M0 -18V-8L-3 0M0 -8L3 0M-5 -12L0 -16L5 -12"/></g>`;
const dim = (x1, x2, y, t) => `<g class="dim"><path d="M${x1} ${y}H${x2}M${x1} ${y - 7}V${y + 7}M${x2} ${y - 7}V${y + 7}"/><text x="${(x1 + x2) / 2}" y="${y - 6}" text-anchor="middle">${t}</text></g>`;
const lead = (x1, y1, x2, y2, t, a = 'start') => `<g class="lead"><circle cx="${x1}" cy="${y1}" r="2.5"/><path d="M${x1} ${y1}L${x2} ${y2}"/>${T(x2 + (a === 'end' ? -5 : 5), y2 + 4, t, 'label', a)}</g>`;

function houses() {
  const el = (k) => $(`[data-draw="house-${k}"]`);
  const clad = (x0, x1, y0, y1, step) => { let d = ''; for (let x = x0; x < x1; x += step) d += `M${x} ${y0}V${y1}`; return P(d, 'clad'); };

  // Svartsandur: a low gable tucked behind a dune
  const gA = 'M0 280 C80 278 140 220 220 216 C268 214 280 262 320 262 L520 262 C570 262 610 248 680 262 C730 272 770 270 800 270';
  el('a').insertAdjacentHTML('afterbegin', sheet('a', 'Casa Svartsandur', '63°25′N',
    'Corte da Casa Svartsandur: casa baixa de duas águas encaixada atrás de uma duna, com o vento passando por cima.',
    E(`${gA} L800 360 L0 360 Z`) + L(gA, 'ground')
    + P('M340 262 V178 L440 112 L540 178 V262 Z', 'room')
    + clad(348, 540, 190, 262, 9).replace('class="clad"', 'class="clad" opacity="0.35"')
    + P('M354 262 V190 H526 V262 Z', 'void')
    + L('M340 262 V178 L440 112 L540 178 V262', 'cut') + L('M326 188 L440 112 L554 188', 'cut')
    + L('M354 224 H526 M440 224 V190') + P('M364 224v-12h34v12 M372 212v-6h16v6', 'furn') + P('M466 250h40 M474 250v12 M498 250v12', 'furn')
    + P('M516 196 h22 v40 h-22 z', 'glass')
    + who(420, 262) + who(452, 224)
    + P('M24 190 C120 190 190 168 280 130 C350 100 420 82 480 86 C570 92 630 140 730 160 M712 148 L732 161 L708 168', 'wind')
    + P('M24 214 C110 214 160 200 220 178 M40 166 C140 164 210 136 290 106', 'wind')
    + L('M640 262 l8 -70 14 -6 10 76 M690 266 l6 -110 16 8 8 100 M736 268 l10 -48 14 2 6 46', 'far')
    + T(26, 156, 'vento do sul') + lead(382, 150, 300, 70, 'telhado a 34°, o vento desliza', 'end')
    + lead(530, 214, 596, 204, 'janela para o mar') + T(700, 298, 'Reynisdrangar', 'label', 'middle') + T(150, 320, 'duna de areia preta', 'label', 'middle')
    + dim(340, 540, 306, '14 m')));

  // Hrím: a long bar on columns over lava
  const r = rnd(5);
  let lava = 'M0 292';
  for (let x = 25; x <= 800; x += 25) lava += `L${x} ${f(276 + r() * 34)}`;
  const moss = Array.from({ length: 34 }, () => { const x = 20 + r() * 760; return `M${f(x)} ${f(304 + r() * 14)}q3 -9 6 0q3 -7 6 0`; }).join('');
  const feet = [[214, 204, 298], [262, 276, 286], [340, 328, 302], [410, 420, 292], [478, 466, 300], [548, 562, 288], [604, 596, 296]];
  el('b').insertAdjacentHTML('afterbegin', sheet('b', 'Pousada Hrím', '65°36′N',
    'Corte da Pousada Hrím: bloco comprido elevado sobre colunas acima de um campo de lava, com terraço na cobertura.',
    E(`${lava} L800 360 L0 360 Z`) + L(lava, 'ground') + P(moss, 'moss')
    + feet.map(([a, b, y]) => L(`M${a} 196 L${b} ${y}`, 'cut') + P(`M${b - 9} ${y}h18`, 'clad')).join('')
    + P('M180 196 V128 H640 V196 Z', 'room') + P('M190 188 V136 H630 V188 Z', 'void')
    + L('M180 196 V128 H640 V196 Z', 'cut') + L('M180 128 L140 112 V206 L180 196') + P('M146 120 L178 133 V191 L146 199 Z', 'glass')
    + Array.from({ length: 9 }, (_, i) => L(`M${236 + i * 44} 136 V188`)).join('')
    + Array.from({ length: 8 }, (_, i) => P(`M${244 + i * 44} 188v-9h26v9`, 'furn')).join('')
    + L('M330 128 V108 H560 V128', '') + P('M340 108v-6M370 108v-6M400 108v-6M430 108v-6M460 108v-6M490 108v-6M520 108v-6M550 108v-6M330 102H560', 'furn')
    + who(392, 128) + who(420, 128) + who(204, 188) + who(128, 290)
    + P('M20 70 C90 30 130 96 200 50 S300 70 340 40 M30 92 C100 56 150 112 220 72 S310 88 360 62', 'aur')
    + T(40, 34, 'aurora') + lead(520, 106, 590, 92, 'terraço na cobertura') + lead(150, 130, 100, 150, 'suíte em balanço', 'end')
    + lead(548, 244, 652, 236, 'pilares finos') + T(400, 340, 'campo de lava e musgo intactos', 'label', 'middle')
    + dim(140, 640, 232, '48 m')));

  // Lón: pool edge at eye level with the mountains
  const range = 'M440 190 L500 172 L546 126 L576 148 L622 96 L676 160 L716 138 L760 186 L800 180';
  el('c').insertAdjacentHTML('afterbegin', sheet('c', 'Banhos Lón', '64°24′N',
    'Corte da Casa de Banhos Lón: piscina aquecida cuja borda se alinha com o horizonte das montanhas.',
    E('M0 190 H70 V268 C90 320 400 320 450 250 V190 H800 V360 H0 Z')
    + P(`${range} V190 H440 Z`, 'mount') + L(range, 'far')
    + P('M90 190 H450 V222 C450 250 420 262 390 262 H150 C110 262 90 245 90 222 Z', 'water')
    + L('M0 190 H90 V222 C90 245 110 262 150 262 H390 C420 262 450 250 450 222 V190', 'cut') + P('M450 190 v40 l14 14', 'water-fall')
    + P('M120 206h50M200 218h70M310 208h60M160 236h40M280 240h80', 'ripple')
    + P('M100 190 V100 H300 V190 Z', 'room') + clad(108, 300, 108, 190, 12).replace('class="clad"', 'class="clad" opacity="0.3"')
    + L('M100 190 V100 H300 V190', 'cut') + L('M84 100 H336', 'cut') + P('M112 120h70v70h-70z M200 120h86v70h-86z', 'glass')
    + who(246, 190) + who(346, 218) + who(64, 190)
    + P('M330 180c-10 -12 10 -18 0 -32s10 -20 2 -32M370 182c-10 -12 10 -18 0 -32M410 180c-10 -12 10 -18 0 -32s10 -20 2 -32', 'steam-d')
    + P('M180 190 H800', 'sight')
    + L('M270 320 V268 M258 280 L270 268 L282 280', 'accent')
    + T(288, 302, 'fonte geotermal, 38 °C') + lead(450, 190, 508, 236, 'borda infinita') + lead(140, 100, 116, 64, 'cedro e concreto')
    + T(650, 82, 'montanhas', 'label', 'middle') + T(794, 210, 'linha do olhar', 'label', 'end')
    + dim(90, 450, 338, '18 m')));
}

/* on phones each sheet is reframed on the building itself */
function frameSheets() {
  const crops = { a: '210 60 440 280', b: '90 60 600 290', c: '50 60 440 300' };
  const small = matchMedia('(max-width: 899px)');
  const apply = () => Object.entries(crops).forEach(([k, box]) => $(`[data-draw="house-${k}"] svg`)?.setAttribute('viewBox', small.matches ? box : '0 0 800 360'));
  small.addEventListener('change', apply);
  apply();
}

export function drawings({ reduce }) {
  chart();
  sunCompare();
  aurora(reduce);
  glacier();
  seismo();
  gauge();
  houses();
  frameSheets();
}
