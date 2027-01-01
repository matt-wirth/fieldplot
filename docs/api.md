# Fieldplot API

[Mount a chart](#mount-a-chart) · [Chart types](#chart-types) · [Options](#options) · [Chart handles](#chart-handles) · [Visual gallery](../README.md#examples)

## Mount a chart

Save the example as an HTML file in the repository root. Run `npm start` and open the file through the local server. The host element needs a height.

```html
<div id="plot" style="height: 18rem"></div>
<script type="module">
  import { graph, mount } from "./dist/graph.js";

  const figure = graph.line([12, 18, 15, 22]);
  const chart = await mount(document.querySelector("#plot"), figure);
  // Call chart.dispose() when removing or replacing the chart.
</script>
```

`graph.type(data, options?)` returns a figure. `mount(element, figure)` loads the renderer and returns a promise for its handle. For a single-series line, `mountLine(element, data, options?)` from `./dist/line.js` returns the handle synchronously.

## Chart types

Numeric vectors accept arrays, `Float32Array`, or `Float64Array`. A grid is a rectangular array of vectors indexed as `grid[y][x]`. A named series has the shape `{ name, values }`.

| Function | Data | Constraints and defaults |
| --- | --- | --- |
| `line` | Vector, `{ x?, y }`, or `{ x?, series }` | Default x is the sample index. Each series may include `band: { low, high }` with one pair per sample. `NaN` breaks a line. |
| `area` | Vector or `{ x?, series }` | Nonnegative values. Series stack by default. Ratio mode leaves gaps where the total is zero. |
| `pie` | `{ labels, values }` | One nonnegative value per label. Total must be positive. |
| `bar`, `column` | `{ labels, values }` or `{ labels?, series }` | One value per category per series. Multiple series cluster by default. Stacks accumulate positive and negative values separately. |
| `scatter`, `bubble` | `{ x, y }` plus `size` for bubbles | One entry per point. For 3D, supply `z` and `dimensions: 3`. Bubble area scales with size. Zero-size bubbles are omitted. |
| `histogram` | Vector of raw observations | Equal-width bins. The last bin includes the maximum. |
| `box` | `{ series }` of raw observations | One box per series. Whiskers end at the outermost samples within 1.5 interquartile ranges of the box. Other samples appear as points. |
| `waterfall` | `{ start?, labels, values }` | Signed changes. The opening balance defaults to zero. The closing balance is computed. |
| `heatmap` | Grid | One finite value per cell. Axes use column and row indices. |
| `contour` | Grid or `{ x?, y?, values: grid }` | Minimum 2 × 2. Cells with a missing corner (`NaN`) are skipped. |
| `wireframe`, `volume` | Grid or `{ x?, y?, series }` of grids | Minimum 2 × 2. Wireframes accept signed heights. Volumes use nonnegative layer thicknesses. `NaN` creates a hole. Requires WebGL2. |

For lines, areas, and grids, explicit coordinates must be finite and strictly increasing. Scatter and bubble points can appear in any order.

### Shared x and a range band

```js
const forecast = graph.line({
  x: [1, 2, 3],
  series: [
    { name: "Observed", values: [10, 14, 12] },
    { name: "Forecast", values: [11, 13, 14],
      band: { low: [9, 11, 12], high: [13, 15, 16] } }
  ]
});
```

### One dataset, three layouts

```js
const series = [
  { name: "Solar", values: [12, 18, 15] },
  { name: "Wind",  values: [8, 7, 10] }
];
const sales = { labels: ["Jan", "Feb", "Mar"], series };

const clustered = graph.bar(sales);
const stacked = graph.column(sales, { mode: "stack", dimensions: 3 });
const fractions = graph.area({ series }, { mode: "ratio" });
```

### One grid, three views

```js
const heights = [[1, 3, 2], [2, 6, 4], [1, 4, 3]];

const cells = graph.heatmap(heights);
const contours = graph.contour(heights, { levels: [2, 3, 4, 5] });
const surface = graph.wireframe(heights);
```

## Options

| Option | Applies to | Values and defaults |
| --- | --- | --- |
| `mode` | Bar, column | `"cluster"` (default) or `"stack"`. |
| `mode` | Area, volume | `"stack"` (default) or `"ratio"`. Ratio divides each series by the total at that location. |
| `dimensions` | Bar, column, scatter, bubble | `2` (default) or `3`. |
| `x`, `y`, `z` | Line, area, scatter, bubble, contour; value axis on bar, column, box, waterfall | `{ min?, max?, scale? }`. Default bounds fit the data. Line and scatter support log scales, e.g. `{ y: { scale: "log" } }` with positive values. Use `z` for 3D points. |
| `palette` | All charts | `[background, foreground, ...accents]` as `#RRGGBB` strings. With only a background, Fieldplot selects contrasting text. Omitted accents use defaults. Category colors repeat after the last accent. |
| `bins` | Histogram | Integer from 1 to 65,536. Defaults to `ceil(sqrt(sampleCount))`. |
| `levels` | Contour | Strictly increasing finite elevations. Defaults to eight evenly spaced levels inside the data range. Constant grids have no contours. |
| `detail` | Wireframe, volume | Positive integer, default 160. Controls sampling along the longest grid dimension. Grids with holes use full detail. |
| `wireframeColor` | Wireframe | `"elevation"` (default) or `"monochrome"`. |

## Chart handles

| Member | Scope | Behavior |
| --- | --- | --- |
| `setZoom(factor)`, `getZoom()`, `zoomRange` | All | Zoom relative to the initial view. Pass `1` to reset. |
| `dispose()` | All | Release renderer resources and remove the chart from its host. |
| `highlight(index)` | Charts with selectable series, layers, or categories | Focus a zero-based index. Pass `null` to clear focus. |
| `orbit(deltaYaw, deltaPitch)` | 3D charts | Rotate the camera. Angles are in radians. |
| `setSection(fraction)` | Wireframe, volume | Cut along the y dimension at a grid row. Pass `1` for the full grid. |
| `pick(x, y)` | 3D charts and discrete charts such as bars and heatmaps | Inspect a location in canvas-local CSS pixels. Returns a label, or an empty string on a miss. |

Hover to inspect. Click or tap to pin the readout. On line and area charts, tap the x-axis for an interpolated value or the y-axis for crossings.
