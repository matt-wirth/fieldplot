import type { Grid, Options, Pie, Series, Vec } from "./core.js";
type Groups = {
    labels?: string[];
    series: Series<Vec>[];
};
type XY = {
    x: Vec;
    y: Vec;
    z?: Vec;
};
export type Inputs = {
    bar: Pie | Groups;
    column: Pie | Groups;
    scatter: XY;
    bubble: XY & {
        size: Vec;
    };
    histogram: Vec;
    box: {
        series: Series<Vec>[];
    };
    heatmap: Grid;
    contour: Grid | {
        x?: Vec;
        y?: Vec;
        values: Grid;
    };
    waterfall: {
        start?: number;
        labels: string[];
        values: Vec;
    };
};
export type MarkKind = keyof Inputs;
export type MarkFigure = {
    [K in MarkKind]: {
        kind: K;
        data: Inputs[K];
        options: Options;
    };
}[MarkKind];
export type Point = [number, number, number];
export type Mark = {
    a: Point;
    b: Point;
    group: number;
    label: string;
    shape: "rect" | "dot" | "block" | "box" | "segment";
    connector?: boolean;
    radius?: number;
    shade?: number;
    quartiles?: [number, number, number];
};
export interface Scene {
    marks: Mark[];
    axes: string[][];
    spatial: boolean;
    groups: string[];
}
export declare function makeScene(spec: MarkFigure): Scene;
export {};
