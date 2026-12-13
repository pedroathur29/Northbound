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
  const at = (h, m = 0) => `${f(((h + m / 60) / 24) * 100)}%`;
  const day = (name, hours, rise, set, dusk, riseText, setText) => `<div class="day">
    <p class="day__name"><b>${name}</b> ${hours} horas de sol</p>
    <div class="day__bar${dusk ? '' : ' day__bar--bright'}" style="--rise:${rise};--set:${set};${dusk ? `--dawn:${dusk[0]};--nightfall:${dusk[1]}` : ''}" role="img" aria-label="${name}: o sol nasce às ${riseText} e se põe às ${setText}.">
      <i class="day__sun"></i>
    </div>
    <p class="day__times" aria-hidden="true" style="--rise:${rise};--set:${set}"><span>nasce ${riseText}</span><span>se põe ${setText}</span></p>
  </div>`;
  el.innerHTML = `<h3 class="suns__title">O mesmo lugar, dois dias bem diferentes</h3>
    <p class="suns__how">Cada barra são as 24 horas de um dia em Reykjavík. O amarelo é o tempo com sol.</p>
    ${day('Junho', 21, at(2, 52), at(23, 56), null, '2h52', '23h56')}
    ${day('Dezembro', 4, at(11, 19), at(15, 29), [at(10), at(16, 48)], '11h19', '15h29')}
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

export function drawings({ reduce }) {
  chart();
  sunCompare();
  aurora(reduce);
  glacier();
  seismo();
  gauge();
}
