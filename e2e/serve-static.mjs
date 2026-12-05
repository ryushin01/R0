// 아주 작은 정적 파일 서버(Flutter 웹 빌드용). 폴더가 없으면 /health만 답한다.
import { createReadStream, existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";

const [, , rawDir = ".", port = "4175", headersFile] = process.argv;
const dir = path.resolve(rawDir);
// Cloudflare Pages _headers의 `/*` 규칙을 그대로 붙여 보안 헤더(CSP 등)를 운영과 같게 검사한다.
const extraHeaders = headersFile
  ? Object.fromEntries(
      (
        readFileSync(headersFile, "utf8")
          .split(/\n(?=\S)/)
          .find((block) => block.startsWith("/*\n")) ?? ""
      )
        .split("\n")
        .slice(1)
        .map((line) => line.trim())
        .filter((line) => line && !line.startsWith("!"))
        .map((line) => [
          line.slice(0, line.indexOf(":")).trim(),
          line.slice(line.indexOf(":") + 1).trim(),
        ]),
    )
  : {};
const types = {
  ".webmanifest": "application/manifest+json",
  ".ico": "image/x-icon",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".data": "application/octet-stream",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".json": "application/json",
  ".wasm": "application/wasm",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".otf": "font/otf",
  ".ttf": "font/ttf",
  ".css": "text/css",
};

createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  if (url.pathname === "/health") {
    res.writeHead(200, { "content-type": "text/plain" }).end(existsSync(dir) ? "ok" : "missing");
    return;
  }
  let file = path.join(dir, decodeURIComponent(url.pathname).replace(/^\/R0\//, "/"));
  if (url.pathname === "/R0") file = path.join(dir, "index.html");
  if (!file.startsWith(path.resolve(dir))) file = path.join(dir, "index.html");
  if (!existsSync(file) || statSync(file).isDirectory()) file = path.join(dir, "index.html");
  if (!existsSync(file)) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, {
    ...extraHeaders,
    "content-type": types[path.extname(file)] ?? "application/octet-stream",
  });
  createReadStream(file).pipe(res);
}).listen(Number(port), "127.0.0.1");
