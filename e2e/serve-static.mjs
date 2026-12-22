// 아주 작은 정적 파일 서버(Flutter 웹 빌드용). 폴더가 없으면 /health만 답한다.
import { createReadStream, existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";

const [, , rawDir = ".", port = "4175", headersFile, mount = ""] = process.argv;
const dir = path.resolve(rawDir);
// Cloudflare Pages _headers의 규칙을 파일 순서대로 붙여 보안 헤더(CSP 등)를 운영과 같게 검사한다.
// mount: 이 폴더가 운영에서 놓이는 경로(예: Storybook은 검색 웹의 /storybook). 규칙은 그 경로를 붙여 맞춘다.
const rules = headersFile
  ? readFileSync(headersFile, "utf8")
      .split(/\n(?=\/)/)
      .map((block) =>
        block.split("\n").filter((line) => line.trim() && !line.trim().startsWith("#")),
      )
      .filter((lines) => lines[0]?.startsWith("/"))
      .map(([pattern = "", ...lines]) => ({
        // `*`는 아무 글자나(Pages의 splat). 나머지 글자는 그대로 맞춘다.
        match: new RegExp(
          `^${pattern
            .trim()
            .replace(/[.+?^${}()|[\]\\]/g, "\\$&")
            .replace(/\*/g, ".*")}$`,
        ),
        lines: lines.map((line) => line.trim()),
      }))
  : [];

/** 요청 경로에 맞는 규칙을 차례로 적용한다. `! 이름`은 앞 규칙이 붙인 헤더를 뗀다(Pages와 같음). */
function headersFor(pathname) {
  const headers = new Map();
  for (const rule of rules) {
    if (!rule.match.test(mount + pathname)) continue;
    for (const line of rule.lines) {
      if (line.startsWith("! ")) {
        headers.delete(line.slice(2).trim().toLowerCase());
        continue;
      }
      const name = line.slice(0, line.indexOf(":")).trim().toLowerCase();
      const value = line.slice(line.indexOf(":") + 1).trim();
      // 같은 헤더가 여러 규칙에 있으면 Pages처럼 쉼표로 잇는다.
      headers.set(name, headers.has(name) ? `${headers.get(name)}, ${value}` : value);
    }
  }
  return Object.fromEntries(headers);
}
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
    "content-type": types[path.extname(file)] ?? "application/octet-stream",
    ...headersFor(url.pathname),
  });
  createReadStream(file).pipe(res);
}).listen(Number(port), "127.0.0.1");
