import { readFileSync as read, writeFileSync as write } from "node:fs";
let html = read("offline/index.html", "utf8");
const icon =
  "data:image/svg+xml;base64," + read("public/mark.svg").toString("base64");
let js = "";
html = html
  .replace(/<script [^>]*src="([^"]+)"><\/script>/, (_, file) => {
    js = read("offline/" + file, "utf8")
      .replaceAll("./mark.svg", icon)
      .replaceAll("</script", "<\\/script");
    return "";
  })
  .replace(
    /<link rel="stylesheet"[^>]*href="([^"]+)">/,
    (_, file) => "<style>" + read("offline/" + file, "utf8") + "</style>",
  )
  .replaceAll("./mark.svg", icon);
write(
  "offline/Matchlock.html",
  html.replace(
    "</body>",
    () => '<script type="module">' + js + "</script></body>",
  ),
);
