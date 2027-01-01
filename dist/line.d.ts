import type { Lines, Options, Axis, Vec } from "./core.js";
export declare const line: (data: Lines, options?: Options) => {
    kind: "line";
    data: Lines;
    options: Options;
};
export declare function scale(low: number, high: number, o?: Axis): {
    zoom(next: number, anchor: number): (v: number) => number;
    pos: (v: number) => number;
    val: (t: number) => number;
};
export declare function cartesianZoom(canvas: HTMLCanvasElement, x: ReturnType<typeof scale>, y: ReturnType<typeof scale>, pinnedAt: () => number[] | undefined, transformPin: (tx: (v: number) => number, ty: (v: number) => number) => void, redraw: () => void): {
    setZoom: (value: number, point?: number[]) => void;
    getZoom: () => number;
    zoomRange: readonly [number, number];
};
export declare function ticks(ctx: CanvasRenderingContext2D, w: number, h: number, x: ReturnType<typeof scale>, y: ReturnType<typeof scale>, theme?: {
    background: string;
    foreground: string;
    accents: string[];
    grid: string;
    axisBand: string;
    category: (index: number) => string;
}): void;
export declare function nearest(x: Vec, v: number): number;
export declare function linePath(ctx: CanvasRenderingContext2D, x: Vec, values: Vec, xs: ReturnType<typeof scale>, ys: ReturnType<typeof scale>, w: number, h: number): number;
export declare function mountLine(host: HTMLElement, data: Lines, o?: Options): {
    setZoom: (value: number, point?: number[]) => void;
    getZoom: () => number;
    zoomRange: readonly [number, number];
    stats: {
        frames: number;
        uploads: number;
        vertices: number;
    };
    request: () => void;
    dispose(): void;
};
