import { mount } from "./dist/graph.js";
import { resolvePalette } from "./dist/core.js";
import { cases } from "./cases.js";
const $ = (id) => document.getElementById(id);
let current,
  selected = 0,
  version = 0;
function updateZoom() {
  if (!current) return;
  const value = current.getZoom(),
    [min, max] = current.zoomRange;
  $("zoom-level").textContent = Math.round(value * 100) + "%";
  $("zoom-out").disabled = value <= min;
  $("zoom-in").disabled = value >= max;
  $("zoom-reset").disabled = value === 1;
}
function onActivate(s, toggle) {
  // Native touchend can arrive even when a compatibility click is suppressed.
  let start,
    lastTouch = -Infinity;
  s.addEventListener(
    "touchstart",
    (e) => {
      start = e.touches.length === 1 ? e.touches[0] : null;
    },
    { passive: true },
  );
  s.addEventListener("touchcancel", () => (start = null));
  s.addEventListener(
    "touchend",
    (e) => {
      const t = e.changedTouches[0];
      if (
        !start ||
        !t ||
        Math.hypot(t.clientX - start.clientX, t.clientY - start.clientY) > 14
      ) {
        start = null;
        return;
      }
      start = null;
      e.preventDefault();
      lastTouch = performance.now();
      toggle();
    },
    { passive: false },
  );
  s.onclick = (e) => {
    if (e.detail === 0 || performance.now() - lastTouch > 700) toggle();
  };
}
onActivate($("zoom-in"), () => current?.setZoom(current.getZoom() * 1.5));
onActivate($("zoom-out"), () => current?.setZoom(current.getZoom() / 1.5));
onActivate($("zoom-reset"), () => current?.setZoom(1));
$("plot").addEventListener("fieldplot-zoom", updateZoom);
$("surface-color").onchange = () => {
  current?.setWireframeColor?.($("surface-color").value);
  $("elevation-key").hidden = $("surface-color").value === "monochrome";
};
async function select(i) {
  const token = ++version;
  current?.dispose();
  current = null;
  selected = i;
  const c = cases[i],
    surface = c.kind === "Volume",
    spatial = surface || c.kind === "Wireframe" || c.kind.startsWith("3D");
  [...$("list").children].forEach((b, j) =>
    b.setAttribute("aria-current", String(i === j)),
  );
  $("timing").hidden = !spatial;
  $("result").textContent = "";
  $("bench").disabled = false;
  $("title").textContent = c.name;
  $("unit").textContent = c.unit;
  $("kind").textContent = c.kind;
  $("controls").hidden = !surface;
  $("relief-controls").hidden = c.kind !== "Wireframe";
  $("modeLabel").hidden = $("resLabel").hidden = i !== 4;
  $("legend").replaceChildren();
  delete $("legend").dataset.focused;
  $("plot").replaceChildren();

  $("metrics").textContent = "Preparing…";
  $("help").textContent =
    spatial
      ? "Drag to orbit · Pinch to zoom · Tap to mark a point"
      : c.kind === "Pie"
        ? "Tap a slice to pin its value"
        : ["Area", "Stacked area", "Area ratio", "Line"].includes(c.kind)
          ? "Tap a sample or a shaded axis to pin its values"
          : "Tap a mark to pin its value";
  try {
    const spec = c.make(Number($("detail").value), $("mode").value);
    const handle = await mount($("plot"), spec);
    if (token !== version) {
      handle.dispose();
      return;
    }
    current = handle;
    const scale = handle.elevationScale;
    if (scale) {
      $("surface-color").value = spec.options.wireframeColor ?? "elevation";
      $("height-min").textContent = Number(scale.min.toPrecision(3));
      $("height-max").textContent = Number(scale.max.toPrecision(3));
      $("height-ramp").style.background =
        "linear-gradient(to right," + scale.colors.join(",") + ")";
      $("elevation-key").hidden = $("surface-color").value === "monochrome";
    }
    updateZoom();
    const panel = $("plot").querySelector(
      'section[aria-label="Pinned selection"]',
    );
    const trace = (text) =>
      document.dispatchEvent(
        new CustomEvent("fieldplot-state", { detail: text }),
      );
    const observer = new MutationObserver(() => {
      if (!panel.hidden)
        trace(
          "Pinned · " +
            panel.querySelector("output").textContent.split("\n")[0],
        );
    });
    observer.observe(panel.querySelector("output"), {
      childList: true,
      characterData: true,
      subtree: true,
    });
    const dispose = handle.dispose;
    handle.dispose = () => {
      observer.disconnect();
      dispose();
    };
    trace("Ready · " + c.name);
    const labels =
      handle.groups ??
      spec.data.series?.map((s) => s.name) ??
      spec.data.labels ??
      [];
    let focus = null;
    function syncLegend(i) {
      focus = i;
      $("legend").dataset.focused = focus === null ? "false" : "true";
      [...$("legend").children].forEach((b, i) =>
        b.setAttribute("aria-pressed", String(i === focus)),
      );
    }

    const chartRoot = panel.parentElement;
    chartRoot.addEventListener("fieldplot-focus", (e) => syncLegend(e.detail));
    const theme = resolvePalette(spec.options);
    labels.forEach((label, k) => {
      const s = document.createElement("button"),
        dot = document.createElement("i");
      dot.style.background = theme.category(k);
      s.type = "button";
      s.setAttribute("aria-pressed", "false");
      function toggle() {
        focus = focus === k ? null : k;
        handle.highlight(focus);
        trace("Legend · " + (focus === null ? "all" : labels[focus]));
        syncLegend(focus);
      }
      onActivate(s, toggle);
      s.append(dot, label);
      $("legend").append(s);
    });
    $("slice").value = 100;
    $("position").textContent = "100%";
    requestAnimationFrame(() => {
      if (token === version)
        $("metrics").textContent =
          handle.stats.triangles !== undefined
            ? handle.stats.triangles.toLocaleString() + " triangles"
            : handle.stats.vertices
              ? handle.stats.vertices.toLocaleString() + " path vertices"
              : handle.stats.marks !== undefined
                ? handle.stats.marks.toLocaleString() + " marks"
                : "Canvas 2D";
    });
  } catch (e) {
    if (token === version) $("metrics").textContent = e.message;
    throw e;
  }
}
cases.forEach((c, i) => {
  const b = document.createElement("button");
  b.textContent = c.name;
  b.onclick = () => select(i);
  $("list").append(b);
});
$("slice").oninput = () => {
  current?.setSection?.(Number($("slice").value) / 100);
  $("position").textContent = $("slice").value + "%";
  requestAnimationFrame(() => {
    if (current?.stats.triangles)
      $("metrics").textContent =
        current.stats.triangles.toLocaleString() + " triangles";
  });
};
$("mode").onchange = $("detail").onchange = () => select(selected);
await select(0);

$("bench").onclick = async () => {
  const handle = current,
    token = version;
  if (!handle?.orbit) return;
  $("bench").disabled = true;
  $("result").textContent = "Measuring 90 frames…";
  let last = 0;
  const intervals = [];
  for (let i = 0; i < 96 && token === version; i++) {
    handle.orbit(0.012, 0);
    const now = await new Promise(requestAnimationFrame);
    if (i >= 6) intervals.push(now - last);
    last = now;
  }
  if (token !== version) return;
  intervals.sort((a, b) => a - b);
  $("result").textContent =
    "Median " +
    intervals[44].toFixed(1) +
    " ms · p95 " +
    intervals[85].toFixed(1) +
    " ms";
  $("bench").disabled = false;
};
