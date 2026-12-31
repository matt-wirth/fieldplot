import { zoomControl } from "./zoom.js";
import { resolvePalette, rgb, mixColor, coords, shell, scheduler, size } from "./core.js";
const dot = (a, b)=>a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a, b)=>[
        a[0] - b[0],
        a[1] - b[1],
        a[2] - b[2]
    ];
const cross = (a, b)=>[
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0]
    ];
function intersect(origin, ray, a, b, c) {
    const e = sub(b, a), f = sub(c, a), p = cross(ray, f), det = dot(e, p);
    if (Math.abs(det) < 1e-10) return Infinity;
    const q = sub(origin, a), u = dot(q, p) / det;
    if (u < 0 || u > 1) return Infinity;
    const r = cross(q, e), v = dot(ray, r) / det;
    const t = dot(f, r) / det;
    return v >= 0 && u + v <= 1 && t >= 0 ? t : Infinity;
}
const vertex = `#version 300 es
layout(location=0) in vec3 pos;layout(location=1) in vec3 rgb;layout(location=2) in vec2 uv;
uniform vec3 rightAxis,upAxis,eye;uniform vec2 zoom;uniform int focus;uniform vec3 paper;
out vec3 color;out vec2 grid;out vec3 world;
void main(){vec3 p=pos-vec3(0,0,.36);gl_Position=vec4(dot(rightAxis,p)*zoom.x,dot(upAxis,p)*zoom.y,-dot(eye,p)*.22,1);color=focus<0 || int(uv.x)==focus ? rgb : mix(paper,rgb,.12);grid=uv;world=pos;}`;
const terrainStops = [
    "#477c92",
    "#71ada3",
    "#afc88c",
    "#d9bd88",
    "#f3e8cf"
];
function elevationStops(accents) {
    if (!accents.length) return terrainStops;
    if (accents.length > 1) return accents;
    return [
        mixColor(accents[0], "#ffffff", 0.72),
        accents[0],
        mixColor(accents[0], "#000000", 0.55)
    ];
}
const fragment = (wire)=>`#version 300 es
precision highp float;
precision highp int;
uniform vec3 paper;
${wire ? `uniform highp sampler2D ramp;
uniform int stopCount;
vec3 stopColor(int i){
  int width=textureSize(ramp,0).x;
  return texelFetch(ramp,ivec2(i%width,i/width),0).rgb;
}
vec3 elevation(float t){
  float s=t*float(stopCount-1);
  int i=min(int(s),stopCount-2);
  return mix(stopColor(i),stopColor(i+1),s-float(i));
}` : ""}
in vec3 color;in vec2 grid;in vec3 world;uniform int mesh;uniform float cut;uniform vec2 zRange;out vec4 pixel;
void main(){if(world.y>cut+.00001)discard;
vec3 n=normalize(cross(dFdx(world),dFdy(world)));float light=.78+.22*abs(dot(n,normalize(vec3(-.3,-.55,.9))));
vec3 ink=color*light;if(mesh!=0){
vec3 fill=paper;
if(mesh==2){
  float span=zRange.y-zRange.x;
  float t=span>0.?clamp((world.z-zRange.x)/span,0.,1.):.5;
  fill=${wire ? "elevation(t)" : "paper"};
  // Fade closely spaced contour lines before they alias.
  float level=t*8., footprint=max(fwidth(level),.0001);
  float distanceToContour=abs(fract(level+.5)-.5)/footprint;
  float contour=(1.-smoothstep(.2,1.,distanceToContour))*(1.-smoothstep(.18,.48,footprint));
  if(span>0. && t>.001 && t<.999)fill*=1.-.17*contour;
}
vec2 d=abs(fract(grid+.5)-.5)/max(fwidth(grid),vec2(.0001));float edge=min(d.x,d.y);
if(mesh==2){float a=1.-smoothstep(.15,.85,edge);ink=mix(fill*light,mix(fill*.48,color,.18),.75*a);}
else{ink=mix(fill*light,color,1.-smoothstep(.3,1.1,edge));}}
pixel=vec4(ink,1);}`;
export function mountSpatial(host, kind, data, o) {
    const wire = kind === "wireframe", share = o.mode === "share", ss = "series" in data ? data.series : [
        {
            name: "Height",
            values: data
        }
    ];
    const ny = ss[0]?.values.length, nx = ss[0]?.values[0]?.length;
    if (!(nx >= 2 && ny >= 2) || ss.some((s)=>s.values.length !== ny || s.values.some((r)=>r.length !== nx))) throw Error("Expected matching rectangular grids, at least 2 × 2");
    const x = coords("x" in data ? data.x : undefined, nx), y = coords("y" in data ? data.y : undefined, ny);
    const normalized = (v, a)=>2 * (v - a[0]) / (a[a.length - 1] - a[0]) - 1;
    const theme = resolvePalette(o);
    const stops = elevationStops(o.palette?.slice(2) ?? []);
    const pal = theme.accents.map(rgb);
    const wireInk = wire && !(o.palette === undefined && o.colors) ? rgb(theme.foreground) : undefined;
    const totals = new Float32Array(nx * ny);
    let dataMin = Infinity, dataMax = -Infinity;
    let max = 0, min = 0, holes = false;
    for(let j = 0; j < ny; j++)for(let i = 0; i < nx; i++){
        let z = 0;
        for (const s of ss){
            const v = s.values[j][i];
            if (v === Infinity || v === -Infinity || !wire && v < 0) throw Error("Invalid thickness at " + i + ", " + j);
            z += v;
        }
        if (share && !z) z = NaN;
        totals[j * nx + i] = z;
        if (Number.isNaN(z)) holes = true;
        else {
            dataMin = Math.min(dataMin, z);
            dataMax = Math.max(dataMax, z);
            max = Math.max(max, z);
            min = Math.min(min, z);
        }
    }
    if (o.detail !== undefined && (!Number.isInteger(o.detail) || o.detail < 1)) throw Error("Detail must be a positive integer");
    const stride = holes ? 1 : Math.max(1, Math.ceil((Math.max(nx, ny) - 1) / (o.detail ?? 160)));
    if (!Number.isFinite(stride) || stride < 1) throw Error("Invalid detail");
    function samples(n) {
        const result = [];
        for(let i = 0; i < n - 1; i += stride)result.push(i);
        result.push(n - 1);
        return result;
    }
    const cols = samples(nx), rows = samples(ny), W = cols.length, H = rows.length, den = share ? 1 : max - min || 1;
    const height = (v)=>0.94 * (v - (share ? 0 : min)) / den;
    const hasData = Number.isFinite(dataMin);
    const low = hasData ? share ? 1 : dataMin : 0, high = hasData ? share ? 1 : dataMax : 0;
    let wireframeColor = o.wireframeColor ?? "elevation";
    const verts = new Float32Array(W * H * 8), indices = [], walls = [], bottom = [], wallMeta = [];
    const valid = (i, j)=>Number.isFinite(totals[rows[j] * nx + cols[i]]);
    function cell(i, j) {
        return i >= 0 && j >= 0 && i < W - 1 && j < H - 1 && valid(i, j) && valid(i + 1, j) && valid(i, j + 1) && valid(i + 1, j + 1);
    }
    const at = (i, j, z)=>[
            normalized(x[cols[i]], x),
            normalized(y[rows[j]], y),
            height(z)
        ];
    for(let j = 0; j < H; j++)for(let i = 0; i < W; i++){
        const t = totals[rows[j] * nx + cols[i]];
        let k = ss.length - 1;
        while(k && ss[k].values[rows[j]][cols[i]] === 0)k--;
        verts.set([
            ...at(i, j, share ? 1 : t || 0),
            ...wireInk ?? pal[k % pal.length],
            wire ? i : k,
            j
        ], 8 * (j * W + i));
    }
    function band(out, meta, i, j, ii, jj) {
        let a = 0, b = 0;
        for(let k = 0; k < ss.length; k++){
            const va = ss[k].values[rows[j]][cols[i]], vb = ss[k].values[rows[jj]][cols[ii]];
            const aa = a + va / (share ? totals[rows[j] * nx + cols[i]] : 1), bb = b + vb / (share ? totals[rows[jj] * nx + cols[ii]] : 1);
            const corners = [
                at(i, j, a),
                at(ii, jj, b),
                at(ii, jj, bb),
                at(i, j, aa)
            ];
            for (const l of [
                0,
                1,
                2,
                0,
                2,
                3
            ])out.push(...corners[l], ...pal[k % pal.length], k, 0);
            meta.push(k, k);
            a = aa;
            b = bb;
        }
    }
    for(let j = 0; j < H - 1; j++)for(let i = 0; i < W - 1; i++){
        if (!cell(i, j)) continue;
        const v = j * W + i;
        indices.push(v, v + 1, v + W, v + 1, v + W + 1, v + W);
        if (!wire) {
            if (!cell(i - 1, j)) band(walls, wallMeta, i, j, i, j + 1);
            if (!cell(i + 1, j)) band(walls, wallMeta, i + 1, j, i + 1, j + 1);
            if (!cell(i, j - 1)) band(walls, wallMeta, i, j, i + 1, j);
            if (!cell(i, j + 1)) band(walls, wallMeta, i, j + 1, i + 1, j + 1);
            if (holes) {
                for (const [a, b] of [
                    [
                        i,
                        j
                    ],
                    [
                        i + 1,
                        j
                    ],
                    [
                        i,
                        j + 1
                    ],
                    [
                        i + 1,
                        j
                    ],
                    [
                        i + 1,
                        j + 1
                    ],
                    [
                        i,
                        j + 1
                    ]
                ])bottom.push(...at(a, b, 0), ...pal[0], -1, 0);
            }
        }
    }
    if (!wire && !holes) {
        for (const [i, j] of [
            [
                0,
                0
            ],
            [
                W - 1,
                0
            ],
            [
                0,
                H - 1
            ],
            [
                W - 1,
                0
            ],
            [
                W - 1,
                H - 1
            ],
            [
                0,
                H - 1
            ]
        ])bottom.push(...at(i, j, 0), ...pal[0], -1, 0);
    }
    let focus = null;
    const { root, canvas, show, tip, pin, onTap, movePin, unpin } = shell(host, theme);
    canvas.style.touchAction = "none";
    const gl = canvas.getContext("webgl2", {
        alpha: true,
        antialias: true
    });
    if (!gl) {
        root.remove();
        throw Error("WebGL2 unavailable in this browser");
    }
    const shaders = [], buffers = [], arrays = [];
    const prog = gl.createProgram();
    for (const [type, source] of [
        [
            gl.VERTEX_SHADER,
            vertex
        ],
        [
            gl.FRAGMENT_SHADER,
            fragment(wire)
        ]
    ]){
        const s = gl.createShader(type);
        gl.shaderSource(s, source);
        gl.compileShader(s);
        gl.attachShader(prog, s);
        shaders.push(s);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw Error(shaders.map((s)=>gl.getShaderInfoLog(s)).join("\n") + gl.getProgramInfoLog(prog));
    const U = Object.fromEntries([
        "rightAxis",
        "upAxis",
        "eye",
        "zoom",
        "mesh",
        "cut",
        "focus",
        "zRange",
        "ramp",
        "stopCount",
        "paper"
    ].map((k)=>[
            k,
            gl.getUniformLocation(prog, k)
        ]));
    gl.useProgram(prog);
    gl.uniform3fv(U.paper, rgb(theme.background));
    let ramp = null;
    if (wire) {
        const limit = gl.getParameter(gl.MAX_TEXTURE_SIZE);
        const width = Math.min(limit, stops.length), rowsNeeded = Math.ceil(stops.length / width);
        if (rowsNeeded > limit) throw Error("Elevation ramp exceeds device texture capacity");
        const pixels = new Uint8Array(width * rowsNeeded * 4);
        stops.forEach((hex, i)=>pixels.set([
                ...rgb(hex).map((v)=>Math.round(v * 255)),
                255
            ], i * 4));
        ramp = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, ramp);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, rowsNeeded, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
        gl.uniform1i(U.ramp, 0);
        gl.uniform1i(U.stopCount, stops.length);
        gl.uniform2f(U.zRange, height(low), height(high));
    }
    const stats = {
        frames: 0,
        uploads: 0,
        triangles: 0,
        stride,
        sourceRows: ny,
        sourceColumns: nx,
        renderer: gl.getParameter(gl.RENDERER)
    };
    function buffer() {
        const b = gl.createBuffer();
        buffers.push(b);
        return b;
    }
    function geometry(v) {
        const vao = gl.createVertexArray();
        arrays.push(vao);
        gl.bindVertexArray(vao);
        const b = buffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
        stats.uploads++;
        for (const [loc, len, offset] of [
            [
                0,
                3,
                0
            ],
            [
                1,
                3,
                12
            ],
            [
                2,
                2,
                24
            ]
        ]){
            gl.enableVertexAttribArray(loc);
            gl.vertexAttribPointer(loc, len, gl.FLOAT, false, 32, offset);
        }
        return {
            vao,
            b,
            count: v.length / 8
        };
    }
    const top = geometry(verts);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(indices), gl.STATIC_DRAW);
    stats.uploads++;
    const side = geometry(new Float32Array(walls)), floor = geometry(new Float32Array(bottom)), section = geometry(new Float32Array());
    let yaw = 0.86, pitch = 0.57, zoom = 0.85, cutRow = H - 1, cutY = 1, cutData = [], cutMeta = [];
    let right = [
        1,
        0,
        0
    ], up = [
        0,
        0,
        1
    ], eye = [
        0,
        -1,
        0
    ], sx = 1, sy = 1;
    let selected;
    const marker = document.createElement("i");
    marker.setAttribute("aria-label", "Selected 3D point");
    marker.style.cssText = "position:absolute;pointer-events:none;width:12px;height:12px;box-sizing:border-box;border-radius:50%;border:3px solid var(--fp-paper);background:var(--fp-ink);box-shadow:0 0 0 2px var(--fp-ink);transform:translate(-50%,-50%);z-index:1";
    marker.hidden = true;
    root.append(marker);
    function projectSelection() {
        if (!selected) return;
        const p = sub(selected, [
            0,
            0,
            0.36
        ]), x = (1 + dot(right, p) * sx) / 2, y = (1 - dot(up, p) * sy) / 2;
        marker.hidden = x < 0 || x > 1 || y < 0 || y > 1;
        marker.style.left = x * 100 + "%";
        marker.style.top = y * 100 + "%";
        movePin(x * canvas.clientWidth, y * canvas.clientHeight);
    }
    function clearPoint() {
        selected = undefined;
        marker.hidden = true;
        unpin();
    }
    root.addEventListener("fieldplot-clear", clearPoint);
    const life = scheduler(root, ()=>{
        const { w, h } = size(canvas);
        if (!w || !h) return;
        right = [
            -Math.sin(yaw),
            Math.cos(yaw),
            0
        ];
        eye = [
            Math.cos(pitch) * Math.cos(yaw),
            Math.cos(pitch) * Math.sin(yaw),
            Math.sin(pitch)
        ];
        up = cross(eye, right);
        sx = zoom * Math.min(1, h / w);
        sy = zoom * Math.min(1, w / h);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.enable(gl.DEPTH_TEST);
        gl.useProgram(prog);
        gl.uniform3fv(U.rightAxis, right);
        gl.uniform3fv(U.upAxis, up);
        gl.uniform3fv(U.eye, eye);
        gl.uniform2f(U.zoom, sx, sy);
        gl.uniform1i(U.focus, wire ? -1 : focus ?? -1);
        gl.uniform1f(U.cut, cutY);
        gl.uniform1i(U.mesh, wire ? wireframeColor === "elevation" ? 2 : 1 : 0);
        gl.bindVertexArray(top.vao);
        const topCount = holes ? indices.length : cutRow * (W - 1) * 6;
        gl.drawElements(gl.TRIANGLES, topCount, gl.UNSIGNED_INT, 0);
        gl.uniform1i(U.mesh, 0);
        for (const g of [
            side,
            floor,
            section
        ])if (g.count) {
            gl.bindVertexArray(g.vao);
            gl.drawArrays(gl.TRIANGLES, 0, g.count);
        }
        projectSelection();
        stats.frames++;
        stats.triangles = (topCount + side.count + floor.count + section.count) / 3;
    });
    function setSection(f) {
        const oldCut = cutY;
        cutRow = Math.min(H - 1, Math.max(1, Math.round(f * (H - 1))));
        cutY = normalized(y[rows[cutRow]], y);
        if (selected && oldCut !== cutY && (selected[1] > cutY + 0.00001 || Math.abs(selected[1] - oldCut) < 0.00001)) clearPoint();
        cutData = [];
        cutMeta = [];
        if (!wire && cutRow < H - 1) {
            for(let i = 0; i < W - 1; i++)if (cell(i, cutRow - 1) && cell(i, cutRow)) band(cutData, cutMeta, i, cutRow, i + 1, cutRow);
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, section.b);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(cutData), gl.DYNAMIC_DRAW);
        section.count = cutData.length / 8;
        cutBlocks = blocks(cutData);
        stats.uploads++;
        tip.hidden = true;
        life.request();
    }
    function orbit(a, b) {
        yaw += a;
        pitch = Math.max(-1.48, Math.min(1.48, pitch + b));
        tip.hidden = true;
        life.request();
    }
    function closest(a, v) {
        let l = 0, r = a.length - 1;
        while(l < r){
            const m = l + r >> 1;
            if (a[m] < v) l = m + 1;
            else r = m;
        }
        return l && v - a[l - 1] < a[l] - v ? l - 1 : l;
    }
    function blocks(data) {
        const groups = [];
        const run = 24 * 32;
        for(let from = 0; from < data.length; from += run){
            const end = Math.min(data.length, from + run), lo = [
                Infinity,
                Infinity,
                Infinity
            ], hi = [
                -Infinity,
                -Infinity,
                -Infinity
            ];
            for(let p = from; p < end; p += 8)for(let a = 0; a < 3; a++){
                lo[a] = Math.min(lo[a], data[p + a]);
                hi[a] = Math.max(hi[a], data[p + a]);
            }
            groups.push({
                from,
                end,
                lo,
                hi
            });
        }
        return groups;
    }
    const wallBlocks = blocks(walls), floorBlocks = blocks(bottom);
    let cutBlocks = blocks(cutData);
    function pick(px, py, select = false) {
        const u = (2 * px / canvas.clientWidth - 1) / sx, v = (1 - 2 * py / canvas.clientHeight) / sy;
        const ray = eye.map((n)=>-n), origin = eye.map((n, i)=>n * 4 + right[i] * u + up[i] * v + (i === 2 ? 0.36 : 0));
        let best = Infinity, layer = -1;
        function test(a, b, c, k) {
            const t = intersect(origin, ray, a, b, c);
            if (t < best && origin[1] + t * ray[1] <= cutY + 0.00001) {
                best = t;
                layer = k;
            }
        }
        function point(arr, off) {
            return [
                arr[off],
                arr[off + 1],
                arr[off + 2]
            ];
        }
        for(let j = 0; j < cutRow; j++){
            const y0 = verts[8 * j * W + 1], y1 = verts[8 * (j + 1) * W + 1];
            let xmin = -1, xmax = 1;
            if (Math.abs(ray[1]) > 1e-9) {
                const a = origin[0] + ray[0] * (y0 - origin[1]) / ray[1], b = origin[0] + ray[0] * (y1 - origin[1]) / ray[1];
                xmin = Math.min(a, b);
                xmax = Math.max(a, b);
            } else if (origin[1] < y0 || origin[1] > y1) continue;
            let l = 0, r = W - 1;
            while(l < r){
                const m = l + r >> 1;
                if (verts[m * 8] < xmin) l = m + 1;
                else r = m;
            }
            for(let i = Math.max(0, l - 1); i < W - 1 && verts[i * 8] <= xmax; i++){
                if (!cell(i, j)) continue;
                const off = 8 * (j * W + i), a = point(verts, off), b = point(verts, off + 8), c = point(verts, off + 8 * W);
                test(a, b, c, -1);
                test(b, point(verts, off + 8 * (W + 1)), c, -1);
            }
        }
        function faces(arr, meta, fallback, groups) {
            for (const g of groups){
                let enter = 0, exit = best;
                for(let a = 0; a < 3; a++){
                    if (Math.abs(ray[a]) < 1e-10) {
                        if (origin[a] < g.lo[a] || origin[a] > g.hi[a]) exit = -1;
                    } else {
                        const u = (g.lo[a] - origin[a]) / ray[a], v = (g.hi[a] - origin[a]) / ray[a];
                        enter = Math.max(enter, Math.min(u, v));
                        exit = Math.min(exit, Math.max(u, v));
                    }
                }
                if (enter > exit + 1e-6) continue;
                for(let p = g.from; p < g.end; p += 24)test(point(arr, p), point(arr, p + 8), point(arr, p + 16), meta[p / 24] ?? fallback);
            }
        }
        faces(walls, wallMeta, -1, wallBlocks);
        faces(cutData, cutMeta, -1, cutBlocks);
        faces(bottom, [], -2, floorBlocks);
        if (!Number.isFinite(best)) return "";
        const hit = origin.map((a, i)=>a + ray[i] * best), i = closest(x, x[0] + (hit[0] + 1) / 2 * (x[nx - 1] - x[0])), j = closest(y, y[0] + (hit[1] + 1) / 2 * (y[ny - 1] - y[0]));
        if (layer === -2) {
            if (select) selected = hit;
            return "Baseline · 0";
        }
        const total = totals[j * nx + i];
        if (!Number.isFinite(total)) return "";
        if (select) selected = hit;
        return "Sample (" + Number(x[i].toPrecision(5)) + ", " + Number(y[j].toPrecision(5)) + ") · total " + total.toFixed(2) + "\n" + ss.flatMap((s, k)=>layer < 0 || layer === k ? [
                s.name + "  " + s.values[j][i].toFixed(2) + (total && !wire ? "  (" + (100 * s.values[j][i] / total).toFixed(1) + "%)" : "")
            ] : []).join("\n");
    }
    let drag = false, px = 0, py = 0;
    canvas.onpointerdown = (e)=>{
        if (!e.isPrimary) {
            drag = false;
            return;
        }
        drag = true;
        px = e.clientX;
        py = e.clientY;
        canvas.setPointerCapture(e.pointerId);
    };
    canvas.onpointerup = canvas.onpointercancel = ()=>{
        drag = false;
    };
    canvas.onpointermove = (e)=>{
        if (drag) {
            orbit((px - e.clientX) * 0.009, (e.clientY - py) * 0.009);
            px = e.clientX;
            py = e.clientY;
        } else show(e.offsetX, e.offsetY, pick(e.offsetX, e.offsetY));
    };
    onTap((px, py)=>{
        const value = pick(px, py, true);
        if (value) {
            pin(value);
            projectSelection();
        }
    });
    return {
        stats,
        elevationScale: wire && hasData ? {
            min: low,
            max: high,
            colors: stops
        } : undefined,
        setWireframeColor (mode) {
            wireframeColor = mode;
            life.request();
        },
        ...zoomControl(canvas, 0.35, 6, (factor)=>{
            zoom = 0.85 * factor;
            tip.hidden = true;
            life.request();
        }),
        orbit,
        highlight (index) {
            focus = index;
            life.request();
        },
        setSection,
        pick,
        request: life.request,
        dispose () {
            life.dispose();
            if (ramp) gl.deleteTexture(ramp);
            for (const v of arrays)gl.deleteVertexArray(v);
            for (const b of buffers)gl.deleteBuffer(b);
            gl.deleteProgram(prog);
            for (const s of shaders)gl.deleteShader(s);
            gl.getExtension("WEBGL_lose_context")?.loseContext();
        }
    };
}
