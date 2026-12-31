# Fieldplot

Fieldplot is a dependency-free TypeScript library for embedding interactive charts in a web page or an agent’s response. A figure is a plain object: a chart kind, its data, and optional settings. An agent can send that figure as JSON, and the host can render it with one call. The same interface takes you from a line of daily readings to a 3D basin you can orbit and cut open.

**[Download the interactive demo](https://github.com/matt-wirth/fieldplot/raw/refs/heads/main/Fieldplot-UAT.html)** and open the HTML in your browser. The gallery runs offline, including on a phone.

![Fine-line relief rotating to reveal the shape of an elevation-colored wireframe](docs/relief-preview.gif)

## From data to an explorable chart

Give the host element a height. For a line, an array of readings is enough: Fieldplot uses the sample indices for x and fits the axes to the data.

```html
<div id="signal" style="height: 18rem"></div>
<script type="module">
  import { graph, mount } from "./dist/graph.js";

  const signal = graph.line([18, 19, 17, 23, 28, 26]);
  const chart = await mount(document.querySelector("#signal"), signal);
  // Call chart.dispose() when removing the chart.
</script>
```

Tap a point to pin its value. Tap the bottom axis to read the line between samples, or tap the left axis to find where the line crosses a threshold. Those interactions come with the chart.

When the data has another dimension, the declaration follows its shape. A wireframe takes a rectangular grid of heights, one row per y coordinate. A volume takes named grids of layer thicknesses. For example, these two layers share the same four sample locations:

```js
const basin = graph.volume({
  series: [
    { name: "Basalt", values: [[4, 3], [2, 4]] },
    { name: "Shale",  values: [[1, 2], [3, 1]] },
  ],
}, { mode: "stack" });
```

Stack mode shows total thickness. Switch to `mode: "share"` to see how much each layer contributes at each location. In the gallery’s **Layered basin**, move **Section** halfway across and drag to orbit. The exposed face lets you inspect a layer that would otherwise be buried.

## What stays small

- **Load just the renderer you use.** Lines, pies, and areas use Canvas 2D. Mounting a line never loads the WebGL renderer. A line-only embed can import `mountLine` directly from `./dist/line.js`.
- **Keep spikes visible in dense traces.** The line renderer retains extrema within each pixel column. Open **Impulse trace** to see a single-sample spike among a million readings.
- **Reuse geometry while orbiting.** The 3D renderer keeps the mesh on the GPU and updates the camera as you drag. A coarser preview can smooth away narrow features. The gallery lets you compare it with the full grid on the same eight-layer dataset.

## Defaults and overrides

Axes fit the data by default. Pass options such as `{ y: { min: 10, max: 45 } }` when several line charts need a common scale. Wireframes color by elevation by default, so ridges and depressions are visible before you move the camera.

Themes use `palette: [background, foreground, ...accents]`. Omit it for the default theme. Categories take accents in order and cycle only when they run out. Elevation instead blends through the accents from low to high.

For runnable line, pie, area, wireframe, and volume declarations, see [the gallery examples](./cases.js). To serve the gallery from a checkout, run `npm start` and open [localhost:8080](http://localhost:8080).
