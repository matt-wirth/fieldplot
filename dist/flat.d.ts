import type { Areas, Vec, Pie, Options } from "./core.js";
export declare function mountFlat(host: HTMLElement, kind: "area" | "pie", data: Areas | Pie | Vec, o: Options): {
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
};
