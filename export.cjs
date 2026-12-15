const fs = require("fs"),
  opt = {
    entryPoints: ["preview.tsx"],
    bundle: true,
    write: false,
    jsx: "automatic",
    minify: true,
    define: { "process.env.NODE_ENV": '"production"' },
  };
const js = require("esbuild").buildSync(opt).outputFiles[0].text;
const dir = ".next/static/css/";
const uri = (file, type) =>
  "data:" + type + ";base64," + fs.readFileSync(file, "base64");
let css = fs
  .readdirSync(dir)
  .map((f) => fs.readFileSync(dir + f, "utf8"))
  .join("")
  .replace(
    /url\(["']?[^)]*?\/([^/()]+?\.woff2)["']?\)/g,
    (_, file) => "url(" + uri(".next/static/media/" + file, "font/woff2") + ")",
  );
const photos = Object.fromEntries(
  fs
    .readdirSync("public")
    .filter((f) => f.endsWith("webp"))
    .map((f) => ["/" + f, uri("public/" + f, "image/webp")]),
);
for (const name of ["nova.svg"])
  photos["/brand/" + name] = uri("public/brand/" + name, "image/svg+xml");
fs.writeFileSync(
  "../NovaMobil-Acasa.html",
  '<!doctype html><html lang="ro"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>' +
    css +
    '</style><div id="root"></div><script>window.photos=' +
    JSON.stringify(photos) +
    ";" +
    js.replaceAll("</script", "<\\/script") +
    "</script></html>",
);
