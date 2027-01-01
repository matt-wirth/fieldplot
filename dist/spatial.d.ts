import type { Options, Surfaces } from "./core.js";
export declare function mountSpatial(host: HTMLElement, kind: "volume" | "wireframe", data: Surfaces, o: Options): {
    orbit: (a: number, b: number) => void;
    highlight(index: number | null): void;
    setSection: (f: number) => void;
    pick: (px: number, py: number, select?: boolean) => string;
    request: () => void;
    dispose(): void;
    setZoom: (value: number, point?: number[]) => void;
    getZoom: () => number;
    zoomRange: readonly [number, number];
    stats: {
        frames: number;
        uploads: number;
        triangles: number;
        stride: number;
        sourceRows: number;
        sourceColumns: number;
        renderer: string;
    };
    elevationScale: {
        min: number;
        max: number;
        colors: readonly string[];
    } | undefined;
    setWireframeColor(mode: "elevation" | "monochrome"): void;
};
