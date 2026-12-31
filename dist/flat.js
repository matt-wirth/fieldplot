import { zoomControl } from "./zoom.js";
import { axisHit, intercept } from "./intercepts.js";
import { shell, size, scheduler, resolvePalette, coords } from "./core.js";
import { ticks, scale, nearest, cartesianZoom } from "./line.js";
export function mountFlat(host, kind, data, o) {
    const pie = kind === "pie", p = data;
    const series = pie ? [
        {
            name: "",
            values: p.values
        }
    ] : "series" in data ? data.series : [
        {
            name: "Value",
            values: data
        }
    ];
    const n = series[0]?.values.length;
    if (!n || series.some((s)=>s.values.length !== n || s.values.some((v)=>!Number.isFinite(v) || v < 0))) throw Error("Expected matching nonnegative finite series");
    if (pie && p.labels.length !== n) throw Error("Pie label count differs");
    const x = coords("x" in data ? data.x : undefined, n), totals = Float64Array.from(x, (_, i)=>series.reduce((v, s)=>v + s.values[i], 0));
    const sum = pie ? totals.reduce((a, b)=>a + b, 0) : 0;
    if (pie && !sum) throw Error("Pie total is zero");
    let high = 0;
    for (const v of totals)high = Math.max(v, high);
    const share = o.mode === "ratio", xs = scale(x[0], x[n - 1], o.x), ys = scale(0, share ? 1 : high, o.y);
    const theme = resolvePalette(o), { root, canvas, show, pin, unpin, onTap, pinnedAt, transformPin, movePin } = shell(host, theme), ctx = canvas.getContext("2d"), stats = {
        frames: 0,
        uploads: 0
    };
    let focus = null;
    let pieZoom = 1;
    const edges = series.map(()=>new Float64Array(n));
    for(let i = 0; i < n; i++){
        let v = 0;
        series.forEach((s, k)=>edges[k][i] = (v += s.values[i]) / (share ? totals[i] || 1 : 1));
    }
    const life = scheduler(root, ()=>{
        const { w, h, d } = size(canvas);
        ctx.setTransform(d, 0, 0, d, 0, 0);
        ctx.clearRect(0, 0, w, h);
        stats.frames++;
        if (pie) {
            let angle = -Math.PI / 2;
            totals.forEach((v, i)=>{
                const next = angle + 2 * Math.PI * v / sum;
                ctx.beginPath();
                ctx.moveTo(w / 2, h / 2);
                ctx.arc(w / 2, h / 2, Math.min(w, h) * 0.41 * pieZoom, angle, next);
                ctx.closePath();
                ctx.globalAlpha = focus === null || focus === i ? 1 : 0.6;
                ctx.fillStyle = theme.category(i);
                ctx.fill();
                ctx.lineWidth = focus === i ? 4 : 1;
                ctx.strokeStyle = focus === i ? theme.foreground : theme.background;
                ctx.stroke();
                angle = next;
            });
            ctx.globalAlpha = 1;
            return;
        }
        ticks(ctx, w, h, xs, ys, theme);
        ctx.save();
        ctx.beginPath();
        ctx.rect(48, 15, w - 64, h - 43);
        ctx.clip();
        const px = (i)=>48 + xs.pos(x[i]) * (w - 64), py = (v)=>h - 28 - ys.pos(v) * (h - 43);
        series.forEach((s, k)=>{
            let i = 0;
            while(i < n){
                while(i < n && share && !totals[i])i++;
                const start = i;
                if (i === n) break;
                ctx.beginPath();
                ctx.moveTo(px(i), py(edges[k][i]));
                while(i < n && (!share || totals[i])){
                    ctx.lineTo(px(i), py(edges[k][i]));
                    i++;
                }
                for(let j = i - 1; j >= start; j--)ctx.lineTo(px(j), py(k ? edges[k - 1][j] : 0));
                ctx.closePath();
                ctx.globalAlpha = focus === null || focus === k ? 1 : 0.12;
                ctx.fillStyle = theme.category(k);
                ctx.fill();
            }
        });
        ctx.restore();
    });
    function sliceAt(px, py) {
        const dx = px - canvas.clientWidth / 2, dy = py - canvas.clientHeight / 2;
        if (Math.hypot(dx, dy) > Math.min(canvas.clientWidth, canvas.clientHeight) * 0.41 * pieZoom) return -1;
        let value = (Math.atan2(dy, dx) + Math.PI * 2.5) % (2 * Math.PI) / (2 * Math.PI) * sum;
        return totals.findIndex((t)=>(value -= t) < 0);
    }
    function sliceLabel(i) {
        return p.labels[i] + " · " + totals[i] + " (" + (100 * totals[i] / sum).toFixed(1) + "%)";
    }
    function highlight(index, at) {
        focus = index;
        if (pie) {
            if (index === null) unpin();
            else {
                let preceding = 0;
                for(let i = 0; i < index; i++)preceding += totals[i];
                const angle = -Math.PI / 2 + 2 * Math.PI * (preceding + totals[index] / 2) / sum;
                const w = canvas.clientWidth, h = canvas.clientHeight, r = Math.min(w, h) * 0.27 * pieZoom;
                pin(sliceLabel(index), undefined, at ?? [
                    w / 2 + r * Math.cos(angle),
                    h / 2 + r * Math.sin(angle)
                ]);
            }
        }
        root.dispatchEvent(new CustomEvent("fieldplot-focus", {
            bubbles: true,
            detail: index
        }));
        life.request();
    }
    root.addEventListener("fieldplot-clear", ()=>{
        if (pie) highlight(null);
    });
    function inspect(px, py) {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        let msg = "";
        if (pie) {
            const i = sliceAt(px, py);
            if (i >= 0) msg = sliceLabel(i);
        } else {
            const t = (px - 48) / (w - 64), i = nearest(x, xs.val(t)), v = ys.val((h - 28 - py) / (h - 43)), k = edges.findIndex((a)=>a[i] >= v);
            if (k >= 0 && v >= 0 && t >= 0 && t <= 1 && totals[i]) msg = series[k].name + " · " + series[k].values[i] + " / " + totals[i] + " (" + (100 * series[k].values[i] / totals[i]).toFixed(1) + "%)";
        }
        return msg;
    }
    canvas.onpointermove = (e)=>show(e.offsetX, e.offsetY, inspect(e.offsetX, e.offsetY));
    onTap((px, py)=>{
        const axis = !pie && axisHit(px, py, canvas.clientWidth, canvas.clientHeight);
        if (axis) {
            const curves = series.flatMap((s, k)=>focus === null || focus === k ? [
                    {
                        name: s.name + " upper edge",
                        values: edges[k]
                    }
                ] : []);
            pin(intercept(axis, xs, ys, x, curves, (i)=>!share || totals[i] > 0), axis);
        } else if (pie) {
            const i = sliceAt(px, py);
            if (i >= 0) highlight(i, [
                px,
                py
            ]);
        } else pin(inspect(px, py));
    }, true);
    return {
        ...life,
        stats,
        highlight,
        ...pie ? zoomControl(canvas, 0.5, 4, (next, old)=>{
            pieZoom = next;
            const at = pinnedAt(), w = canvas.clientWidth / 2, h = canvas.clientHeight / 2;
            if (at) movePin(w + (at[0] - w) * next / old, h + (at[1] - h) * next / old);
            life.request();
        }) : cartesianZoom(canvas, xs, ys, pinnedAt, transformPin, life.request)
    };
}
