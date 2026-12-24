// Vercel Edge Function：/api/tutor —— 通用 OpenAI 兼容助教代理（生产环境）
// 默认端点为 DeepSeek V4.1 Flash（deepseek-flash，支持 1M 上下文与视觉）；前端可在 body 里传 endpoint 切换到任意 OpenAI 兼容服务。
// 安全规则：环境变量 DEEPSEEK_API_KEY 只用于默认 DeepSeek 端点；自定义端点必须用户自带 Key（请求头 x-api-key）。
export const config = { runtime: 'edge' };

const DEFAULT_ENDPOINT = 'https://api.deepseek.com/chat/completions';
const DEFAULT_MODEL = 'deepseek-flash';

function normalizeEndpoint(raw?: string): string {
  const value = (raw ?? '').trim();
  if (!value) return DEFAULT_ENDPOINT;
  const u = new URL(value);
  if (u.protocol !== 'https:') throw new Error('not https');
  if (u.pathname === '/' || u.pathname === '') {
    u.pathname = u.hostname === 'api.deepseek.com' ? '/chat/completions' : '/v1/chat/completions';
  }
  return u.toString();
}

export default async function handler(req: Request): Promise<Response> {
  let defaultEndpoint = DEFAULT_ENDPOINT;
  try {
    defaultEndpoint = normalizeEndpoint(process.env.DEEPSEEK_ENDPOINT);
  } catch {
    defaultEndpoint = DEFAULT_ENDPOINT;
  }
  const defaultModel = process.env.DEEPSEEK_MODEL?.trim() || DEFAULT_MODEL;
  const envKey = process.env.DEEPSEEK_API_KEY?.trim() || '';

  // GET：探测服务端是否已配置 DEEPSEEK_API_KEY（前端据此显示「站点默认模型已就绪」）
  if (req.method === 'GET') {
    return new Response(JSON.stringify({ serverKey: !!envKey, defaultModel }), {
      status: 200,
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  }
  if (req.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  let body: { model?: string; messages?: unknown; endpoint?: string };
  try {
    body = await req.json();
  } catch {
    return new Response('Bad Request: invalid JSON', { status: 400 });
  }

  // 端点校验：必须是 https 的合法 URL，缺省走 DeepSeek；只填域名时自动补聊天路径
  let endpoint = defaultEndpoint;
  if (typeof body.endpoint === 'string' && body.endpoint.trim()) {
    try {
      endpoint = normalizeEndpoint(body.endpoint);
    } catch {
      return new Response('Bad Request: endpoint 必须是合法的 https URL', { status: 400 });
    }
  }

  // Key：请求头（用户在设置中填入，仅存其浏览器）优先；环境变量仅限默认端点兜底
  const headerKey = req.headers.get('x-api-key') || req.headers.get('x-deepseek-key') || req.headers.get('x-kimi-key') || '';
  const isDefaultEndpoint = endpoint === defaultEndpoint;
  const apiKey = headerKey || (isDefaultEndpoint ? envKey : '');
  if (!apiKey) {
    return new Response(
      isDefaultEndpoint
        ? '未提供 API Key：请在右上角「设置」中配置助教模型，或由管理员配置环境变量 DEEPSEEK_API_KEY'
        : '自定义端点必须在「设置」中填入你自己的 API Key（站点环境变量 Key 不会转发给第三方端点）',
      { status: 401 },
    );
  }

  const upstream = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: body.model ?? defaultModel,
      messages: body.messages,
      stream: true,
    }),
  });
  if (!upstream.ok || !upstream.body) {
    return new Response(JSON.stringify({ error: `上游 API ${upstream.status}: ${await upstream.text()}` }), {
      status: upstream.status,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  }
  return new Response(upstream.body, {
    status: 200,
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache',
    },
  });
}
