# Fieldplot

Fieldplot is a dependency-free TypeScript library for interactive 2D charts and 3D surfaces. Pass an array to `graph.line` and you get a chart with fitted axes, zoom, and tap-to-inspect. The modules for that chart total 7.8 KiB gzipped. Mount a 3D surface and Fieldplot loads the WebGL renderer on demand.

[Download the interactive demo](https://github.com/matt-wirth/fieldplot/raw/refs/heads/main/Fieldplot-UAT.html) and open it in your browser. It runs offline on desktop and mobile.

## Examples

| Chart | Call |
| --- | --- |
| ![Line rising from 18 to 28 with a dip at the third reading](./docs/examples/line.png) | **Line**<br>`graph.line([18, 19, 17, 23, 28, 26])` |
| ![Pie divided into four energy sources](./docs/examples/pie.png) | **Pie · Energy mix**<br>`graph.pie(energyMix)`<br>`energyMix = { labels, values }` |
| ![Three stacked bands showing the changing share of each power source](./docs/examples/area.png) | **Area · Generation share**<br>`graph.area(generation, { mode: "share" })`<br>`generation = { series }` where each series has a name and an array of values. |
| ![Wireframe relief colored by elevation](./docs/examples/wireframe.png) | **Wireframe · Relief**<br>`graph.wireframe(heights)`<br>`heights[y][x]` is the elevation at one grid point. |
| ![Solid basin with eight layers visible along the sides](./docs/examples/volume.png) | **Volume · Layered basin**<br>`graph.volume(basin)`<br>`basin = { series }` where each series has a name and a grid of layer thicknesses. |

Pass any figure to `mount`. Give the plot element a height.

```js
import { graph, mount } from "./dist/graph.js";

const chart = await mount(document.querySelector("#plot"), graph.pie(energyMix));
```

[Example datasets and calls](./cases.js)

## Rendering performance

- **Dense lines.** Fieldplot keeps the highs and lows in each pixel column. In the gallery benchmark, it drew a million samples with 2,267 vertices and preserved a spike just one sample wide.
- **3D surfaces.** Orbiting moves the camera and reuses the mesh. The eight-layer basin recorded zero additional geometry uploads during orbit. On the same 512 × 512 grid, selecting a point took 0.35 ms on average in preview and 1.54 ms at full detail.
- **Idle charts.** Fieldplot redraws on demand. A chart can stay open with a value pinned without running a continuous render loop.

These measurements come from Chromium at 640 × 400 using SwiftShader software rendering. [Benchmark results](./benchmarks.json) · [Test harness](./tests/browser.py)

## Color

Set `palette: [background, foreground, ...accents]` or omit it to use the default theme. Categories use accents in order. With five accents, the sixth category uses the first color again. Wireframes blend the accents from low to high elevation.

## Run the gallery

Run `npm start` from the repository and open [localhost:8080](http://localhost:8080). The [gallery examples](./cases.js) include line, pie, area, wireframe, and volume charts.
