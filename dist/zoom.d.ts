export declare function zoomControl(canvas: HTMLCanvasElement, min: number, max: number, apply: (factor: number, previous: number, point?: number[]) => void): {
    setZoom: (value: number, point?: number[]) => void;
    getZoom: () => number;
    zoomRange: readonly [number, number];
};
