import { zoomControl } from "./zoom.js";
import { axisHit, intercept } from "./intercepts.js";
import { coords, resolvePalette, shell, scheduler, size } from "./core.js";
import type { Lines, Options, Axis, Vec } from "./core.js";
export const line = (data: Lines, options: Options = {}) => ({
  kind: "line" as const,
  data,
  options,
});
export function scale(low: number, high: number, o: Axis = {}) {
  const log = o.scale === "log";
  let a = o.min ?? low,
    b = o.max ?? high;
  if (!Number.isFinite(a) || !Number.isFinite(b) || a > b || (log && a <= 0))
    throw Error("Invalid axis domain");
  if (a === b) {
    if (o.min !== undefined && o.max !== undefined)
      throw Error("Axis bounds must differ");
    if (o.min === undefined) a = log ? a / 1.1 : a - 1;
    if (o.max === undefined) b = log ? b * 1.1 : b + 1;
  }
  const f = log ? Math.log : (x: number) => x,
    lo = f(a),
    span = f(b) - lo;
  let factor = 1,
    offset = 0;
  return {
    zoom(next: number, anchor: number) {
      const previous = factor,
        old = offset;
      offset = Math.max(
        0,
        Math.min(1 - 1 / next, offset + anchor * (1 / factor - 1 / next)),
      );
      factor = next;
      return (v: number) => (old + v / previous - offset) * factor;
    },
    pos: (v: number) => ((f(v) - lo) / span - offset) * factor,
    val: (t: number) =>
      log
        ? Math.exp(lo + (offset + t / factor) * span)
        : lo + (offset + t / factor) * span,
  };
}
export function cartesianZoom(
  canvas: HTMLCanvasElement,
  x: ReturnType<typeof scale>,
  y: ReturnType<typeof scale>,
  pinnedAt: () => number[] | undefined,
  transformPin: (tx: (v: number) => number, ty: (v: number) => number) => void,
  redraw: () => void,
) {
  return zoomControl(canvas, 1, 32, (factor, _, point) => {
    const w = canvas.clientWidth - 64,
      h = canvas.clientHeight - 43;
    const [px, py] = point ?? pinnedAt() ?? [48 + w / 2, 15 + h / 2];
    const clamp = (n: number) => Math.max(0, Math.min(1, n));
    transformPin(
      x.zoom(factor, clamp((px - 48) / w)),
      y.zoom(factor, clamp(1 - (py - 15) / h)),
    );
    redraw();
  });
}
export function ticks(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  x: ReturnType<typeof scale>,
  y: ReturnType<typeof scale>,
  theme = resolvePalette(),
) {
  ctx.fillStyle = theme.axisBand;
  ctx.fillRect(0, 10, 48, h - 35);
  ctx.fillRect(48, h - 28, w - 50, 28);
  ctx.strokeStyle = theme.foreground;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(48, 15);
  ctx.lineTo(48, h - 28);
  ctx.lineTo(w - 16, h - 28);
  ctx.stroke();
  ctx.font = "11px system-ui";
  ctx.fillStyle = theme.foreground;
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const t = i / 4,
      py = h - 28 - t * (h - 43),
      px = 48 + t * (w - 64);
    ctx.strokeStyle = theme.grid;
    ctx.beginPath();
    ctx.moveTo(48, py);
    ctx.lineTo(w - 16, py);
    ctx.stroke();
    ctx.textAlign = "right";
    ctx.fillText(String(+y.val(t).toPrecision(3)), 42, py + 4);
    ctx.textAlign = "center";
    ctx.fillText(String(+x.val(t).toPrecision(3)), px, h - 9);
  }
}
export function nearest(x: Vec, v: number) {
  let a = 0,
    b = x.length - 1;
  while (a < b) {
    const m = (a + b) >> 1;
    if (x[m] < v) a = m + 1;
    else b = m;
  }
  return a && v - x[a - 1] < x[a] - v ? a - 1 : a;
}
export function linePath(
  ctx: CanvasRenderingContext2D,
  x: Vec,
  values: Vec,
  xs: ReturnType<typeof scale>,
  ys: ReturnType<typeof scale>,
  w: number,
  h: number,
) {
  ctx.beginPath();
  let started = false,
    last = -1,
    min = -1,
    max = -1,
    end = -1,
    count = 0;
  function emit(i: number) {
    const px = 48 + xs.pos(x[i]) * (w - 64),
      py = h - 28 - ys.pos(values[i]) * (h - 43);
    if (started) ctx.lineTo(px, py);
    else ctx.moveTo(px, py);
    started = true;
    count++;
  }
  function flush() {
    if (end < 0) return;
    for (const i of new Set([Math.min(min, max), Math.max(min, max), end]))
      emit(i);
    end = -1;
  }
  const first = Math.max(0, nearest(x, xs.val(0)) - 1),
    endIndex = Math.min(x.length, nearest(x, xs.val(1)) + 2);
  for (let i = first; i < endIndex; i++) {
    if (Number.isNaN(values[i])) {
      flush();
      started = false;
      last = -1;
      continue;
    }
    const col = Math.floor(xs.pos(x[i]) * (w - 64));
    if (end < 0 || col !== last) {
      flush();
      emit(i);
      min = max = i;
      last = col;
    } else {
      if (values[i] < values[min]) min = i;
      if (values[i] > values[max]) max = i;
    }
    end = i;
  }
  flush();
  return count;
}
export function mountLine(host: HTMLElement, data: Lines, o: Options = {}) {
  const values = "y" in data ? data.y : data,
    x = coords("y" in data ? data.x : undefined, values.length);
  if (!values.length) throw Error("Line needs samples");
  let lo = Infinity,
    hi = -Infinity;
  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    if (Number.isNaN(v)) continue;
    if (!Number.isFinite(v) || (o.y?.scale === "log" && v <= 0))
      throw Error("Invalid y at sample " + i);
    lo = Math.min(lo, v);
    hi = Math.max(hi, v);
  }
  const xs = scale(x[0], x[x.length - 1], o.x),
    ys = scale(lo, hi, o.y),
    theme = resolvePalette(o),
    color = theme.category(0);
  if (o.x?.scale === "log" && x[0] <= 0)
    throw Error("Log x requires positive coordinates");
  const { root, canvas, show, pin, onTap, pinnedAt, transformPin } = shell(
      host,
      theme,
    ),
    ctx = canvas.getContext("2d")!;
  const stats = { frames: 0, uploads: 0, vertices: 0 };
  const life = scheduler(root, () => {
    const { w, h, d } = size(canvas);
    ctx.setTransform(d, 0, 0, d, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ticks(ctx, w, h, xs, ys, theme);
    ctx.save();
    ctx.beginPath();
    ctx.rect(48, 15, w - 64, h - 43);
    ctx.clip();
    const count = linePath(ctx, x, values, xs, ys, w, h);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.restore();
    stats.frames++;
    stats.vertices = count;
  });
  canvas.onpointermove = (e) => {
    const t = (e.offsetX - 48) / (canvas.clientWidth - 64),
      i = nearest(x, xs.val(t));
    show(
      e.offsetX,
      e.offsetY,
      t >= 0 && t <= 1 && Number.isFinite(values[i])
        ? "x " + x[i] + " · y " + Number(values[i].toPrecision(6))
        : "",
    );
  };
  onTap((px, py) => {
    const axis = axisHit(px, py, canvas.clientWidth, canvas.clientHeight);
    if (axis) {
      pin(intercept(axis, xs, ys, x, [{ name: "y", values }]), axis);
      return;
    }
    const t = (px - 48) / (canvas.clientWidth - 64);
    if (t < 0 || t > 1) return;
    const i = nearest(x, xs.val(t)),
      y = ys.pos(values[i]);
    if (y >= 0 && y <= 1)
      pin("x " + x[i] + " · y " + Number(values[i].toPrecision(6)), {
        x: xs.pos(x[i]),
        y,
      });
  }, true);
  return {
    ...life,
    stats,
    ...cartesianZoom(canvas, xs, ys, pinnedAt, transformPin, life.request),
  };
}
