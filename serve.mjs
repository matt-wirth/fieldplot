import http from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, sep, extname } from "node:path";
const root = process.cwd(),
  port = Number(process.env.PORT || 8080);
http
  .createServer(async (req, res) => {
    try {
      const path = resolve(
        root,
        "." +
          new URL(req.url, "http://localhost").pathname.replace(
            /\/$/,
            "/index.html",
          ),
      );
      if (!path.startsWith(root + sep)) throw Error();
      const data = await readFile(path);
      res.setHeader(
        "Content-Type",
        {
          ".html": "text/html",
          ".js": "text/javascript",
          ".css": "text/css",
          ".json": "application/json",
        }[extname(path)] || "application/octet-stream",
      );
      res.end(data);
    } catch {
      res.writeHead(404).end();
    }
  })
  .listen(port, "0.0.0.0", () =>
    console.log("Fieldplot at http://localhost:" + port),
  );
