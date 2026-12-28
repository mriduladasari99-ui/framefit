import { build } from "esbuild";
import { readFileSync as read, writeFileSync } from "node:fs";
const js = (
  await build({
    entryPoints: ["app.jsx"],
    bundle: true,
    write: false,
    minify: true,
    define: { "process.env.NODE_ENV": '"production"' },
  })
).outputFiles[0].text;
const font = read(
  "node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2",
).toString("base64");
const notices = [
  "react",
  "react-dom",
  "scheduler",
  "@fontsource-variable/manrope",
]
  .map(
    (name) => name + "\n" + read("node_modules/" + name + "/LICENSE", "utf8"),
  )
  .join("\n\n");
writeFileSync("THIRD_PARTY_NOTICES.txt", notices);
writeFileSync(
  "index.html",
  `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>FrameFit — Responsive image studio</title><meta name="description" content="Check how a photo and headline fit across responsive layouts."><style>@font-face{font-family:Manrope;src:url(data:font/woff2;base64,${font});font-weight:200 800}${read("style.css")}</style><div id="root"></div><script>window.photo="data:image/png;base64,${read("clay.png").toString("base64")}";</script><script>${js}</script><!--\n${notices}\n--></html>`,
);
