import type { MarkFigure } from "./marks-data.js";
export type Vec = readonly number[] | Float32Array | Float64Array;
export type Grid = readonly Vec[];
export type Axis = { min?: number; max?: number; scale?: "linear" | "log" };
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
export type Series<T> = { name: string; values: T };
export type Lines = Vec | { x?: Vec; y: Vec };
export type MultiLine = {
  x?: Vec;
  series: (Series<Vec> & { band?: { low: Vec; high: Vec } })[];
};
export type Areas = { x?: Vec; series: Series<Vec>[] };
export type Surfaces = Grid | { x?: Vec; y?: Vec; series: Series<Grid>[] };
export type Pie = { labels: string[]; values: Vec };
export type Figure =
  | MarkFigure
  | { kind: "line"; data: Lines | MultiLine; options: Options }
  | { kind: "pie"; data: Pie; options: Options }
  | { kind: "area"; data: Areas | Vec; options: Options }
  | { kind: "wireframe" | "volume"; data: Surfaces; options: Options };
export const palette = [
  "#007d72",
  "#ca7041",
  "#587cc1",
  "#a75d83",
  "#b3953b",
  "#6b9b72",
  "#7665a5",
  "#599bb1",
];
export function rgb(hex: string): number[] {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
}
export function mixColor(a: string, b: string, t: number) {
  const start = rgb(a),
    end = rgb(b);
  return (
    "#" +
    start
      .map((v, i) =>
        Math.round(255 * (v + (end[i] - v) * t))
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}
function readableInk(bg: string) {
  const linear = rgb(bg).map((c) =>
    c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  );
  const luminance =
    0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
  return luminance > 0.179 ? "#000000" : "#ffffff";
}
export function resolvePalette(o: Options = {}) {
  const slots = o.palette;
  const supplied = slots === undefined ? o.colors : slots;
  if (supplied !== undefined) {
    if (!Array.isArray(supplied) || (!slots && !supplied.length))
      throw Error("Expected an array of six-digit hex colors");
    for (const color of supplied)
      if (typeof color !== "string" || !/^#[0-9a-f]{6}$/i.test(color))
        throw Error("Expected #RRGGBB palette entries");
  }
  const background = slots?.[0] ?? "#fbfcf6";
  const foreground =
    slots?.[1] ?? (slots?.length ? readableInk(background) : "#1b3332");
  const explicitAccents = slots === undefined ? o.colors : slots.slice(2);
  const accents = explicitAccents?.length ? explicitAccents : palette;
  return {
    background,
    foreground,
    accents,
    grid: mixColor(background, foreground, 0.17),
    axisBand: mixColor(background, foreground, 0.07),
    category: (index: number) => accents[index % accents.length],
  };
}
export type ChartTheme = ReturnType<typeof resolvePalette>;
export function colors(o: Options) {
  return resolvePalette(o).accents;
}
export function coords(v: Vec | undefined, n: number) {
  if (v && v.length !== n) throw Error("Coordinate and sample lengths differ");
  const a = v ?? Float64Array.from({ length: n }, (_, i) => i);
  for (let i = 0; i < n; i++)
    if (!Number.isFinite(a[i]) || (i && a[i] <= a[i - 1]))
      throw Error("Coordinates must be finite and strictly increasing");
  return a;
}
export function shell(host: HTMLElement, theme = resolvePalette()) {
  const root = document.createElement("div");
  root.style.cssText =
    "position:relative;width:100%;height:100%;overflow:hidden;display:flex;flex-direction:column";
  root.style.backgroundColor = theme.background;
  root.style.setProperty("--fp-ink", theme.foreground);
  root.style.setProperty("--fp-paper", theme.background);
  const canvas = document.createElement("canvas");
  canvas.style.cssText =
    "display:block;width:100%;height:0;flex:1;min-height:0";
  const tip = document.createElement("output");
  tip.style.cssText =
    "position:absolute;pointer-events:none;white-space:pre-line;background:var(--fp-ink);color:var(--fp-paper);padding:7px 10px;border-radius:4px;font:12px/1.55 system-ui;max-width:85%";
  tip.hidden = true;
  const panel = document.createElement("section"),
    readout = document.createElement("output"),
    clear = document.createElement("button");
  panel.setAttribute("aria-label", "Pinned selection");
  panel.hidden = true;
  panel.style.cssText =
    "position:absolute;z-index:2;max-width:calc(100% - 8px);max-height:65%;box-sizing:border-box;overflow:auto;overflow-wrap:anywhere;background:var(--fp-ink);color:var(--fp-paper);border:1px solid var(--fp-paper);border-radius:5px;padding:6px 8px;box-shadow:0 2px 8px #0003;font:14px/1.4 system-ui;pointer-events:none";

  clear.type = "button";
  clear.textContent = "×";
  clear.setAttribute("aria-label", "Clear pinned selection");
  clear.style.cssText =
    "float:right;pointer-events:auto;min-width:28px;min-height:28px;margin-left:6px;color:inherit;background:transparent;border:0;cursor:pointer;font:20px/1 system-ui";
  readout.style.whiteSpace = "pre-line";
  panel.append(clear, readout);
  const guides = document.createElement("div");
  guides.style.cssText =
    "position:absolute;pointer-events:none;left:48px;right:16px;top:15px";
  const mark = document.createElement("i");
  mark.style.position = "absolute";
  guides.append(mark);
  root.append(canvas, guides, tip, panel);
  host.append(root);
  function show(x: number, y: number, s: string) {
    if (!panel.hidden) return;
    tip.textContent = s;
    tip.hidden = !s;
    if (s) {
      tip.style.left =
        Math.max(0, Math.min(root.clientWidth - tip.offsetWidth, x + 12)) +
        "px";
      tip.style.top =
        Math.max(0, Math.min(root.clientHeight - tip.offsetHeight, y + 10)) +
        "px";
    }
  }
  canvas.onpointerleave = () => (tip.hidden = true);
  type Marker = { x?: number; y?: number };
  let marker: Marker | undefined;
  let anchor = [0.5, 0.5];
  function position() {
    if (panel.hidden) return;
    const w = root.clientWidth,
      h = root.clientHeight,
      x = anchor[0] * w,
      y = anchor[1] * h;
    const pw = panel.offsetWidth,
      ph = panel.offsetHeight;
    const left = x + 12 + pw <= w ? x + 12 : x - 12 - pw;
    const top = y - 12 - ph >= 0 ? y - 12 - ph : y + 12;
    panel.style.left = Math.max(4, Math.min(w - pw - 4, left)) + "px";
    panel.style.top = Math.max(4, Math.min(h - ph - 4, top)) + "px";
    // Long intersection lists can scroll; short labels let taps reach the plot.
    panel.style.pointerEvents =
      panel.scrollHeight > panel.clientHeight ? "auto" : "none";
  }
  root.addEventListener("fieldplot-resize", position);
  function pin(text: string, point?: Marker, at?: number[]) {
    if (at) anchor = [at[0] / canvas.clientWidth, at[1] / canvas.clientHeight];

    if (!text) return;
    tip.hidden = true;
    panel.hidden = false;
    readout.textContent = text;
    panel.scrollTop = 0;
    position();
    marker = point;
    mark.hidden = !point;
    if (point) {
      const { x, y } = point;
      mark.style.cssText =
        "position:absolute;box-sizing:border-box;" +
        (x !== undefined && y !== undefined
          ? "width:9px;height:9px;border-radius:50%;background:var(--fp-paper);border:2px solid var(--fp-ink);transform:translate(-50%,-50%);"
          : x !== undefined
            ? "height:100%;border-left:1px dashed var(--fp-ink);"
            : "width:100%;border-top:1px dashed var(--fp-ink);");
      mark.style.left = 100 * (x ?? 0) + "%";
      mark.style.top = 100 * (1 - (y ?? 1)) + "%";
    }
    guides.style.height = Math.max(0, canvas.clientHeight - 43) + "px";
  }

  function movePin(x: number, y: number) {
    anchor = [x / canvas.clientWidth, y / canvas.clientHeight];
    position();
  }
  function pinnedAt() {
    return panel.hidden
      ? undefined
      : [anchor[0] * canvas.clientWidth, anchor[1] * canvas.clientHeight];
  }
  function transformPin(tx: (v: number) => number, ty: (v: number) => number) {
    const at = pinnedAt();
    if (!at) return;
    const w = canvas.clientWidth - 64,
      h = canvas.clientHeight - 43;
    const nx = marker?.x === undefined ? undefined : tx(marker.x),
      ny = marker?.y === undefined ? undefined : ty(marker.y);
    const a = tx((at[0] - 48) / w),
      b = ty(1 - (at[1] - 15) / h);
    const px =
      marker?.y !== undefined && marker.x === undefined
        ? at[0]
        : 48 + (nx ?? a) * w;
    const py =
      marker?.x !== undefined && marker.y === undefined
        ? at[1]
        : 15 + (1 - (ny ?? b)) * h;
    pin(readout.textContent ?? "", marker ? { x: nx, y: ny } : undefined, [
      px,
      py,
    ]);
  }
  function unpin() {
    panel.hidden = true;
    readout.textContent = "";
    mark.hidden = true;
  }
  clear.onclick = () => {
    unpin();
    root.dispatchEvent(new Event("fieldplot-clear"));
  };
  function onTap(hit: (x: number, y: number) => void, commitOnContact = false) {
    let down: { id: number; x: number; y: number } | undefined;
    let dragged = false,
      handled = false;
    function activate(e: MouseEvent) {
      const rect = canvas.getBoundingClientRect();
      if (rect.width && rect.height) {
        anchor = [
          (e.clientX - rect.left) / rect.width,
          (e.clientY - rect.top) / rect.height,
        ];
        hit(anchor[0] * canvas.clientWidth, anchor[1] * canvas.clientHeight);
      }
    }
    canvas.addEventListener("pointerdown", (e) => {
      down =
        e.button === 0 && e.isPrimary
          ? { id: e.pointerId, x: e.clientX, y: e.clientY }
          : undefined;
      dragged = !down;
      handled = false;
      if (down && commitOnContact && e.pointerType === "touch") {
        activate(e);
        handled = true;
      }
    });
    function moved(e: PointerEvent) {
      if (
        down &&
        Math.hypot(e.clientX - down.x, e.clientY - down.y) >
          (e.pointerType === "touch" ? 14 : 7)
      )
        dragged = true;
    }
    canvas.addEventListener("pointermove", moved);
    canvas.addEventListener("pointercancel", () => {
      down = undefined;
      dragged = true;
    });
    canvas.addEventListener("pointerup", (e) => {
      moved(e);
      if (down?.id === e.pointerId && !dragged && !handled) {
        activate(e);
        handled = true;
      }
      down = undefined;
    });
    // Some embed hosts deliver an ordinary click without a preceding pointer sequence.
    canvas.addEventListener("click", (e) => {
      if (!handled && !dragged) activate(e);
      handled = false;
      dragged = false;
    });
  }
  return {
    root,
    canvas,
    tip,
    show,
    pin,
    unpin,
    onTap,
    movePin,
    pinnedAt,
    transformPin,
  };
}
export function scheduler(root: HTMLElement, draw: () => void) {
  let frame = 0;
  const request = () => {
    if (!frame)
      frame = requestAnimationFrame(() => {
        frame = 0;
        draw();
      });
  };
  const viewport = root.querySelector("canvas")!;
  let width = viewport.clientWidth,
    height = viewport.clientHeight;
  const observer = new ResizeObserver(() => {
    const w = viewport.clientWidth,
      h = viewport.clientHeight;
    const guide = root.children[1] as HTMLElement;
    guide.style.height = Math.max(0, h - 43) + "px";
    if (w !== width || h !== height) {
      width = w;
      height = h;
      root.dispatchEvent(new Event("fieldplot-resize"));
      request();
    }
  });
  observer.observe(viewport);
  request();
  return {
    request,
    dispose() {
      observer.disconnect();
      cancelAnimationFrame(frame);
      root.remove();
    },
  };
}
export function size(canvas: HTMLCanvasElement) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    d = Math.min(2, devicePixelRatio);
  const px = Math.max(1, Math.round(w * d)),
    py = Math.max(1, Math.round(h * d));
  if (canvas.width !== px || canvas.height !== py) {
    canvas.width = px;
    canvas.height = py;
  }
  return { w, h, d };
}
