const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "../dist");
const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".png": "image/png",
  ".ttf": "font/ttf",
  ".css": "text/css",
  ".mp4": "video/mp4",
};
http
  .createServer((req, res) => {
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("Cache-Control", "no-store");
    let pathname;
    try {
      pathname = decodeURIComponent(
        new URL(req.url, "http://localhost").pathname,
      );
    } catch {
      res.writeHead(400).end();
      return;
    }
    const file = path.resolve(root, "." + pathname);
    if (file !== root && !file.startsWith(root + path.sep)) {
      res.writeHead(403).end();
      return;
    }
    const target =
      fs.existsSync(file) && fs.statSync(file).isFile()
        ? file
        : path.join(root, "index.html");
    res.setHeader(
      "Content-Type",
      mime[path.extname(target)] || "application/octet-stream",
    );
    if (path.extname(target) === ".mp4") {
      const size = fs.statSync(target).size;
      res.setHeader("Accept-Ranges", "bytes");
      // Metro exports content-hashed assets; HTML and other preview files stay fresh.
      if (/\.[a-f0-9]{32,64}\.mp4$/.test(target))
        res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      if (req.headers.range) {
        const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
        const start =
          range && range[1]
            ? Number(range[1])
            : range && range[2]
              ? Math.max(0, size - Number(range[2]))
              : NaN;
        const end =
          range && range[1] && range[2]
            ? Math.min(size - 1, Number(range[2]))
            : size - 1;
        if (
          !Number.isSafeInteger(start) ||
          !Number.isSafeInteger(end) ||
          start < 0 ||
          start > end ||
          start >= size
        ) {
          res.writeHead(416, { "Content-Range": `bytes */${size}` }).end();
          return;
        }
        res.writeHead(206, {
          "Content-Range": `bytes ${start}-${end}/${size}`,
          "Content-Length": end - start + 1,
        });
        if (req.method === "HEAD") res.end();
        else fs.createReadStream(target, { start, end }).pipe(res);
        return;
      }
      res.setHeader("Content-Length", size);
    }
    if (req.method === "HEAD") {
      res.end();
      return;
    }
    fs.createReadStream(target)
      .on("error", () => res.writeHead(404).end())
      .pipe(res);
  })
  .listen(8081, "127.0.0.1", () =>
    process.stdout.write("Matchmaking preview: http://127.0.0.1:8081\n"),
  );
