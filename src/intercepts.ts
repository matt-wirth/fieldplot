import type { Vec } from "./core.js";
type Scale = { pos(v: number): number; val(t: number): number };
type Curve = { name: string; values: Vec };
const fmt = (v: number) => Number(v.toPrecision(6)).toString();
export function axisHit(px: number, py: number, w: number, h: number) {
  const x = (px - 48) / (w - 64),
    y = (h - 28 - py) / (h - 43);
  if (px >= 44 && px <= w - 2 && py >= h - 35)
    return { x: Math.max(0, Math.min(1, x)) };
  if (py >= 4 && py <= h - 24 && px <= 55)
    return { y: Math.max(0, Math.min(1, y)) };
}
export function intercept(
  probe: { x?: number; y?: number },
  xs: Scale,
  ys: Scale,
  x: Vec,
  curves: Curve[],
  valid = (i: number) => true,
) {
  if (probe.x !== undefined) {
    const t = probe.x,
      at = xs.val(t);
    let l = 0,
      r = x.length - 1;
    while (l < r) {
      const m = (l + r) >> 1;
      if (xs.pos(x[m]) < t) l = m + 1;
      else r = m;
    }
    const b = l,
      a = Math.abs(xs.pos(x[b]) - t) < 1e-12 ? b : Math.max(0, b - 1);
    const f = a === b ? 0 : (t - xs.pos(x[a])) / (xs.pos(x[b]) - xs.pos(x[a]));
    const rows: string[] = [];
    if (
      t >= xs.pos(x[0]) - 1e-12 &&
      t <= xs.pos(x[x.length - 1]) + 1e-12 &&
      valid(a) &&
      valid(b)
    )
      for (const c of curves) {
        const p = ys.pos(c.values[a]),
          q = ys.pos(c.values[b]),
          y = p + (q - p) * f;
        if (Number.isFinite(y) && y >= -1e-12 && y <= 1 + 1e-12)
          rows.push(c.name + " = " + fmt(ys.val(y)));
      }
    return "x = " + fmt(at) + "\n" + (rows.join("\n") || "No intersection");
  }
  const level = probe.y!,
    target = ys.val(level),
    rows: string[] = [];
  for (const c of curves) {
    let from = NaN,
      to = NaN,
      count = 0;
    const preview: string[] = [];
    function flush() {
      if (Number.isNaN(from)) return;
      count++;
      if (preview.length < 24)
        preview.push(
          fmt(xs.val(from)) + (to > from + 1e-12 ? "–" + fmt(xs.val(to)) : ""),
        );
      from = to = NaN;
    }
    function add(a: number, b = a) {
      a = Math.max(0, a);
      b = Math.min(1, b);
      if (a > b) return;
      if (a > to + 1e-12) flush();
      if (Number.isNaN(from)) from = a;
      to = b;
    }
    for (let i = 0; i < x.length; i++) {
      const v = c.values[i];
      if (!valid(i) || !Number.isFinite(v)) {
        flush();
        continue;
      }
      const current = ys.pos(v);
      const equal = Math.abs(current - level) <= 1e-12;
      if (equal) add(xs.pos(x[i]));
      if (i + 1 === x.length || !valid(i + 1)) continue;
      const next = ys.pos(c.values[i + 1]);
      if (!Number.isFinite(next)) continue;
      const nextEqual = Math.abs(next - level) <= 1e-12;
      if (equal && nextEqual) add(xs.pos(x[i]), xs.pos(x[i + 1]));
      else if (!equal && !nextEqual && current < level !== next < level) {
        const f = (level - current) / (next - current);
        add(xs.pos(x[i]) + f * (xs.pos(x[i + 1]) - xs.pos(x[i])));
      }
    }
    flush();
    if (count)
      rows.push(
        c.name +
          " · x = " +
          preview.join(", ") +
          (count > preview.length ? " … (" + count + " crossings)" : ""),
      );
  }
  return "y = " + fmt(target) + "\n" + (rows.join("\n") || "No intersection");
}
