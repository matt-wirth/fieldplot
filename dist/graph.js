function declaration(kind) {
    return (data, options = {})=>({
            kind,
            data,
            options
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
    line: (data, options = {})=>({
            kind: "line",
            data,
            options
        }),
    pie: (data, options = {})=>({
            kind: "pie",
            data,
            options
        }),
    area: (data, options = {})=>({
            kind: "area",
            data,
            options
        }),
    wireframe: (data, options = {})=>({
            kind: "wireframe",
            data,
            options
        }),
    volume: (data, options = {})=>({
            kind: "volume",
            data,
            options
        })
};
export async function mount(host, spec) {
    if (!Object.hasOwn(graph, spec.kind)) spec = (await import("./legacy-figure.js")).upgradeFigure(spec);
    if (spec.options?.mode === "share") spec = {
        ...spec,
        options: {
            ...spec.options,
            mode: "ratio"
        }
    };
    switch(spec.kind){
        case "line":
            if ("series" in spec.data) return (await import("./multi-line.js")).mountMultiLine(host, spec.data, spec.options);
            return (await import("./line.js")).mountLine(host, spec.data, spec.options);
        case "pie":
        case "area":
            return (await import("./flat.js")).mountFlat(host, spec.kind, spec.data, spec.options);
        case "volume":
        case "wireframe":
            return (await import("./spatial.js")).mountSpatial(host, spec.kind, spec.data, spec.options);
        default:
            return (await import("./marks.js")).mountMarks(host, spec);
    }
}
