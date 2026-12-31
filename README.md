# Fieldplot

A dependency-free TypeScript library for interactive charts and 3D height fields. Describe a figure with plain data, mount it in an element, and inspect it with a mouse or touchscreen.

**[Download the interactive demo from main](https://github.com/matt-wirth/fieldplot/raw/refs/heads/main/Fieldplot-UAT.html)** · [Browse the demo source](https://github.com/matt-wirth/fieldplot/blob/main/demo.js)

Open the downloaded HTML in a browser. The complete gallery runs offline. Tap a value to pin it, tap a legend entry to highlight a series, or drag a 3D surface to orbit. The download follows the latest commit on `main` and requires repository access.

![Orbiting the Fine-line relief example, with elevation colors and a wire mesh](docs/relief-preview.gif)

## Run locally

From the repository directory:

```sh
npm start
```

Open http://localhost:8080. The server binds all interfaces for testing from another device on your LAN. Prebuilt JavaScript is included. After editing source or gallery files, run `npm run build` with Node 24 or newer and commit the regenerated `dist/` and `Fieldplot-UAT.html` alongside your changes.

## Embed a chart

Give the host element an explicit height. Mount returns a handle with request(), dispose(), and diagnostic counters. Spatial handles also expose orbit(deltaYaw, deltaPitch), pick(pixelX, pixelY), and setSection(fraction). Angles are radians, pixels are relative to the plot, and a section retains rows from the lowest y coordinate through the chosen grid row.

```js
import { graph, mount } from "./dist/graph.js";

const figure = graph.line({ x: [1, 2, 4], y: [18, 24, 21] }, {
  y: { min: 10, max: 45 }, palette: ["#fbfcf6", "#1b3332", "#27685f"]
});
const chart = await mount(document.querySelector("#plot"), figure);
// On unmount:
chart.dispose();
```

For a synchronous line-only entry point use mountLine(element, data, options) from dist/line.js. The graph namespace produces declarations; plain arrays and objects can travel as JSON. Typed arrays are in-process inputs. A surface can be a rectangular array of rows or an object with optional x/y coordinates and named series of grids. Each grid uses values[yIndex][xIndex]. Coordinates are strictly increasing. Spatial charts use linear axes. Line and area expose axis overrides. Stack and share use nonnegative layer thicknesses; a single wireframe also supports signed heights. NaN represents a gap in a line or a hole in a surface. NaN is an in-process convention and needs an explicit encoding before JSON transport.

## Palette

Use `palette: [background, foreground, ...accents]`. Every slot accepts a six-digit hex string. Omit the array or use an empty array for the default theme. A lone background selects black or white foreground by contrast. Two slots set paper and ink and use the built-in accents. A supplied foreground is always respected.

The first accent colors a line. Pie slices, stacked areas and volume layers take accents in declaration order. If categories outnumber accents, only the accents repeat. Seven categories and five accents map to A, B, C, D, E, A, B. Selection and legend entries use category indices independently of color. Axes, labels, and wire lines use foreground. Grid and axis-band colors are mixed from foreground and background.

Elevation interpolates evenly through **all** supplied accents from low to high. A single accent produces a light tint, the accent itself, and a dark shade. Without explicit accents, relief uses its default terrain ramp. The elevation key shows the same stops as the shader. Legacy `colors` remains an accents-only option, including the existing wire-ink override. If both options are supplied, `palette` takes precedence.

## Try these cases

| Example | What to inspect |
| --- | --- |
| Palette cycle | Select A and F in turn. They share the first accent and highlight independently. |
| Daily signal | Hover near a vertex. The tooltip reports its original index and value. The y bounds are explicitly 10 and 45. |
| Energy mix | Verify slice labels and shares against 38, 28, 22, and 12. Move outside the circle to dismiss. |
| Generation share | Hover each band. The profile spans 0–1 with varying contributions. |
| Fine-line relief | Orbit below and above the sheet and inspect the signed heights. Shift + wheel zooms. |
| Layered basin | The same 512 × 512 × 8 source supports both preview and full geometry. Move Section to 50%, orbit toward the cut, and inspect a band. Share flattens the top. Measure orbit runs 90 timed frames on the current device after six warm-up steps. |
| Impulse trace | Look for the isolated spike at sample 510000. The reduction retains per-pixel extrema in temporal order. |
| Perforated sheet | Look through the central hole, inspect its walls, and slice through its center. |

## Rendering and limits

The source under src/ splits the declaration API, shared lifecycle, line renderer, flat marks and WebGL2 renderer. Canvas 2D draws once per size change. Tooltips use a DOM overlay. WebGL2 keeps indexed top geometry and exposed banded walls resident. Camera changes use uniforms. Sections upload only the new face, and full-detail data remain on the CPU for nearest-sample inspection. Ray picking tests the displayed mesh, culls top candidates by row, and culls wall triangles with bounding boxes.

Preview uses uniform grid subsampling and may lose a narrow peak. Any missing cell disables subsampling to preserve holes. Select Full grid on Layered basin for comparison. Picking returns the nearest original grid coordinates after intersecting the displayed surface. At changing top-layer boundaries, surface colors interpolate between vertices. This version supports one axis-aligned section. Data replacement and changing stack mode remount the figure. Palettes accept six-digit hex overrides. Viewport-driven GPU context eviction and live data patches remain outside this build.

## Reproduce the sandbox test

With a Chromium executable and Playwright for Python installed, start the modular gallery, then run:

    CHROMIUM=/path/to/chromium python tests/browser.py

The harness explicitly selects SwiftShader software rendering. It checks module loading, visible output, picking, stack percentages, zero-total gaps, log-scale validation, section changes, idle redraws, and teardown of 30 mounted charts. The JSON report records actual dimensions and browser version. First display starts after fixture generation and includes mount, a frame, and a pixel read. The harness exercises the gallery before timing, so these are warm-module timings. normalP50Ms and normalP95Ms measure animation callback intervals over 30 frames after four warm-up frames. These describe browser scheduling and may include queued GPU work. p50Ms and p95Ms use a separate orbit run with a synchronous single-pixel readback on every frame to force completion. meanPickMs averages 50 probes across the viewport. The gallery's Measure orbit button instead measures normal interactive frame intervals with no readback. Browser GPU memory residency is not measured.

## Touch inspection

Hover with a mouse to preview a value. Tap or click to pin a floating label inside the chart. The label stays after release and ignores pointer movement until another selection. Use × to dismiss it. Tapping a pie slice or its legend key outlines the slice and dims the others. Dragging a spatial chart or tapping empty space preserves the prior selection. Legend buttons toggle focus for pie slices, area series, and volume layers, including their exposed section faces. Embedders can call highlight(index) or highlight(null) on flat and spatial handles.

On line and area charts, tap the bottom axis to intersect the profile at that x coordinate, or the left axis for x crossings at that y. Interpolation follows the axis scales. A horizontal segment appears as an interval. Gaps are excluded. The area readout uses cumulative upper boundaries, and a focused series limits the query to its boundary. For dense traces the readout lists the first 24 crossings per curve and reports the total.

Run `node tests/intercepts.mjs` for numerical regression cases. Run `CHROMIUM=/path/to/chromium python tests/touch.py` to exercise the standalone gallery offline with touch input at 390 × 844.

### Interaction build 0.2.1

The gallery shows its build in the header. The shaded coordinate axes accept taps on the labels or the axis line. An ordinary click alone and a completed pointer tap both activate a selection. Small touch drift is tolerated. A real drag or cancelled gesture leaves the existing pin intact. A selected pie key pins the category value and share. As of 0.2.4, unselected pie slices draw at 60% opacity and unselected area series at 12%. The phone regression checks rendered slice opacity and the released readout, and accepts UAT_FILE to test an exact downloaded file.

### Android interaction build 0.2.2

For line, area, and pie charts, first finger contact commits the current inspection, including a tap on either axis. A scrolling gesture that begins on a 2D figure can therefore leave its starting value selected. Spatial charts continue to distinguish a tap from an orbit drag. Build 0.2.2 used a readout below the plot. Build 0.2.3 anchors it inside the plot and keeps the canvas dimensions stable. Legend buttons handle touch release as well as mouse and keyboard activation.

Interaction details at the bottom of the gallery keeps the last ten input events, errors, and selection changes in the page. The trace stays local and is cleared by reloading. It can be included in a screenshot when reporting device-specific behavior. Chromium touch emulation exercises canceled touches and suppressed compatibility clicks. Physical Android behavior needs on-device verification.

## Zoom and spatial selection · 0.2.5

Tap a wireframe or volume to mark the intersection with the displayed surface, wall, slice, or floor. The ring is a selection annotation. It follows the world position through orbit, resize, and zoom, including when the selected location turns to the far side. The readout still reports the nearest source sample. Clearing the readout also removes the ring.

Use +, −, Reset zoom, a two-finger pinch, or Shift/Ctrl + mouse wheel. Ordinary wheel input continues to scroll the page. Line and area zoom rescale both axes, with the pointer, pinch midpoint, or current selection as the zoom center when available. Pie zoom changes the radius. Spatial zoom changes camera magnification while preserving the orbit angle. For embedders, each handle exposes setZoom(factor), getZoom(), and zoomRange. A factor of 1 restores original magnification.

Wireframes use topographic coloring by default. Low elevations are blue, middle elevations green, and high elevations pale sand, with fine contours at eighths of the displayed height range. The full input grid determines the scale before mesh subsampling. Set `wireframeColor: "monochrome"` to use the original single-ink rendering, or change it on a mounted wireframe with `setWireframeColor(mode)`.
