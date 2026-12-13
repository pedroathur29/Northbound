/*
 * Daylight in Reykjavík, on the 15th of each month. Every hour, time and label
 * on the page about sunlight comes from here.
 */
export const MONTH_NAMES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

export const NOON = 13.4; // solar noon on Iceland's clock

export const clock = (t) => {
  const min = Math.round((((t % 24) + 24) % 24) * 60);
  return `${Math.floor(min / 60) % 24}h${String(min % 60).padStart(2, '0')}`;
};

// half the arc, in hours, that the sun spends above a given altitude
export const halfArc = (day, alt) => {
  const rad = Math.PI / 180;
  const lat = 64.15 * rad;
  const decl = 23.44 * Math.sin((2 * Math.PI * (day - 81)) / 365) * rad;
  const cos = (Math.sin(alt * rad) - Math.sin(lat) * Math.sin(decl)) / (Math.cos(lat) * Math.cos(decl));
  return Math.acos(Math.max(-1, Math.min(1, cos))) / rad / 15;
};

export function sunMonth(i) {
  const day = i * 30.42 + 15;
  const half = halfArc(day, -0.83);
  const civil = halfArc(day, -6); // 12 means it never gets dark
  const rise = NOON - half;
  const set = NOON + half;
  return {
    name: MONTH_NAMES[i],
    hours: Math.round(half * 2),
    rise,
    set,
    riseText: clock(rise),
    setText: clock(set),
    dusk: civil >= 12 ? null : [NOON - civil, NOON + civil],
  };
}
