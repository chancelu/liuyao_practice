#!/usr/bin/env node
// 本地验收服务器：按线上路由形态提供构建产物，方便用 curl 逐项核对（不联网、不依赖 Vercel CLI）。
//
// - /pro/<path> 与 /<path> 等价：主站把 /pro 与 /pro/:path* 反代到本应用的根路径
// - /api/almanac、/api/qimen 走 api/*.ts 的 Edge 处理函数（经 Vite 加载 TS）
// - 静态文件支持目录索引：/qimen 与 /qimen/ 都返回 dist/qimen/index.html
// - 未知路径返回 404（与本项目 vercel.json 一致：没有 SPA 兜底）；加 --spa 则回退到应用外壳
//
// 用法：node scripts/serve-check.mjs [--port 4179] [--spa]
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const args = process.argv.slice(2);
const portFlag = args.indexOf('--port');
const port = portFlag >= 0 ? Number(args[portFlag + 1]) : 4179;
const spa = args.includes('--spa');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.wasm': 'application/wasm',
  '.txt': 'text/plain; charset=utf-8',
};

if (!fs.existsSync(path.join(dist, 'index.html'))) {
  console.error('dist/index.html 不存在，请先运行 npm run build');
  process.exit(1);
}

const vite = await createViteServer({
  root,
  logLevel: 'error',
  appType: 'custom',
  server: { middlewareMode: true, hmr: false, watch: null },
});

const handlers = {};
for (const name of ['almanac', 'qimen']) {
  const mod = await vite.ssrLoadModule(`/api/${name}.ts`);
  handlers[`/api/${name}`] = mod.default;
}

/** 与主站反代一致的路径归一：去掉 /pro 前缀 */
export function stripPro(pathname) {
  if (pathname === '/pro') return '/';
  return pathname.startsWith('/pro/') ? pathname.slice(4) : pathname;
}

/** 目录索引：/qimen → dist/qimen/index.html；未知路径返回 null（或 --spa 时回退到外壳） */
export function resolveFile(pathname) {
  let rel = decodeURIComponent(pathname);
  if (rel.endsWith('/')) rel += 'index.html';
  let file = path.join(dist, rel);
  if (!file.startsWith(dist)) return null;
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (fs.existsSync(file) && fs.statSync(file).isFile()) return file;
  return spa ? path.join(dist, 'index.html') : null;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
  const pathname = stripPro(url.pathname);
  const handler = handlers[pathname];
  try {
    if (handler) {
      const headers = new Headers();
      for (const [key, value] of Object.entries(req.headers)) {
        if (Array.isArray(value)) for (const v of value) headers.append(key, v);
        else if (value !== undefined) headers.set(key, value);
      }
      const response = handler(new Request(url, { method: req.method, headers }));
      const body = Buffer.from(await response.arrayBuffer());
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(req.method === 'HEAD' ? undefined : body);
      return;
    }
    const file = resolveFile(pathname);
    if (!file) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] ?? 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  } catch (error) {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(String(error));
  }
});

server.listen(port, '127.0.0.1', () => {
  console.log(`serve-check: http://127.0.0.1:${port}/pro/  (API: /pro/api/almanac, /pro/api/qimen; spa=${spa})`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close();
    vite.close().finally(() => process.exit(0));
  });
}
