export const graph = {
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
            throw Error("Unknown chart kind");
    }
}
