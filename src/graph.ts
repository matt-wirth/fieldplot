import type { Inputs, MarkKind } from "./marks-data.js";
import type {
  Figure,
  Options,
  Lines,
  MultiLine,
  Vec,
  Areas,
  Pie,
  Surfaces,
} from "./core.js";
type ChartOptions<
  M extends Options["mode"] = never,
  D extends 2 | 3 = never,
> = Omit<Options, "mode" | "dimensions"> & { mode?: M; dimensions?: D };
type MarkOptions<K extends MarkKind> = K extends "bar" | "column"
  ? ChartOptions<"cluster" | "stack", 2 | 3>
  : K extends "scatter" | "bubble"
    ? ChartOptions<never, 2 | 3>
    : ChartOptions;
function declaration<K extends MarkKind>(kind: K) {
  return (data: Inputs[K], options: MarkOptions<K> = {} as MarkOptions<K>) => ({
    kind,
    data,
    options,
  });
}
export const graph = {
  bar: declaration("bar"),
  column: declaration("column"),
  scatter: declaration("scatter"),
  bubble: declaration("bubble"),
  box: declaration("box"),
  histogram: declaration("histogram"),
  waterfall: declaration("waterfall"),
  contour: declaration("contour"),
  heatmap: declaration("heatmap"),

  line: (data: Lines | MultiLine, options: ChartOptions = {}): Figure => ({
    kind: "line",
    data,
    options,
  }),
  pie: (data: Pie, options: ChartOptions = {}): Figure => ({
    kind: "pie",
    data,
    options,
  }),
  area: (
    data: Areas | Vec,
    options: ChartOptions<"stack" | "ratio"> = {},
  ): Figure => ({
    kind: "area",
    data,
    options,
  }),
  wireframe: (data: Surfaces, options: ChartOptions = {}): Figure => ({
    kind: "wireframe",
    data,
    options,
  }),
  volume: (
    data: Surfaces,
    options: ChartOptions<"stack" | "ratio"> = {},
  ): Figure => ({
    kind: "volume",
    data,
    options,
  }),
};
export async function mount(host: HTMLElement, spec: Figure) {
  // Accept figures saved by older clients without exporting alternate constructors.
  if (!Object.hasOwn(graph, spec.kind))
    spec = (await import("./legacy-figure.js")).upgradeFigure(spec);
  if ((spec.options?.mode as string) === "share")
    spec = { ...spec, options: { ...spec.options, mode: "ratio" } };
  switch (spec.kind) {
    case "line":
      if ("series" in spec.data)
        return (await import("./multi-line.js")).mountMultiLine(
          host,
          spec.data,
          spec.options,
        );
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
