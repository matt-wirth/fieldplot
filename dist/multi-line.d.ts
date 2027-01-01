import type { MultiLine, Options } from "./core.js";
export declare function mountMultiLine(host: HTMLElement, data: MultiLine, options?: Options): {
    highlight(i: number | null): void;
    setZoom: (value: number, point?: number[]) => void;
    getZoom: () => number;
    zoomRange: readonly [number, number];
    stats: {
        frames: number;
        vertices: number;
        uploads: number;
    };
    request: () => void;
    dispose(): void;
};
