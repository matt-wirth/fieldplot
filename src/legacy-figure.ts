import type { Figure } from "./core.js";
export function upgradeFigure(spec: Figure): Figure {
  const kind: string = spec.kind;
  if (kind === "stackedBar" || kind === "clusteredBar")
    return {
      ...spec,
      kind: "bar",
      options: {
        ...spec.options,
        mode: kind === "stackedBar" ? "stack" : "cluster",
      },
    } as Figure;
  if (["bar3d", "column3d", "scatter3d", "bubble3d"].includes(kind))
    return {
      ...spec,
      kind: kind.slice(0, -2),
      options: { ...spec.options, dimensions: 3 },
    } as Figure;
  throw Error("Unknown chart kind: " + kind);
}
