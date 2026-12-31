import type { Inputs, MarkKind } from "./marks-data.js";
import type {
  Figure,
  Options,
  Lines,
  Vec,
  Areas,
  Pie,
  Surfaces,
} from "./core.js";
function declaration<K extends MarkKind>(kind: K) {
  return (data: Inputs[K], options: Options = {}) => ({ kind, data, options });
}
export const graph = {
  bar: declaration("bar"),
  column: declaration("column"),
  stackedBar: declaration("stackedBar"),
  clusteredBar: declaration("clusteredBar"),
  bar3d: declaration("bar3d"),
  column3d: declaration("column3d"),
  scatter: declaration("scatter"),
  scatter3d: declaration("scatter3d"),
  bubble: declaration("bubble"),
  bubble3d: declaration("bubble3d"),
  box: declaration("box"),
  histogram: declaration("histogram"),
  heatmap: declaration("heatmap"),

  line: (data: Lines, options: Options = {}): Figure => ({
    kind: "line",
    data,
    options,
  }),
  pie: (data: Pie, options: Options = {}): Figure => ({
    kind: "pie",
    data,
    options,
  }),
  area: (data: Areas | Vec, options: Options = {}): Figure => ({
    kind: "area",
    data,
    options,
  }),
  areaStacked: (data: Areas, options: Options = {}): Figure => ({
    kind: "area",
    data,
    options: { ...options, mode: "stack" },
  }),
  areaRatio: (data: Areas, options: Options = {}): Figure => ({
    kind: "area",
    data,
    options: { ...options, mode: "share" },
  }),
  wireframe: (data: Surfaces, options: Options = {}): Figure => ({
    kind: "wireframe",
    data,
    options,
  }),
  volume: (data: Surfaces, options: Options = {}): Figure => ({
    kind: "volume",
    data,
    options,
  }),
};
export async function mount(host: HTMLElement, spec: Figure) {
  switch (spec.kind) {
    case "line":
      return (await import("./line.js")).mountLine(
        host,
        spec.data,
        spec.options,
      );
    case "pie":
    case "area":
      return (await import("./flat.js")).mountFlat(
        host,
        spec.kind,
        spec.data,
        spec.options,
      );
    case "volume":
    case "wireframe":
      return (await import("./spatial.js")).mountSpatial(
        host,
        spec.kind,
        spec.data,
        spec.options,
      );
    default:
      return (await import("./marks.js")).mountMarks(host, spec);
  }
}
