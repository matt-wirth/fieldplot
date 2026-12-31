# Fieldplot

Fieldplot is a dependency-free TypeScript library for interactive 2D charts and 3D surfaces. It loads the renderer each chart needs. A line chart uses Canvas 2D. A layered surface uses WebGL2 and supports orbiting, zooming, and cross sections.

[Download the interactive demo](https://github.com/matt-wirth/fieldplot/raw/refs/heads/main/Fieldplot-UAT.html) and open it in your browser. It runs offline on desktop and mobile.

![Rotating wireframe with ridges and valleys colored by elevation](docs/relief-preview.gif)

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

For line-only embeds, import `mountLine` from `./dist/line.js`. The renderer keeps the minimum and maximum in each pixel column, so a spike one sample wide stays visible even in the gallery’s million-sample trace.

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

In stack mode, the top surface shows the total thickness. Use `mode: "share"` to compare proportions at each location. In the **Layered basin** demo, drag the **Section** slider to expose the layers. Drag the plot to orbit. The mesh stays on the GPU as the camera moves. Switch to the full grid to inspect details the coarser preview may miss.

## Color

Set `palette: [background, foreground, ...accents]` or omit it to use the default theme. Categories use accents in order. With five accents, the sixth category uses the first color again. Wireframes blend the accents from low to high elevation.

## Run the gallery

Run `npm start` from the repository and open [localhost:8080](http://localhost:8080). The [gallery examples](./cases.js) include line, pie, area, wireframe, and volume charts.
