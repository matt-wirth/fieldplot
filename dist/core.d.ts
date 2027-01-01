import type { MarkFigure } from "./marks-data.js";
export type Vec = readonly number[] | Float32Array | Float64Array;
export type Grid = readonly Vec[];
export type Axis = {
    min?: number;
    max?: number;
    scale?: "linear" | "log";
};
export type Options = {
    levels?: readonly number[];
    bins?: number;
    z?: Axis;
    x?: Axis;
    y?: Axis;
    dimensions?: 2 | 3;
    mode?: "stack" | "ratio" | "cluster";
    palette?: readonly string[];
    /** Legacy accents-only option. */
    colors?: string[];
    detail?: number;
    wireframeColor?: "elevation" | "monochrome";
};
export type Series<T> = {
    name: string;
    values: T;
};
export type Lines = Vec | {
    x?: Vec;
    y: Vec;
};
export type MultiLine = {
    x?: Vec;
    series: (Series<Vec> & {
        band?: {
            low: Vec;
            high: Vec;
        };
    })[];
};
export type Areas = {
    x?: Vec;
    series: Series<Vec>[];
};
export type Surfaces = Grid | {
    x?: Vec;
    y?: Vec;
    series: Series<Grid>[];
};
export type Pie = {
    labels: string[];
    values: Vec;
};
export type Figure = MarkFigure | {
    kind: "line";
    data: Lines | MultiLine;
    options: Options;
} | {
    kind: "pie";
    data: Pie;
    options: Options;
} | {
    kind: "area";
    data: Areas | Vec;
    options: Options;
} | {
    kind: "wireframe" | "volume";
    data: Surfaces;
    options: Options;
};
export declare const palette: string[];
export declare function rgb(hex: string): number[];
export declare function mixColor(a: string, b: string, t: number): string;
export declare function resolvePalette(o?: Options): {
    background: string;
    foreground: string;
    accents: string[];
    grid: string;
    axisBand: string;
    category: (index: number) => string;
};
export type ChartTheme = ReturnType<typeof resolvePalette>;
export declare function colors(o: Options): string[];
export declare function coords(v: Vec | undefined, n: number): Vec;
export declare function shell(host: HTMLElement, theme?: {
    background: string;
    foreground: string;
    accents: string[];
    grid: string;
    axisBand: string;
    category: (index: number) => string;
}): {
    root: HTMLDivElement;
    canvas: HTMLCanvasElement;
    tip: HTMLOutputElement;
    show: (x: number, y: number, s: string) => void;
    pin: (text: string, point?: {
        x?: number;
        y?: number;
    }, at?: number[]) => void;
    unpin: () => void;
    onTap: (hit: (x: number, y: number) => void, commitOnContact?: boolean) => void;
    movePin: (x: number, y: number) => void;
    pinnedAt: () => number[] | undefined;
    transformPin: (tx: (v: number) => number, ty: (v: number) => number) => void;
};
export declare function scheduler(root: HTMLElement, draw: () => void): {
    request: () => void;
    dispose(): void;
};
export declare function size(canvas: HTMLCanvasElement): {
    w: number;
    h: number;
    d: number;
};
