import type { Figure, Options, Lines, MultiLine, Vec, Areas, Pie, Surfaces } from "./core.js";
type ChartOptions<M extends Options["mode"] = never, D extends 2 | 3 = never> = Omit<Options, "mode" | "dimensions"> & {
    mode?: M;
    dimensions?: D;
};
export declare const graph: {
    bar: (data: {
        labels?: string[];
        series: import("./core.js").Series<Vec>[];
    } | Pie, options?: ChartOptions<"stack" | "cluster", 2 | 3>) => {
        kind: "bar";
        data: {
            labels?: string[];
            series: import("./core.js").Series<Vec>[];
        } | Pie;
        options: ChartOptions<"stack" | "cluster", 2 | 3>;
    };
    column: (data: {
        labels?: string[];
        series: import("./core.js").Series<Vec>[];
    } | Pie, options?: ChartOptions<"stack" | "cluster", 2 | 3>) => {
        kind: "column";
        data: {
            labels?: string[];
            series: import("./core.js").Series<Vec>[];
        } | Pie;
        options: ChartOptions<"stack" | "cluster", 2 | 3>;
    };
    scatter: (data: {
        x: Vec;
        y: Vec;
        z?: Vec;
    }, options?: ChartOptions<never, 2 | 3>) => {
        kind: "scatter";
        data: {
            x: Vec;
            y: Vec;
            z?: Vec;
        };
        options: ChartOptions<never, 2 | 3>;
    };
    bubble: (data: {
        x: Vec;
        y: Vec;
        z?: Vec;
    } & {
        size: Vec;
    }, options?: ChartOptions<never, 2 | 3>) => {
        kind: "bubble";
        data: {
            x: Vec;
            y: Vec;
            z?: Vec;
        } & {
            size: Vec;
        };
        options: ChartOptions<never, 2 | 3>;
    };
    box: (data: {
        series: import("./core.js").Series<Vec>[];
    }, options?: ChartOptions<never, never>) => {
        kind: "box";
        data: {
            series: import("./core.js").Series<Vec>[];
        };
        options: ChartOptions<never, never>;
    };
    histogram: (data: Vec, options?: ChartOptions<never, never>) => {
        kind: "histogram";
        data: Vec;
        options: ChartOptions<never, never>;
    };
    waterfall: (data: {
        start?: number;
        labels: string[];
        values: Vec;
    }, options?: ChartOptions<never, never>) => {
        kind: "waterfall";
        data: {
            start?: number;
            labels: string[];
            values: Vec;
        };
        options: ChartOptions<never, never>;
    };
    contour: (data: import("./core.js").Grid | {
        x?: Vec;
        y?: Vec;
        values: import("./core.js").Grid;
    }, options?: ChartOptions<never, never>) => {
        kind: "contour";
        data: import("./core.js").Grid | {
            x?: Vec;
            y?: Vec;
            values: import("./core.js").Grid;
        };
        options: ChartOptions<never, never>;
    };
    heatmap: (data: import("./core.js").Grid, options?: ChartOptions<never, never>) => {
        kind: "heatmap";
        data: import("./core.js").Grid;
        options: ChartOptions<never, never>;
    };
    line: (data: Lines | MultiLine, options?: ChartOptions) => Figure;
    pie: (data: Pie, options?: ChartOptions) => Figure;
    area: (data: Areas | Vec, options?: ChartOptions<"stack" | "ratio">) => Figure;
    wireframe: (data: Surfaces, options?: ChartOptions) => Figure;
    volume: (data: Surfaces, options?: ChartOptions<"stack" | "ratio">) => Figure;
};
export declare function mount(host: HTMLElement, spec: Figure): Promise<{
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
} | {
    setZoom: (value: number, point?: number[]) => void;
    getZoom: () => number;
    zoomRange: readonly [number, number];
    stats: {
        frames: number;
        uploads: number;
    };
    highlight: (index: number | null, at?: number[]) => void;
    request: () => void;
    dispose(): void;
}>;
export {};
