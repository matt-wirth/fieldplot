import { readFileSync, writeFileSync } from "node:fs";
import { posix } from "node:path";
const modules = [
  "dist/core.js","dist/zoom.js",
  "dist/line.js", "dist/multi-line.js",
  "dist/intercepts.js",
  "dist/flat.js",
  "dist/marks-data.js", "dist/marks.js",
  "dist/spatial.js",
  "dist/graph.js", "dist/legacy-figure.js",
  "cases.js",
  "demo.js",
];
const imports = {};
for (const path of modules) {
  const source = readFileSync(path, "utf8").replace(
    /(['"])(\.\/[^'"]+\.js)\1/g,
    (_, q, s) =>
      q +
      "fieldplot/" +
      posix.normalize(posix.join(posix.dirname(path), s)) +
      q,
  );
  imports["fieldplot/" + path] =
    "data:text/javascript;base64," + Buffer.from(source).toString("base64");
}
const html = readFileSync("index.html", "utf8")
  .replace(
    '<link rel="stylesheet" href="style.css" />',
    () => "<style>" + readFileSync("style.css", "utf8") + "</style>",
  )
  .replace(
    '<script type="module" src="demo.js"></script>',
    () =>
      '<script type="importmap">' +
      JSON.stringify({ imports }) +
      '</script><script type="module">import "fieldplot/demo.js"</script>',
  );
const notice = readFileSync("LICENSE", "utf8").trimEnd();
writeFileSync("Fieldplot-UAT.html", html.replace("</html>", () => `<!--\n${notice}\n-->\n</html>`));
