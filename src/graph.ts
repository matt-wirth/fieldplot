import type {
  Figure,
  Options,
  Lines,
  Vec,
  Areas,
  Pie,
  Surfaces,
} from "./core.js";
export const graph = {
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
      throw Error("Unknown chart kind");
  }
}
