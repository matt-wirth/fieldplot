# Fieldplot

Fieldplot is a dependency-free TypeScript library for interactive charts in the browser. Tap a line to inspect a sample, select a contour to read its elevation, or cut through a volume to inspect its layers. Charts redraw on demand. A single-series line loads 8.0 KiB of gzipped JavaScript. Wireframes and volumes load their WebGL2 renderer separately.

**[Open the interactive demo](https://matt-wirth.github.io/fieldplot/)** · [Download the offline demo](https://github.com/matt-wirth/fieldplot/raw/refs/heads/main/Fieldplot-UAT.html) · [API reference](./docs/api.md) · [Rendering benchmarks](#rendering-performance)

## Quick start

The live gallery updates on each push to `main`. For offline use, download the HTML file and open it in a browser. To run it from source, use Node.js 24 or later:

```sh
git clone https://github.com/matt-wirth/fieldplot.git
cd fieldplot
npm start
```

Open [localhost:8080](http://localhost:8080). The checkout includes the compiled modules; the gallery needs no dependency installation.

## Embed a chart

Copy the entire `dist/` directory beside your HTML file and serve both over HTTP. Each renderer loads its dependencies relative to that directory.

```html
<!doctype html>
<meta name="viewport" content="width=device-width, initial-scale=1">
<div id="signal" style="height: 18rem"></div>
<script type="module">
  import { graph, mount } from "./dist/graph.js";

  const signal = graph.line([18, 19, 17, 23, 28, 26]);
  const chart = await mount(document.querySelector("#signal"), signal);
  // Call chart.dispose() when the host is removed.
</script>
```

Use `mode` for layout and `dimensions: 3` for 3D bars, columns, scatterplots, and bubbles. For a bundled TypeScript application, see [package imports](./docs/api.md#package-imports).

## Examples

[Lines and areas](#lines-and-areas) · [Categories and totals](#categories-and-totals) · [Points and distributions](#points-and-distributions) · [Grids and surfaces](#grids-and-surfaces)

### Lines and areas

| Chart | Call |
| --- | --- |
| ![Line rising from 18 to 28 with a dip at the third reading](./docs/examples/line.png) | **Line**<br>`graph.line([18, 19, 17, 23, 28, 26])` |
| ![Observed and forecast lines with a shaded forecast interval](./docs/examples/multiLine.png) | **Multi-series line**<br>`graph.line(forecast)`<br>`{ x, series }`. Each series has a name and values. Add `band: { low, high }` to shade a range. Tap to read all series at the same x. |
| ![Area](./docs/examples/areaSingle.png) | **Area**<br>`graph.area(readings)`<br>An array of readings. |
| ![Stacked area](./docs/examples/areaStacked.png) | **Stacked area**<br>`graph.area(generation, { mode: "stack" })`<br>Bands add up to total generation. |
| ![Area ratio](./docs/examples/area.png) | **Area ratio**<br>`graph.area(generation, { mode: "ratio" })`<br>Bands show fractions of the total at each x. Both area variants accept `{ series }`. |

### Categories and totals

| Chart | Call |
| --- | --- |
| ![Pie divided into four energy sources](./docs/examples/pie.png) | **Pie · Energy mix**<br>`graph.pie(energyMix)`<br>`energyMix = { labels, values }` |
| ![Bar](./docs/examples/bar.png) | **Bar**<br>`graph.bar(sales)`<br>`sales = { labels, values }` |
| ![Column example](./docs/examples/column.png) | **Column**<br>`graph.column(sales)`<br>Use the same data for vertical columns. |
| ![Clustered bar](./docs/examples/clusteredBar.png) | **Clustered bar**<br>`graph.bar(regionalSales, { mode: "cluster" })` |
| ![Stacked bar](./docs/examples/stackedBar.png) | **Stacked bar**<br>`graph.bar(regionalSales, { mode: "stack" })` |
| ![Clustered column](./docs/examples/columnClustered.png) | **Clustered column**<br>`graph.column(regionalSales, { mode: "cluster" })` |
| ![Stacked column](./docs/examples/columnStacked.png) | **Stacked column**<br>`graph.column(regionalSales, { mode: "stack" })` |
| ![Clustered 3D bar](./docs/examples/bar3d.png) | **Clustered 3D bar**<br>`graph.bar(regionalSales, { dimensions: 3, mode: "cluster" })` |
| ![Stacked 3D bar](./docs/examples/bar3dStacked.png) | **Stacked 3D bar**<br>`graph.bar(regionalSales, { dimensions: 3, mode: "stack" })` |
| ![Clustered 3D column](./docs/examples/column3d.png) | **Clustered 3D column**<br>`graph.column(regionalSales, { dimensions: 3, mode: "cluster" })` |
| ![Stacked 3D column](./docs/examples/column3dStacked.png) | **Stacked 3D column**<br>`graph.column(regionalSales, { dimensions: 3, mode: "stack" })` |
| ![Running balance from sales, returns, freight and renewals](./docs/examples/waterfall.png) | **Waterfall**<br>`graph.waterfall(changes)`<br>`{ start, labels, values }`. Supply signed changes. The chart computes the closing total. |

### Points and distributions

| Chart | Call |
| --- | --- |
| ![Scatter example](./docs/examples/scatter.png) | **Scatter**<br>`graph.scatter(points)`<br>points = { x, y } |
| ![3D scatter example](./docs/examples/scatter3d.png) | **3D scatter**<br>`graph.scatter(points, { dimensions: 3 })`<br>points = { x, y, z } |
| ![Bubble example](./docs/examples/bubble.png) | **Bubble**<br>`graph.bubble(points)`<br>points = { x, y, size } · Area represents size. |
| ![3D bubble example](./docs/examples/bubble3d.png) | **3D bubble**<br>`graph.bubble(points, { dimensions: 3 })`<br>points = { x, y, z, size } |
| ![Box and whisker example](./docs/examples/box.png) | **Box and whisker**<br>`graph.box(runs)`<br>runs = { series } · Raw samples per group. Whiskers extend to the last observations within 1.5 IQR of the box. |
| ![Histogram example](./docs/examples/histogram.png) | **Histogram**<br>`graph.histogram(samples, { bins: 12 })`<br>samples is an array of observations. |

### Grids and surfaces

| Chart | Call |
| --- | --- |
| ![Heatmap example](./docs/examples/heatmap.png) | **Heatmap**<br>`graph.heatmap(activity)`<br>activity[y][x] is the cell value. |
| ![Contour lines following the hills and valleys of a height grid](./docs/examples/contour.png) | **Contour**<br>`graph.contour(heights)`<br>Tap a contour to read its elevation. Set `levels` to choose elevations. |
| ![Wireframe relief colored by elevation](./docs/examples/wireframe.png) | **Wireframe · Relief**<br>`graph.wireframe(heights)`<br>`heights[y][x]` is the elevation at one grid point. |
| ![Solid basin with eight layers visible along the sides](./docs/examples/volume.png) | **Volume · Layered basin**<br>`graph.volume(basin)`<br>`basin = { series }` where each series has a name and a grid of layer thicknesses. |

[Runnable datasets and chart declarations](./cases.js)

## Rendering performance

- **Dense lines.** Fieldplot keeps the highs and lows in each pixel column. In the gallery benchmark, it drew a million samples with 2,267 vertices and preserved a spike just one sample wide.
- **3D surfaces.** Orbiting moves the camera and reuses the mesh. The eight-layer basin recorded zero additional geometry uploads during orbit. On the same 512 × 512 grid, selecting a point took 0.20 ms on average in preview and 0.68 ms at full detail.
- **Idle charts.** Fieldplot redraws on demand. A chart can stay open with a value pinned without running a continuous render loop.

These measurements come from Chromium at 640 × 400 using SwiftShader software rendering. [Benchmark results](./benchmarks.json) · [Test harness](./tests/browser.py)

## Development

Run `npm run build` after editing the TypeScript source or gallery. It regenerates the browser modules in `dist/` and the self-contained `Fieldplot-UAT.html`. See [build and test commands](./docs/api.md#build-and-test).

## License

[BSD 3-Clause License](./LICENSE).
