# Fieldplot

Fieldplot is a dependency-free TypeScript library for interactive 2D charts and 3D surfaces. Pass an array to `graph.line` and you get a chart with fitted axes, zoom, and tap-to-inspect. The modules for that chart total 7.8 KiB gzipped. Mount a 3D surface and Fieldplot loads the WebGL renderer on demand.

[Download the interactive demo](https://github.com/matt-wirth/fieldplot/raw/refs/heads/main/Fieldplot-UAT.html) and open it in your browser. It runs offline on desktop and mobile.

![Rotating wireframe with ridges and valleys colored by elevation](docs/relief-preview.gif)

## Rendering performance

- **Dense lines.** Fieldplot keeps the highs and lows in each pixel column. In the gallery benchmark, it drew a million samples with 2,267 vertices and preserved a spike just one sample wide.
- **3D surfaces.** Orbiting moves the camera and reuses the mesh. The eight-layer basin recorded zero additional geometry uploads during orbit. On the same 512 × 512 grid, selecting a point took 0.35 ms on average in preview and 1.54 ms at full detail.
- **Idle charts.** Fieldplot redraws on demand. A chart can stay open with a value pinned without running a continuous render loop.

These measurements come from Chromium at 640 × 400 using SwiftShader software rendering. [Benchmark results](./benchmarks.json) · [Test harness](./tests/browser.py)

## Line charts

Give the chart element a height and pass `graph.line` an array of readings. Fieldplot uses the sample index for x and fits the axes to the data.

```html
<div id="signal" style="height: 18rem"></div>
<script type="module">
  import { graph, mount } from "./dist/graph.js";

  const signal = graph.line([18, 19, 17, 23, 28, 26]);
  const chart = await mount(document.querySelector("#signal"), signal);
  // Call chart.dispose() when removing the chart.
</script>
```

Tap a point to pin its value. Tap the x-axis to read an interpolated value, or the y-axis to find where the line crosses that level. To compare charts on the same scale, pass `{ y: { min: 10, max: 45 } }` as the second argument to `graph.line`.

For line-only embeds, import `mountLine` from `./dist/line.js`.

## Surfaces and volumes

`graph.wireframe` takes a grid of heights, with one row per y coordinate. Color shows elevation. For a solid with several layers, pass `graph.volume` a grid of thicknesses for each layer.

```js
const basin = graph.volume({
  series: [
    { name: "Basalt", values: [[4, 3], [2, 4]] },
    { name: "Shale",  values: [[1, 2], [3, 1]] },
  ],
}, { mode: "stack" });
```

In stack mode, the top surface shows the total thickness. Use `mode: "share"` to compare proportions at each location. In the **Layered basin** demo, drag the **Section** slider to expose the layers. Drag the plot to orbit. Switch to the full grid to inspect details the coarser preview may miss.

## Color

Set `palette: [background, foreground, ...accents]` or omit it to use the default theme. Categories use accents in order. With five accents, the sixth category uses the first color again. Wireframes blend the accents from low to high elevation.

## Run the gallery

Run `npm start` from the repository and open [localhost:8080](http://localhost:8080). The [gallery examples](./cases.js) include line, pie, area, wireframe, and volume charts.
