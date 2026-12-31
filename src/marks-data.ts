import { coords } from "./core.js";
import type { Axis, Grid, Options, Pie, Series, Vec } from "./core.js";

type Groups = { labels?: string[]; series: Series<Vec>[] };
type XY = { x: Vec; y: Vec; z?: Vec };
export type Inputs = {
  bar: Pie | Groups;
  column: Pie | Groups;
  scatter: XY;
  bubble: XY & { size: Vec };
  histogram: Vec;
  box: { series: Series<Vec>[] };
  heatmap: Grid;
  contour: Grid | { x?: Vec; y?: Vec; values: Grid };
  waterfall: { start?: number; labels: string[]; values: Vec };
};
export type MarkKind = keyof Inputs;
export type MarkFigure = {
  [K in MarkKind]: { kind: K; data: Inputs[K]; options: Options };
}[MarkKind];
export type Point = [number, number, number];
export type Mark = {
  a: Point;
  b: Point;
  group: number;
  label: string;
  shape: "rect" | "dot" | "block" | "box" | "segment";
  connector?: boolean;
  radius?: number;
  shade?: number;
  quartiles?: [number, number, number];
};
export interface Scene {
  marks: Mark[];
  axes: string[][];
  spatial: boolean;
  groups: string[];
}
function finite(v: number) {
  if (!Number.isFinite(v)) throw Error("Expected finite values");
  return v;
}
const fmt = (v: number) => Number(v.toPrecision(4)).toString();
function extent(values: Iterable<number>, zero = false) {
  let lo = zero ? 0 : Infinity,
    hi = zero ? 0 : -Infinity;
  for (const v of values) {
    finite(v);
    lo = Math.min(lo, v);
    hi = Math.max(hi, v);
  }
  if (!Number.isFinite(lo)) throw Error("Expected data");
  return [lo, hi];
}
function scale(bounds: number[], axis?: Axis) {
  let [lo, hi] = bounds;
  lo = axis?.min ?? lo;
  hi = axis?.max ?? hi;
  finite(lo);
  finite(hi);
  const log = axis?.scale === "log";
  if (lo > hi || (log && lo <= 0)) throw Error("Invalid axis domain");
  if (lo === hi) {
    if (log) {
      lo /= 2;
      hi *= 2;
    } else {
      lo -= 0.5;
      hi += 0.5;
    }
  }
  const f = log ? Math.log : (x: number) => x;
  const a = f(lo),
    span = f(hi) - a;
  return {
    at: (v: number) => (f(v) - a) / span,
    ticks: Array.from({ length: 5 }, (_, i) =>
      fmt(log ? Math.exp(a + (span * i) / 4) : lo + (span * i) / 4),
    ),
  };
}
function paired(v: Vec, n: number) {
  if (!n || v.length !== n) throw Error("Expected matching nonempty arrays");
  for (const x of v) finite(x);
}
const p = (x: number, y: number, z = 0): Point => [x, y, z];
export function makeScene(spec: MarkFigure): Scene {
  const { kind, options } = spec;
  const marks: Mark[] = [],
    axes: string[][] = [[], [], []];
  const spatial = options.dimensions === 3;
  let groups: string[] = [];
  function mark(
    shape: Mark["shape"],
    a: Point,
    b: Point,
    group: number,
    label: string,
  ) {
    const m: Mark = { shape, a, b, group, label };
    marks.push(m);
    return m;
  }
  if (spec.kind === "scatter" || spec.kind === "bubble") {
    const d = spec.data,
      n = d.x.length;
    paired(d.y, n);
    if (spatial !== (d.z !== undefined))
      throw Error("3D points require dimensions: 3 and z coordinates");
    const z = d.z,
      sizes = "size" in d ? d.size : undefined;
    if (z) paired(z, n);
    if (sizes) paired(sizes, n);
    const x = scale(extent(d.x), options.x),
      y = scale(extent(d.y), options.y),
      depth = z && scale(extent(z), options.z);
    axes[0] = x.ticks;
    axes[1] = y.ticks;
    if (depth) axes[2] = depth.ticks;
    const maxSize = sizes ? extent(sizes)[1] : 1;
    for (let i = 0; i < n; i++) {
      if (sizes && sizes[i] < 0) throw Error("Bubble size must be nonnegative");
      if (sizes && sizes[i] === 0) continue;
      const point = p(
        x.at(d.x[i]),
        y.at(d.y[i]),
        depth && z ? depth.at(z[i]) : 0,
      );
      if (point.some((v) => !Number.isFinite(v) || v < 0 || v > 1)) continue;
      const m = mark(
        "dot",
        point,
        point,
        0,
        `x ${fmt(d.x[i])} · y ${fmt(d.y[i])}` +
          (z ? ` · z ${fmt(z[i])}` : "") +
          (sizes ? ` · size ${fmt(sizes[i])}` : ""),
      );
      m.radius = sizes ? 18 * Math.sqrt(sizes[i] / maxSize) : 4;
    }
  } else if (spec.kind === "waterfall") {
    const { labels, values } = spec.data;
    paired(values, labels.length);
    let running = finite(spec.data.start ?? 0);
    const totals = [running];
    for (const delta of values)
      totals.push((running = finite(running + delta)));
    const y = scale(extent(totals, true), options.y);
    const count = totals.length + 1;
    axes[0] = ["Start", ...labels, "End"];
    axes[1] = y.ticks;
    groups = ["Total", "Increase", "Decrease"];
    for (let i = 0; i < count; i++) {
      const total = i === 0 || i === count - 1;
      const end = totals[Math.min(i, totals.length - 1)];
      const start = total ? 0 : totals[i - 1];
      const group = total ? 0 : end >= start ? 1 : 2;
      const label = total
        ? axes[0][i] + " · " + fmt(end)
        : axes[0][i] +
          " · change " +
          fmt(values[i - 1]) +
          " · total " +
          fmt(end);
      mark(
        "rect",
        p((i + 0.12) / count, y.at(start)),
        p((i + 0.88) / count, y.at(end)),
        group,
        label,
      );
      if (i < count - 1)
        mark(
          "segment",
          p((i + 0.88) / count, y.at(end)),
          p((i + 1.12) / count, y.at(end)),
          group,
          label,
        ).connector = true;
    }
  } else if (spec.kind === "contour") {
    const d = spec.data,
      coordinates =
        "values" in d && typeof d.values !== "function"
          ? (d as { values: Grid; x?: Vec; y?: Vec })
          : undefined;
    const grid = coordinates?.values ?? (d as Grid);
    const rows = grid.length,
      cols = grid[0]?.length;
    if (rows < 2 || cols < 2)
      throw Error("Contours need at least a 2 × 2 grid");
    const x = coords(coordinates?.x, cols),
      y = coords(coordinates?.y, rows);
    const xs = scale([x[0], x[cols - 1]], options.x),
      ys = scale([y[0], y[rows - 1]], options.y);
    axes[0] = xs.ticks;
    axes[1] = ys.ticks;
    let lo = Infinity,
      hi = -Infinity;
    for (const row of grid) {
      if (row.length !== cols) throw Error("Expected a rectangular grid");
      for (const v of row)
        if (!Number.isNaN(v)) {
          finite(v);
          lo = Math.min(lo, v);
          hi = Math.max(hi, v);
        }
    }
    if (!Number.isFinite(lo)) throw Error("No finite elevations");
    const levels =
      options.levels ??
      (lo === hi
        ? []
        : Array.from({ length: 8 }, (_, i) => lo + ((hi - lo) * (i + 1)) / 9));
    for (let k = 0; k < levels.length; k++) {
      const level = finite(levels[k]);
      if (k && level <= levels[k - 1]) throw Error("Levels must be increasing");
      const label = "Elevation " + fmt(level);
      groups.push(label);
      for (let j = 0; j < rows - 1; j++)
        for (let i = 0; i < cols - 1; i++) {
          const v = [
            grid[j][i],
            grid[j][i + 1],
            grid[j + 1][i + 1],
            grid[j + 1][i],
          ];
          if (v.some(Number.isNaN)) continue;
          const hits: Point[] = [];
          for (let a = 0; a < 4; a++) {
            const b = (a + 1) % 4;
            if (v[a] >= level === v[b] >= level) continue;
            const t = (level - v[a]) / (v[b] - v[a]);
            const ax = x[i + Number(a === 1 || a === 2)],
              bx = x[i + Number(b === 1 || b === 2)];
            const ay = y[j + Number(a >= 2)],
              by = y[j + Number(b >= 2)];
            hits.push(p(xs.at(ax + t * (bx - ax)), ys.at(ay + t * (by - ay))));
          }
          // Asymptotic decider for cells with four edge crossings.
          if (
            hits.length === 4 &&
            (v[0] - level) * (v[2] - level) < (v[1] - level) * (v[3] - level)
          )
            hits.push(hits.shift()!);
          for (let a = 0; a < hits.length; a += 2)
            mark("segment", hits[a], hits[a + 1], k, label);
        }
    }
  } else if (spec.kind === "heatmap") {
    const grid = spec.data,
      rows = grid.length,
      cols = grid[0]?.length;
    if (!cols) throw Error("Expected a rectangular grid");
    let lo = Infinity,
      hi = -Infinity;
    for (const row of grid) {
      paired(row, cols);
      const [a, b] = extent(row);
      lo = Math.min(lo, a);
      hi = Math.max(hi, b);
    }
    axes[0] = Array.from({ length: cols }, (_, i) => String(i));
    axes[1] = grid.map((_, i) => String(i));
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const v = grid[j][i];
        mark(
          "rect",
          p(i / cols, j / rows),
          p((i + 1) / cols, (j + 1) / rows),
          0,
          `x ${i} · y ${j} · value ${fmt(v)}`,
        ).shade = hi === lo ? 0.5 : (v - lo) / (hi - lo);
      }
  } else if (spec.kind === "histogram") {
    const data = spec.data,
      [min, max] = extent(data);
    const n = options.bins ?? Math.ceil(Math.sqrt(data.length));
    if (!Number.isSafeInteger(n) || n < 1 || n > 65536)
      throw Error("Expected 1–65536 bins");
    const lo = min === max ? min - 0.5 : min,
      hi = min === max ? max + 0.5 : max,
      width = (hi - lo) / n;
    const counts = new Uint32Array(n);
    for (const v of data)
      counts[Math.min(n - 1, Math.floor((v - lo) / width))]++;
    const y = scale(extent(counts, true));
    axes[0] = scale([lo, hi]).ticks;
    axes[1] = y.ticks;
    counts.forEach((count, i) => {
      if (count)
        mark(
          "rect",
          p(i / n, 0),
          p((i + 1) / n, y.at(count)),
          0,
          `[${fmt(lo + i * width)}, ${fmt(lo + (i + 1) * width)}${i === n - 1 ? "]" : ")"} · count ${count}`,
        );
    });
  } else if (spec.kind === "box") {
    const series = spec.data.series;
    groups = series.map((s) => s.name);
    axes[0] = groups;
    const all = series.map((s) => {
      if (!s.values.length) throw Error("Expected samples");
      return Array.from(s.values, finite).sort((a, b) => a - b);
    });
    const y = scale(extent(all.flat()), options.y);
    axes[1] = y.ticks;
    all.forEach((a, i) => {
      const quantile = (q: number) => {
        const pos = q * (a.length - 1),
          k = Math.floor(pos);
        return a[k] + (a[Math.ceil(pos)] - a[k]) * (pos - k);
      };
      const q1 = quantile(0.25),
        median = quantile(0.5),
        q3 = quantile(0.75),
        fence = 1.5 * (q3 - q1);
      const lower = a.find((v) => v >= q1 - fence)!,
        upper = a
          .slice()
          .reverse()
          .find((v) => v <= q3 + fence)!;
      const x = (i + 0.5) / all.length;
      const m = mark(
        "box",
        p((i + 0.24) / all.length, y.at(lower)),
        p((i + 0.76) / all.length, y.at(upper)),
        i,
        `${groups[i]} · whiskers ${fmt(lower)}–${fmt(upper)}\nQ1 ${fmt(q1)} · median ${fmt(median)} · Q3 ${fmt(q3)}`,
      );
      m.quartiles = [y.at(q1), y.at(median), y.at(q3)];
      for (const v of a)
        if (v < lower || v > upper) {
          const pt = p(x, y.at(v));
          mark("dot", pt, pt, i, `${groups[i]} · outlier ${fmt(v)}`).radius = 3;
        }
    });
  } else {
    const d = spec.data as Pie | Groups;
    const single = "values" in d;
    const series = single ? [{ name: "", values: d.values }] : d.series;
    const n = series[0]?.values.length;
    if (!n) throw Error("Expected bar values");
    const labels = d.labels ?? Array.from({ length: n }, (_, i) => String(i));
    if (labels.length !== n) throw Error("Category and value lengths differ");
    groups = single ? labels : series.map((s) => s.name);
    const stack = options.mode === "stack";
    const cluster = !stack && !spatial && series.length > 1;
    const neg = new Float64Array(n),
      pos = new Float64Array(n);
    let lo = 0,
      hi = 0;
    for (const s of series) {
      paired(s.values, n);
      s.values.forEach((v, i) => {
        const end = stack ? ((v < 0 ? neg : pos)[i] += v) : v;
        lo = Math.min(lo, end);
        hi = Math.max(hi, end);
      });
    }
    neg.fill(0);
    pos.fill(0);
    const horizontal = kind === "bar";
    const value = scale([lo, hi], horizontal ? options.x : options.y);
    axes[horizontal ? 0 : 1] = value.ticks;
    axes[horizontal ? 1 : 0] = labels;
    if (spatial && !stack && !single) axes[2] = groups;
    series.forEach((s, j) =>
      s.values.forEach((v, i) => {
        const acc = v < 0 ? neg : pos;
        const start = stack ? acc[i] : 0,
          end = start + v;
        if (stack) acc[i] = end;
        const from =
          (i + 0.12 + (cluster ? (0.76 * j) / series.length : 0)) / n;
        const to = from + 0.76 / (n * (cluster ? series.length : 1));
        const front = stack ? 0.1 : (j + 0.1) / series.length,
          back = stack ? 0.9 : (j + 0.9) / series.length;
        const a = horizontal
          ? p(value.at(start), from, front)
          : p(from, value.at(start), front);
        const b = horizontal
          ? p(value.at(end), to, back)
          : p(to, value.at(end), back);
        mark(
          spatial ? "block" : "rect",
          a,
          b,
          single ? i : j,
          [labels[i], s.name, fmt(v)].filter(Boolean).join(" · "),
        );
      }),
    );
  }
  return { marks, axes, groups, spatial };
}
