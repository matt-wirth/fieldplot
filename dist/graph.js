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
    areaStacked: (data, options = {})=>({
            kind: "area",
            data,
            options: {
                ...options,
                mode: "stack"
            }
        }),
    areaRatio: (data, options = {})=>({
            kind: "area",
            data,
            options: {
                ...options,
                mode: "share"
            }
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
    switch(spec.kind){
        case "line":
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
