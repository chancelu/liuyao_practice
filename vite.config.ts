import path from "path"
import react from "@vitejs/plugin-react"
import { defineConfig, loadEnv } from "vite"
import { inspectAttr } from 'kimi-plugin-inspect-react'
import { Readable } from "node:stream"
import type { Plugin } from "vite"
import { proLandings } from "./scripts/landings/plugin"

const DEFAULT_ENDPOINT = "https://api.deepseek.com/chat/completions"
const DEFAULT_MODEL = "deepseek-flash"

function normalizeEndpoint(raw?: string): string {
  const value = (raw ?? "").trim()
  if (!value) return DEFAULT_ENDPOINT
  const u = new URL(value)
  if (u.protocol !== "https:") throw new Error("not https")
  if (u.pathname === "/" || u.pathname === "") {
    u.pathname = u.hostname === "api.deepseek.com" ? "/chat/completions" : "/v1/chat/completions"
  }
  return u.toString()
}

// AI 助教代理（本地开发，与 api/tutor.ts 生产版逻辑保持一致）：
// key 优先取请求头 x-api-key（界面填入，仅存其浏览器），其次取环境变量 DEEPSEEK_API_KEY；
// 环境变量 Key 只发给默认 DeepSeek 端点，自定义端点必须用户自带 Key。服务器不保存、不落盘，仅转发
function tutorProxy(envKey: string, envEndpoint?: string, envModel?: string): Plugin {
  let defaultEndpoint = DEFAULT_ENDPOINT
  try {
    defaultEndpoint = normalizeEndpoint(envEndpoint)
  } catch {
    defaultEndpoint = DEFAULT_ENDPOINT
  }
  const defaultModel = envModel?.trim() || DEFAULT_MODEL

  return {
    name: "deepseek-tutor-proxy",
    configureServer(server) {
      server.middlewares.use("/api/tutor", (req, res) => {
        // GET：探测服务端是否已配置 DEEPSEEK_API_KEY（本地开发不强制登录门槛）
        if (req.method === "GET") {
          res.statusCode = 200
          res.setHeader("Content-Type", "application/json; charset=utf-8")
          res.setHeader("Cache-Control", "no-store")
          res.end(JSON.stringify({ serverKey: !!envKey, defaultModel, requiresLogin: false, authenticated: !!envKey }))
          return
        }
        if (req.method !== "POST") {
          res.statusCode = 405
          res.end("Method Not Allowed")
          return
        }
        const chunks: Buffer[] = []
        req.on("data", (c) => chunks.push(c))
        req.on("end", async () => {
          try {
            const body = JSON.parse(Buffer.concat(chunks).toString("utf-8"))
            // 端点校验：必须是 https 的合法 URL，缺省走 DeepSeek；只填域名时自动补聊天路径
            let endpoint = defaultEndpoint
            if (typeof body.endpoint === "string" && body.endpoint.trim()) {
              try {
                endpoint = normalizeEndpoint(body.endpoint)
              } catch {
                res.statusCode = 400
                res.end("Bad Request: endpoint 必须是合法的 https URL")
                return
              }
            }
            const headerRaw = req.headers["x-api-key"] ?? req.headers["x-deepseek-key"] ?? req.headers["x-kimi-key"]
            const headerKey = (Array.isArray(headerRaw) ? headerRaw[0] : headerRaw) || ""
            const isDefaultEndpoint = endpoint === defaultEndpoint
            const apiKey = headerKey || (isDefaultEndpoint ? envKey : "")
            if (!apiKey) {
              res.statusCode = 401
              res.end(isDefaultEndpoint
                ? "未提供 API Key：请在右上角「设置」中配置助教模型，或配置环境变量 DEEPSEEK_API_KEY"
                : "自定义端点必须在「设置」中填入你自己的 API Key（站点环境变量 Key 不会转发给第三方端点）")
              return
            }
            const upstream = await fetch(endpoint, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${apiKey}`,
              },
              body: JSON.stringify({
                model: body.model ?? defaultModel,
                messages: body.messages,
                stream: true,
              }),
            })
            if (!upstream.ok || !upstream.body) {
              res.statusCode = upstream.status
              res.setHeader("Content-Type", "application/json; charset=utf-8")
              res.end(JSON.stringify({ error: `上游 API ${upstream.status}: ${await upstream.text()}` }))
              return
            }
            res.statusCode = 200
            res.setHeader("Content-Type", "text/event-stream; charset=utf-8")
            res.setHeader("Cache-Control", "no-cache")
            res.setHeader("Connection", "keep-alive")
            const nodeStream = Readable.fromWeb(upstream.body as unknown as import("stream/web").ReadableStream)
            nodeStream.on("data", (c) => res.write(c))
            nodeStream.on("end", () => res.end())
            nodeStream.on("error", (e) => { res.statusCode = 502; res.end(String(e)) })
          } catch (e) {
            res.statusCode = 500
            res.end(String(e))
          }
        })
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, __dirname, "")
  return {
    // 绝对路径基座：站点同时挂在 yarrow.life/pro 下（服务端反代），
    // 用 '/pro/' 后 HTML 引用 /pro/assets/* 绝对路径，两个域下都能命中；
    // 本域的 /pro/* 由 vercel.json rewrite 回 /:path* 兜底
    base: '/pro/',
    plugins: [inspectAttr(), react(), tutorProxy(env.DEEPSEEK_API_KEY ?? "", env.DEEPSEEK_ENDPOINT, env.DEEPSEEK_MODEL), proLandings()],
    // 兼容较老浏览器（Vite 7 默认仅支持 baseline-widely-available，旧内核会整页蓝屏）
    build: {
      target: ['es2018', 'chrome87', 'edge88', 'firefox78', 'safari14'],
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return;
            if (/[\\/]node_modules[\\/](react|react-dom|scheduler|react-router)[\\/]/.test(id)) return 'vendor-react';
            if (/[\\/]node_modules[\\/]lunar-javascript[\\/]/.test(id)) return 'vendor-lunar';
            if (/[\\/]node_modules[\\/](lucide-react|@radix-ui)[\\/]/.test(id)) return 'vendor-ui';
          },
        },
      },
    },
    server: {
      port: 3000,
    },
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
  }
});
