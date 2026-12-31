import { stripTypeScriptTypes } from "node:module";
import { readdir, readFile, mkdir, writeFile } from "node:fs/promises";
await mkdir("dist", { recursive: true });
for (const file of await readdir("src")) {
  const source = await readFile("src/" + file, "utf8");
  await writeFile(
    "dist/" + file.replace(/\.ts$/, ".js"),
    stripTypeScriptTypes(source, { mode: "transform" }),
  );
}
