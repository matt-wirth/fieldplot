import type { Vec } from "./core.js";
type Scale = {
    pos(v: number): number;
    val(t: number): number;
};
type Curve = {
    name: string;
    values: Vec;
};
export declare function axisHit(px: number, py: number, w: number, h: number): {
    x: number;
    y?: undefined;
} | {
    y: number;
    x?: undefined;
} | undefined;
export declare function intercept(probe: {
    x?: number;
    y?: number;
}, xs: Scale, ys: Scale, x: Vec, curves: Curve[], valid?: (i: number) => boolean): string;
export {};
