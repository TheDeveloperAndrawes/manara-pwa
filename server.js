const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 5500;
const BASE_DIR = __dirname;

const CANDIDATE_ROOTS = [
  BASE_DIR,
  path.join(BASE_DIR, "public"),
  path.join(BASE_DIR, "frontend"),
  path.join(BASE_DIR, "dist"),
  path.join(BASE_DIR, "build"),
  path.join(BASE_DIR, "src"),
];

const LOGIN_CANDIDATES = [
  "login.html",
  "log-in.html",
  "signin.html",
  "sign-in.html",
  "auth.html",
];

const FALLBACK_ENTRIES = ["index.html", "home.html", "main.html"];

function findLoginFile(dir) {
  if (!fs.existsSync(dir)) return null;

  for (const name of LOGIN_CANDIDATES) {
    const candidate = path.join(dir, name);
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return candidate;
    }
  }

  const files = fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith(".html"))
    .map((entry) => entry.name);

  const fuzzyLogin = files.find((name) => /log.?in|sign.?in|auth/i.test(name));
  if (fuzzyLogin) return path.join(dir, fuzzyLogin);

  for (const name of FALLBACK_ENTRIES) {
    if (files.includes(name)) return path.join(dir, name);
  }

  return files.length ? path.join(dir, files.sort()[0]) : null;
}

function resolveRootAndEntry() {
  for (const dir of CANDIDATE_ROOTS) {
    const entry = findLoginFile(dir);
    if (entry) {
      return { root: dir, entryFile: entry };
    }
  }
  return { root: BASE_DIR, entryFile: path.join(BASE_DIR, "login.html") };
}

const { root: ROOT, entryFile: ENTRY_FILE } = resolveRootAndEntry();

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".mp3": "audio/mpeg",
  ".ogg": "audio/ogg",
  ".wav": "audio/wav",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
};

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(JSON.stringify(payload));
}

function buildFallbackManifest() {
  const audioDir = path.join(ROOT, "audio");
  const manifest = { prime: null, hours: {} };
  if (!fs.existsSync(audioDir)) return manifest;

  const primeFull = path.join(audioDir, "prime", "prime-full.mp3");
  if (fs.existsSync(primeFull)) {
    manifest.prime = "/audio/prime/prime-full.mp3";
  }

  for (const entry of fs.readdirSync(audioDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const hourDir = path.join(audioDir, entry.name);
    const files = fs
      .readdirSync(hourDir)
      .filter((f) => /\.(mp3|ogg|wav)$/i.test(f))
      .map((f) => `/audio/${entry.name}/${f}`);
    if (files.length) manifest.hours[entry.name] = files;
  }

  return manifest;
}

function streamFile(req, res, filePath) {
  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not Found");
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || "application/octet-stream";
    const range = req.headers.range;

    if (range && [".mp3", ".ogg", ".wav"].includes(ext)) {
      const match = /bytes=(\d*)-(\d*)/.exec(range);
      const start = match && match[1] ? parseInt(match[1], 10) : 0;
      const end = match && match[2] ? parseInt(match[2], 10) : stats.size - 1;

      if (Number.isNaN(start) || start >= stats.size || end >= stats.size || start > end) {
        res.writeHead(416, { "Content-Range": `bytes */${stats.size}` });
        res.end();
        return;
      }

      res.writeHead(206, {
        "Content-Range": `bytes ${start}-${end}/${stats.size}`,
        "Accept-Ranges": "bytes",
        "Content-Length": end - start + 1,
        "Content-Type": contentType,
      });
      fs.createReadStream(filePath, { start, end }).pipe(res);
      return;
    }

    res.writeHead(200, {
      "Content-Length": stats.size,
      "Content-Type": contentType,
      "Accept-Ranges": "bytes",
    });
    fs.createReadStream(filePath).pipe(res);
  });
}

const server = http.createServer((req, res) => {
  const reqUrl = new URL(req.url, `http://localhost:${PORT}`);
  let pathname = decodeURIComponent(reqUrl.pathname);

  // Fallback لمسارات الـ API القديمة بعد حذف backend
  if (pathname === "/api/sermons") {
    return sendJson(res, 200, { sermons: [], source: "local-fallback" });
  }
  if (pathname === "/api/favorites") {
    if (req.method === "GET") return sendJson(res, 200, { favorites: [] });
    res.writeHead(204);
    return res.end();
  }

  // الإقلاع المباشر على صفحة تسجيل الدخول عند فتح الجذر
  if (pathname === "/" || pathname === "/login" || pathname === "/login.html") {
    if (fs.existsSync(ENTRY_FILE)) {
      streamFile(req, res, ENTRY_FILE);
      return;
    }
  }

  const relativeClean = pathname.replace(/^\/+/, "");
  const fullPath = path.normalize(path.join(ROOT, relativeClean));

  if (!fullPath.startsWith(ROOT)) {
    res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    return res.end("Forbidden");
  }

  if (pathname === "/audio-manifest.json" && !fs.existsSync(fullPath)) {
    return sendJson(res, 200, buildFallbackManifest());
  }

  fs.stat(fullPath, (err, stats) => {
    if (!err && stats.isFile()) {
      streamFile(req, res, fullPath);
      return;
    }

    const ext = path.extname(pathname).toLowerCase();
    const isAssetRequest = Boolean(ext);

    if (!isAssetRequest && fs.existsSync(ENTRY_FILE)) {
      streamFile(req, res, ENTRY_FILE);
      return;
    }

    console.warn(`[404] ${req.method} ${pathname} -> ${fullPath}`);
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end(`Not Found: ${pathname}`);
  });
});

server.listen(PORT, () => {
  console.log(`Manara Elkenisa running at http://localhost:${PORT}`);
  console.log(`Serving root: ${ROOT}`);
  console.log(`Login / Entry file: ${ENTRY_FILE}`);
  console.log(`Prime audio exists: ${fs.existsSync(path.join(ROOT, "audio", "prime", "prime-full.mp3"))}`);
});