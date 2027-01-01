# Fieldplot

Fieldplot is a dependency-free TypeScript library for interactive 2D charts and 3D surfaces. Pass an array to `graph.line` and you get a chart with fitted axes, zoom, and tap-to-inspect. The modules for that chart total 8.0 KiB gzipped. Wireframes and volumes load WebGL on demand. Discrete charts, including 3D bars and points, use Canvas.

[API reference](./docs/api.md) · [Download the interactive demo](https://github.com/matt-wirth/fieldplot/raw/refs/heads/main/Fieldplot-UAT.html) and open it in your browser. It runs offline on desktop and mobile.

The function names the chart type. Use `mode` for its layout and `dimensions: 3` for 3D bars, columns, scatterplots, and bubbles.

## Examples

| Chart | Call |
| --- | --- |
| ![Line rising from 18 to 28 with a dip at the third reading](./docs/examples/line.png) | **Line**<br>`graph.line([18, 19, 17, 23, 28, 26])` |
| ![Observed and forecast lines with a shaded forecast interval](./docs/examples/multiLine.png) | **Multi-series line**<br>`graph.line(forecast)`<br>`{ x, series }`. Each series has a name and values. Add `band: { low, high }` to shade a range. Tap to read all series at the same x. |
| ![Pie divided into four energy sources](./docs/examples/pie.png) | **Pie · Energy mix**<br>`graph.pie(energyMix)`<br>`energyMix = { labels, values }` |
| ![Area](./docs/examples/areaSingle.png) | **Area**<br>`graph.area(readings)`<br>An array of readings. |
| ![Stacked area](./docs/examples/areaStacked.png) | **Stacked area**<br>`graph.area(generation, { mode: "stack" })`<br>Bands add up to total generation. |
| ![Area ratio](./docs/examples/area.png) | **Area ratio**<br>`graph.area(generation, { mode: "ratio" })`<br>Bands show fractions of the total at each x. Both area variants accept `{ series }`. |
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
| ![Scatter example](./docs/examples/scatter.png) | **Scatter**<br>`graph.scatter(points)`<br>points = { x, y } |
| ![3D scatter example](./docs/examples/scatter3d.png) | **3D scatter**<br>`graph.scatter(points, { dimensions: 3 })`<br>points = { x, y, z } |
| ![Bubble example](./docs/examples/bubble.png) | **Bubble**<br>`graph.bubble(points)`<br>points = { x, y, size } · Area represents size. |
| ![3D bubble example](./docs/examples/bubble3d.png) | **3D bubble**<br>`graph.bubble(points, { dimensions: 3 })`<br>points = { x, y, z, size } |
| ![Box and whisker example](./docs/examples/box.png) | **Box and whisker**<br>`graph.box(runs)`<br>runs = { series } · Raw samples per group. Whiskers extend to the last observations within 1.5 IQR of the box. |
| ![Histogram example](./docs/examples/histogram.png) | **Histogram**<br>`graph.histogram(samples, { bins: 12 })`<br>samples is an array of observations. |
| ![Heatmap example](./docs/examples/heatmap.png) | **Heatmap**<br>`graph.heatmap(activity)`<br>activity[y][x] is the cell value. |
| ![Contour lines following the hills and valleys of a height grid](./docs/examples/contour.png) | **Contour**<br>`graph.contour(heights)`<br>Tap a contour to read its elevation. Set `levels` to choose elevations. |
| ![Running balance from sales, returns, freight and renewals](./docs/examples/waterfall.png) | **Waterfall**<br>`graph.waterfall(changes)`<br>`{ start, labels, values }`. Supply signed changes. The chart computes the closing total. |
| ![Wireframe relief colored by elevation](./docs/examples/wireframe.png) | **Wireframe · Relief**<br>`graph.wireframe(heights)`<br>`heights[y][x]` is the elevation at one grid point. |
| ![Solid basin with eight layers visible along the sides](./docs/examples/volume.png) | **Volume · Layered basin**<br>`graph.volume(basin)`<br>`basin = { series }` where each series has a name and a grid of layer thicknesses. |

For bar and column charts, pass `{ labels, series }` to compare multiple series. They cluster by default. Set `mode: "stack"` to add their values within each category.

Pass any figure to `mount`. Give the plot element a height.

```js
import { graph, mount } from "./dist/graph.js";

const chart = await mount(document.querySelector("#plot"), graph.pie(energyMix));
```

[Example datasets and calls](./cases.js)

## Rendering performance

- **Dense lines.** Fieldplot keeps the highs and lows in each pixel column. In the gallery benchmark, it drew a million samples with 2,267 vertices and preserved a spike just one sample wide.
- **3D surfaces.** Orbiting moves the camera and reuses the mesh. The eight-layer basin recorded zero additional geometry uploads during orbit. On the same 512 × 512 grid, selecting a point took 0.20 ms on average in preview and 0.68 ms at full detail.
- **Idle charts.** Fieldplot redraws on demand. A chart can stay open with a value pinned without running a continuous render loop.

These measurements come from Chromium at 640 × 400 using SwiftShader software rendering. [Benchmark results](./benchmarks.json) · [Test harness](./tests/browser.py)

## Color

Set `palette: [background, foreground, ...accents]` or omit it to use the default theme. Categories use accents in order. With five accents, the sixth category uses the first color again. Wireframes blend the accents from low to high elevation.

## Run the gallery

Run `npm start` from the repository and open [localhost:8080](http://localhost:8080). See [the gallery datasets and calls](./cases.js).
