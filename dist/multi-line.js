import { coords, resolvePalette, scheduler, shell, size } from "./core.js";
import { axisHit, intercept } from "./intercepts.js";
import { cartesianZoom, linePath, nearest, scale, ticks } from "./line.js";
export function mountMultiLine(host, data, options = {}) {
    const { series } = data, n = series[0]?.values.length;
    if (!n) throw Error("Line needs samples");
    const x = coords(data.x, n);
    if (options.x?.scale === "log" && x[0] <= 0) throw Error("Log x requires positive coordinates");
    let low = Infinity, high = -Infinity;
    for (const s of series){
        for (const values of s.band ? [
            s.values,
            s.band.low,
            s.band.high
        ] : [
            s.values
        ]){
            if (values.length !== n) throw Error("Series lengths must match");
            for (const v of values){
                if (Number.isNaN(v)) continue;
                if (!Number.isFinite(v) || options.y?.scale === "log" && v <= 0) throw Error("Invalid line value");
                low = Math.min(v, low);
                high = Math.max(v, high);
            }
        }
        if (s.band) {
            for(let i = 0; i < n; i++)if (s.band.low[i] > s.band.high[i]) throw Error("Range bounds are reversed");
        }
    }
    const xs = scale(x[0], x[n - 1], options.x), ys = scale(low, high, options.y);
    const theme = resolvePalette(options), ui = shell(host, theme), ctx = ui.canvas.getContext("2d");
    let focus = null;
    const stats = {
        frames: 0,
        vertices: 0,
        uploads: 0
    };
    const life = scheduler(ui.root, ()=>{
        const { w, h, d } = size(ui.canvas);
        ctx.setTransform(d, 0, 0, d, 0, 0);
        ctx.clearRect(0, 0, w, h);
        ticks(ctx, w, h, xs, ys, theme);
        ctx.save();
        ctx.beginPath();
        ctx.rect(48, 15, w - 64, h - 43);
        ctx.clip();
        const px = (i)=>48 + xs.pos(x[i]) * (w - 64);
        const py = (v)=>h - 28 - ys.pos(v) * (h - 43);
        const first = Math.max(0, nearest(x, xs.val(0)) - 1), last = Math.min(n, nearest(x, xs.val(1)) + 2);
        series.forEach(({ band }, k)=>{
            if (!band) return;
            ctx.fillStyle = theme.category(k);
            ctx.globalAlpha = focus === null || focus === k ? 0.22 : 0.05;
            let start = first;
            for(let i = first; i <= last; i++){
                if (i < last && Number.isFinite(band.low[i]) && Number.isFinite(band.high[i])) continue;
                if (i > start) {
                    ctx.beginPath();
                    ctx.moveTo(px(start), py(band.high[start]));
                    for(let j = start + 1; j < i; j++)ctx.lineTo(px(j), py(band.high[j]));
                    for(let j = i - 1; j >= start; j--)ctx.lineTo(px(j), py(band.low[j]));
                    ctx.closePath();
                    ctx.fill();
                }
                start = i + 1;
            }
        });
        stats.vertices = 0;
        series.forEach((s, k)=>{
            ctx.globalAlpha = focus === null || focus === k ? 1 : 0.26;
            ctx.strokeStyle = theme.category(k);
            ctx.lineWidth = 1.8;
            stats.vertices += linePath(ctx, x, s.values, xs, ys, w, h);
            ctx.stroke();
        });
        ctx.restore();
        stats.frames++;
    });
    const fmt = (v)=>Number.isFinite(v) ? Number(v.toPrecision(6)).toString() : "—";
    function sample(px) {
        const t = (px - 48) / (ui.canvas.clientWidth - 64);
        if (t < 0 || t > 1) return;
        const i = nearest(x, xs.val(t));
        const rows = series.map((s)=>s.name + "  " + fmt(s.values[i]) + (s.band ? "  [" + fmt(s.band.low[i]) + ", " + fmt(s.band.high[i]) + "]" : ""));
        return {
            text: [
                "x " + fmt(x[i]),
                ...rows
            ].join("\n"),
            x: xs.pos(x[i])
        };
    }
    ui.canvas.onpointermove = (e)=>ui.show(e.offsetX, e.offsetY, sample(e.offsetX)?.text ?? "");
    ui.onTap((px, py)=>{
        const axis = axisHit(px, py, ui.canvas.clientWidth, ui.canvas.clientHeight);
        if (axis) {
            ui.pin(intercept(axis, xs, ys, x, focus === null ? series : [
                series[focus]
            ]), axis);
            return;
        }
        const hit = sample(px);
        if (hit) ui.pin(hit.text, {
            x: hit.x
        });
    }, true);
    return {
        ...life,
        stats,
        ...cartesianZoom(ui.canvas, xs, ys, ui.pinnedAt, ui.transformPin, life.request),
        highlight (i) {
            focus = i;
            life.request();
        }
    };
}
