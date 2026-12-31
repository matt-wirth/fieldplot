export function upgradeFigure(spec) {
    const kind = spec.kind;
    if (kind === "stackedBar" || kind === "clusteredBar") return {
        ...spec,
        kind: "bar",
        options: {
            ...spec.options,
            mode: kind === "stackedBar" ? "stack" : "cluster"
        }
    };
    if ([
        "bar3d",
        "column3d",
        "scatter3d",
        "bubble3d"
    ].includes(kind)) return {
        ...spec,
        kind: kind.slice(0, -2),
        options: {
            ...spec.options,
            dimensions: 3
        }
    };
    throw Error("Unknown chart kind: " + kind);
}
