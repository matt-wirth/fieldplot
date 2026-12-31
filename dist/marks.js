import { mixColor, resolvePalette, scheduler, shell, size } from "./core.js";
import { makeScene } from "./marks-data.js";
import { zoomControl } from "./zoom.js";
export function mountMarks(host, spec) {
    const scene = makeScene(spec), theme = resolvePalette(spec.options);
    const ui = shell(host, theme), { canvas } = ui;
    const ctx = canvas.getContext("2d");
    let yaw = -0.57, pitch = 0.42, focus = null, selected;
    let faces = [], w = 1, h = 1;
    const stats = {
        frames: 0,
        uploads: 0,
        marks: scene.marks.length
    };
    const pointMargin = scene.spatial ? 0 : Math.ceil(scene.marks.reduce((largest, mark)=>Math.max(largest, mark.radius ?? 0), 0));
    function project([x, y, z]) {
        const zoom = controls.getZoom();
        if (!scene.spatial) return [
            48 + pointMargin + Math.max(1, w - 65 - 2 * pointMargin) * (0.5 + (x - 0.5) * zoom),
            h - 30 - pointMargin - Math.max(1, h - 48 - 2 * pointMargin) * (0.5 + (y - 0.5) * zoom),
            0
        ];
        const dx = x - 0.5, dy = y - 0.5, dz = z - 0.5, c = Math.cos(yaw), s = Math.sin(yaw);
        const along = dx * s + dz * c, unit = Math.min((w - 48) * 0.59, (h - 28) * 0.61) * zoom;
        return [
            w * 0.5 + (dx * c - dz * s) * unit,
            h * 0.5 - (dy * Math.cos(pitch) - along * Math.sin(pitch)) * unit,
            dy * Math.sin(pitch) + along * Math.cos(pitch)
        ];
    }
    function stroke(a, b, color) {
        ctx.strokeStyle = color;
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
    }
    function axes() {
        ctx.font = "11px system-ui";
        ctx.lineWidth = 1;
        const categoryX = [
            "column",
            "box",
            "heatmap",
            "waterfall"
        ].includes(spec.kind);
        const categoryY = [
            "bar",
            "heatmap"
        ].includes(spec.kind);
        scene.axes.forEach((labels, axis)=>{
            if (!labels.length) return;
            const point = (t)=>[
                    axis === 0 ? t : 0,
                    axis === 1 ? t : 0,
                    axis === 2 ? t : 0
                ];
            if (scene.spatial) stroke(project(point(0)), project(point(1)), theme.foreground);
            else stroke([
                48,
                h - 30,
                0
            ], axis === 0 ? [
                w - 17,
                h - 30,
                0
            ] : [
                48,
                18,
                0
            ], theme.foreground);
            const categorical = [
                categoryX,
                categoryY,
                scene.marks[0]?.shape === "block"
            ][axis];
            const budget = scene.spatial ? 4 : Math.max(2, Math.floor((axis === 0 ? w : h) / (axis === 0 ? 65 : 27)));
            const step = Math.max(1, Math.ceil(labels.length / budget));
            for(let i = 0; i < labels.length; i += step){
                const t = categorical ? (i + 0.5) / labels.length : i / Math.max(1, labels.length - 1);
                const [x, y] = project(point(t));
                if (!scene.spatial && (axis === 0 && (x < 47 || x > w - 15) || axis === 1 && (y < 17 || y > h - 29))) continue;
                ctx.fillStyle = theme.foreground;
                ctx.textAlign = axis === 1 ? "right" : "center";
                if (scene.spatial && i === 0 && axis > 0 && !categorical) continue;
                const name = scene.spatial && !categorical ? [
                    "x ",
                    "y ",
                    "z "
                ][axis] : "";
                ctx.fillText(name + labels[i], axis === 1 ? scene.spatial ? x - 5 : 44 : x, axis === 1 ? y + 3 : scene.spatial ? y + 14 : h - 12, axis === 1 ? 60 : 80);
            }
        });
    }
    function draw() {
        ({ w, h } = size(canvas));
        const ratio = canvas.width / Math.max(w, 1);
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        ctx.clearRect(0, 0, w, h);
        stats.frames++;
        faces = [];
        axes();
        ctx.save();
        if (!scene.spatial) {
            ctx.beginPath();
            ctx.rect(48, 17, Math.max(0, w - 64), Math.max(0, h - 46));
            ctx.clip();
        }
        for (const m of scene.marks){
            const a = project(m.a), b = project(m.b);
            let color = theme.category(m.group);
            if (m.shade !== undefined) {
                const stops = spec.options.palette?.slice(2) ?? spec.options.colors ?? [];
                const ramp = stops.length > 1 ? stops : [
                    theme.background,
                    stops[0] ?? theme.category(0)
                ];
                const t = m.shade * (ramp.length - 1), i = Math.floor(t);
                color = mixColor(ramp[i], ramp[Math.min(i + 1, ramp.length - 1)], t - i);
            }
            if (m.shape === "block") {
                const corners = Array.from({
                    length: 8
                }, (_, i)=>project([
                        i & 1 ? m.b[0] : m.a[0],
                        i & 2 ? m.b[1] : m.a[1],
                        i & 4 ? m.b[2] : m.a[2]
                    ]));
                for (const [indices, light] of cubeFaces){
                    const path = new Path2D();
                    let depth = 0;
                    indices.forEach((k, i)=>{
                        const [x, y, z] = corners[k];
                        if (i) path.lineTo(x, y);
                        else path.moveTo(x, y);
                        depth += z;
                    });
                    path.closePath();
                    faces.push({
                        mark: m,
                        path,
                        depth: depth / 4,
                        color: mixColor(color, theme.background, light)
                    });
                }
            } else {
                const path = new Path2D();
                if (m.shape === "segment") {
                    path.moveTo(a[0], a[1]);
                    path.lineTo(b[0], b[1]);
                } else if (m.shape === "dot") path.arc(a[0], a[1], m.radius, 0, 2 * Math.PI);
                else if (m.shape === "box") {
                    const ys = m.quartiles.map((v)=>project([
                            0,
                            v,
                            0
                        ])[1]);
                    const mid = (a[0] + b[0]) / 2;
                    ctx.strokeStyle = theme.foreground;
                    ctx.beginPath();
                    for (const y of [
                        a[1],
                        b[1]
                    ]){
                        ctx.moveTo(a[0], y);
                        ctx.lineTo(b[0], y);
                    }
                    ctx.moveTo(mid, a[1]);
                    ctx.lineTo(mid, b[1]);
                    ctx.stroke();
                    path.rect(a[0], ys[0], b[0] - a[0], ys[2] - ys[0]);
                } else path.rect(a[0], a[1], b[0] - a[0], b[1] - a[1]);
                faces.push({
                    path,
                    depth: a[2],
                    color,
                    mark: m
                });
            }
        }
        if (scene.spatial) faces.sort((a, b)=>a.depth - b.depth);
        for (const f of faces){
            ctx.globalAlpha = focus === null || focus === f.mark.group ? 1 : 0.35;
            ctx.fillStyle = f.color;
            if (f.mark.shape === "segment") {
                ctx.strokeStyle = f.mark.connector ? theme.grid : f.color;
                ctx.lineWidth = f.mark.connector ? 1 : 1.8;
                ctx.stroke(f.path);
            } else ctx.fill(f.path);
            if (f.mark.shape === "dot" || f.mark.shape === "rect" && spec.kind === "histogram") {
                ctx.lineWidth = 0.75;
                ctx.strokeStyle = theme.background;
                ctx.stroke(f.path);
            }
            if (f.mark.quartiles) {
                const m = f.mark, median = m.quartiles[1];
                ctx.lineWidth = 2;
                stroke(project([
                    m.a[0],
                    median,
                    0
                ]), project([
                    m.b[0],
                    median,
                    0
                ]), theme.foreground);
            }
        }
        ctx.globalAlpha = 1;
        if (selected) {
            const m = selected;
            const at = project(m.a.map((v, i)=>(v + m.b[i]) / 2));
            ctx.beginPath();
            ctx.arc(at[0], at[1], 5, 0, 2 * Math.PI);
            ctx.strokeStyle = theme.background;
            ctx.lineWidth = 4;
            ctx.stroke();
            ctx.strokeStyle = theme.foreground;
            ctx.lineWidth = 2;
            ctx.stroke();
            ui.movePin(at[0], at[1]);
        }
        ctx.restore();
    }
    const life = scheduler(ui.root, draw);
    const controls = zoomControl(canvas, 0.5, 8, ()=>life.request());
    function hit(x, y) {
        if (!scene.spatial && (x < 48 || y < 17 || x > w - 16 || y > h - 29)) return;
        ctx.save();
        ctx.resetTransform();
        try {
            for(let i = faces.length - 1; i >= 0; i--){
                const face = faces[i];
                if (face.mark.shape === "segment") {
                    if (face.mark.connector) continue;
                    ctx.lineWidth = 10;
                    ctx.lineCap = "round";
                    if (ctx.isPointInStroke(face.path, x, y)) return face.mark;
                }
                if (ctx.isPointInPath(face.path, x, y)) return face.mark;
            }
        } finally{
            ctx.restore();
        }
    }
    function choose(m, x, y) {
        selected = m;
        ui.pin(m.label, undefined, [
            x,
            y
        ]);
        life.request();
    }
    ui.onTap((x, y)=>{
        const m = hit(x, y);
        if (m) choose(m, x, y);
    });
    ui.root.addEventListener("fieldplot-clear", ()=>{
        selected = undefined;
        life.request();
    });
    let drag;
    function orbit(dx, dy) {
        yaw += dx;
        pitch = Math.max(-1.35, Math.min(1.35, pitch + dy));
        life.request();
    }
    if (scene.spatial) {
        canvas.style.touchAction = "none";
        canvas.onpointerdown = (e)=>{
            if (!e.isPrimary || e.button !== 0) {
                drag = undefined;
                return;
            }
            drag = {
                x: e.clientX,
                y: e.clientY,
                id: e.pointerId
            };
            canvas.setPointerCapture(e.pointerId);
        };
        canvas.onpointerup = canvas.onpointercancel = ()=>{
            drag = undefined;
        };
    }
    canvas.onpointermove = (e)=>{
        if (drag && e.pointerId === drag.id) {
            orbit((e.clientX - drag.x) * 0.008, (e.clientY - drag.y) * 0.008);
            drag.x = e.clientX;
            drag.y = e.clientY;
            return;
        }
        const rect = canvas.getBoundingClientRect(), x = e.clientX - rect.left, y = e.clientY - rect.top;
        ui.show(x, y, hit(x, y)?.label ?? "");
    };
    function highlight(i) {
        focus = i;
        selected = undefined;
        ui.unpin();
        const m = i === null ? undefined : scene.marks.find((m)=>m.group === i);
        if (m) {
            const at = project(m.a);
            choose(m, at[0], at[1]);
        }
        life.request();
    }
    return {
        ...life,
        ...controls,
        stats,
        highlight,
        groups: scene.groups,
        ...scene.spatial ? {
            orbit
        } : {},
        pick: (x, y)=>hit(x, y)?.label ?? ""
    };
}
const cubeFaces = [
    [
        [
            0,
            1,
            3,
            2
        ],
        0.18
    ],
    [
        [
            4,
            5,
            7,
            6
        ],
        0.18
    ],
    [
        [
            0,
            4,
            6,
            2
        ],
        0.32
    ],
    [
        [
            1,
            5,
            7,
            3
        ],
        0.32
    ],
    [
        [
            0,
            1,
            5,
            4
        ],
        0
    ],
    [
        [
            2,
            3,
            7,
            6
        ],
        0
    ]
];
