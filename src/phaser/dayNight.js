// Local hour, RGB and opacity. Matching endpoints keep midnight seamless.
const frames = [
  [0, 16, 24, 59, 0.60],
  [4, 16, 24, 59, 0.60],
  [5, 73, 53, 104, 0.40],
  [6, 255, 136, 85, 0.22],
  [7, 255, 221, 153, 0.05],
  [8, 255, 255, 255, 0],
  [16, 255, 255, 255, 0],
  [17, 255, 204, 102, 0.10],
  [18, 255, 119, 51, 0.25],
  [19, 136, 68, 136, 0.35],
  [20, 48, 40, 88, 0.45],
  [21, 16, 24, 59, 0.60],
  [24, 16, 24, 59, 0.60],
];

export function lightingColor(date, mode = 'auto') {
  const hour = mode === 'day' ? 12 : mode === 'night' ? 0 :
    date.getHours() + date.getMinutes() / 60 + date.getSeconds() / 3600;
  const next = frames.findIndex(([time]) => time > hour);
  const a = frames[next - 1];
  const b = frames[next];
  const t = (hour - a[0]) / (b[0] - a[0]);
  const smooth = t * t * (3 - 2 * t);
  const mix = (i) => a[i] + (b[i] - a[i]) * smooth;
  return `rgba(${Math.round(mix(1))}, ${Math.round(mix(2))}, ${Math.round(mix(3))}, ${mix(4).toFixed(5)})`;
}
