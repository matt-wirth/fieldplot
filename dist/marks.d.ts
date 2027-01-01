import type { MarkFigure } from "./marks-data.js";
export declare function mountMarks(host: HTMLElement, spec: MarkFigure): {
    pick: (x: number, y: number) => string;
    orbit?: ((dx: number, dy: number) => void) | undefined;
    stats: {
        frames: number;
        uploads: number;
        marks: number;
    };
    highlight: (i: number | null) => void;
    groups: string[];
    setZoom: (value: number, point?: number[]) => void;
    getZoom: () => number;
    zoomRange: readonly [number, number];
    request: () => void;
    dispose(): void;
};
