// Vercel Edge Function：/api/tutor —— 通用 OpenAI 兼容助教代理（生产环境）
// 默认端点为 DeepSeek V4.1 Flash（deepseek-flash，支持 1M 上下文与视觉）；前端可在 body 里传 endpoint 切换到任意 OpenAI 兼容服务。
// 安全规则（站长默认 DEEPSEEK_API_KEY 三层止损防刷）：
// 1. 来源校验：Sec-Fetch-Site 非 cross-site，且 Origin/Referer 命中白名单域名（拒绝无浏览器直刷）；
// 2. 登录门槛：校验 Yarrow 主站同域 Supabase JWT Cookie（sb-<ref>-auth-token → /auth/v1/user），或可选 x-tutor-code 口令；
// 3. 基础限流与成本封顶：同 IP/用户双维滑动窗口（12/min · 60/h · 180/d）、载荷上限、max_tokens=4096、默认模型白名单。
// 用户自带 x-api-key 时仅走基础 URL 校验，不消耗站长额度、不转发站长环境变量 Key。
export const config = { runtime: 'edge' };

const DEFAULT_ENDPOINT = 'https://api.deepseek.com/chat/completions';
const DEFAULT_MODEL = 'deepseek-flash';
const ALLOWED_DEFAULT_MODELS = new Set(['deepseek-flash', 'deepseek-v4-pro']);
const DEFAULT_ALLOWED_ORIGINS = [
  'https://www.yarrow.life',
  'https://yarrow.life',
  'https://liuyao-practice.vercel.app',
];

const MAX_TEXT_BODY_BYTES = 64 * 1024;
const MAX_VISION_BODY_BYTES = 4 * 1024 * 1024;
const MAX_MESSAGES = 30;
const MAX_TEXT_CHARS = 16_000;
const MAX_IMAGES = 2;
const MAX_TOKENS_CAP = 4096;

const RATE_LIMIT_MIN = 12;
const RATE_LIMIT_HOUR = 60;
const RATE_LIMIT_DAY = 180;
const AUTH_CACHE_TTL_MS = 60_000;
const AUTH_CACHE_MAX = 500;
const RATE_MAP_MAX = 2000;

interface RateEntry {
  hits: number[];
}

const rateBuckets = new Map<string, RateEntry>();
const authCache = new Map<string, { userId: string; expiresAt: number }>();

/** 仅供单测重置内存状态使用 */
export function __resetTutorGuardsForTest(): void {
  rateBuckets.clear();
  authCache.clear();
}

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

function getAllowedOrigins(): Set<string> {
  const allowed = new Set(DEFAULT_ALLOWED_ORIGINS);
  if (process.env.VERCEL_URL) {
    allowed.add(`https://${process.env.VERCEL_URL.replace(/^https?:\/\//, '')}`);
  }
  const extra = process.env.TUTOR_ALLOWED_ORIGINS ?? '';
  for (const item of extra.split(',')) {
    const trimmed = item.trim().replace(/\/+$/, '');
    if (trimmed) allowed.add(trimmed);
  }
  return allowed;
}

function extractRequestOrigin(req: Request): string | null {
  const originHeader = req.headers.get('origin');
  if (originHeader && originHeader !== 'null') {
    try {
      return new URL(originHeader).origin;
    } catch {
      return null;
    }
  }
  const referer = req.headers.get('referer');
  if (referer) {
    try {
      return new URL(referer).origin;
    } catch {
      return null;
    }
  }
  return null;
}

function isAllowedSource(req: Request): boolean {
  const secFetchSite = req.headers.get('sec-fetch-site');
  if (secFetchSite && secFetchSite === 'cross-site') return false;
  const origin = extractRequestOrigin(req);
  if (!origin) return false;
  return getAllowedOrigins().has(origin);
}

function extractClientIp(req: Request): string {
  const vff = req.headers.get('x-vercel-forwarded-for');
  if (vff) return vff.split(',')[0].trim() || 'unknown';
  const xff = req.headers.get('x-forwarded-for');
  if (xff) return xff.split(',')[0].trim() || 'unknown';
  return req.headers.get('x-real-ip')?.trim() || 'unknown';
}

function constantTimeEquals(a: string, b: string): boolean {
  const encoder = new TextEncoder();
  const ab = encoder.encode(a);
  const bb = encoder.encode(b);
  if (ab.length !== bb.length || ab.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < ab.length; i += 1) {
    diff |= ab[i] ^ bb[i];
  }
  return diff === 0;
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function extractSupabaseAccessToken(cookieHeader: string): string | null {
  const tokenMatch = cookieHeader.match(/sb-[^-]+-auth-token=([^;]+)/);
  if (!tokenMatch) return null;
  try {
    const raw = decodeURIComponent(tokenMatch[1]);
    const parsed = JSON.parse(raw) as unknown;
    const token = Array.isArray(parsed)
      ? parsed[0]
      : (parsed && typeof parsed === 'object' ? (parsed as { access_token?: unknown }).access_token : null);
    return typeof token === 'string' && token.length > 10 ? token : null;
  } catch {
    return null;
  }
}

async function verifySiteAuth(req: Request): Promise<{ ok: true; principal: string } | { ok: false; reason: 'config' | 'login' }> {
  const accessCode = process.env.TUTOR_ACCESS_CODE?.trim() || '';
  const providedCode = req.headers.get('x-tutor-code')?.trim() || '';
  if (accessCode && providedCode && constantTimeEquals(providedCode, accessCode)) {
    return { ok: true, principal: 'code:friend' };
  }

  const supabaseUrl = process.env.SUPABASE_URL?.trim().replace(/\/+$/, '') || '';
  const supabaseAnonKey = process.env.SUPABASE_ANON_KEY?.trim() || '';
  if (!supabaseUrl || !supabaseAnonKey) {
    return { ok: false, reason: 'config' };
  }

  const accessToken = extractSupabaseAccessToken(req.headers.get('cookie') ?? '');
  if (!accessToken) {
    return { ok: false, reason: 'login' };
  }

  const cacheKey = await sha256Hex(accessToken);
  const now = Date.now();
  const cached = authCache.get(cacheKey);
  if (cached && cached.expiresAt > now) {
    return { ok: true, principal: `user:${cached.userId}` };
  }

  try {
    const res = await fetch(`${supabaseUrl}/auth/v1/user`, {
      method: 'GET',
      headers: {
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${accessToken}`,
      },
    });
    if (!res.ok) return { ok: false, reason: 'login' };
    const data = (await res.json()) as { id?: unknown };
    if (typeof data.id !== 'string' || !data.id) return { ok: false, reason: 'login' };

    if (authCache.size >= AUTH_CACHE_MAX) {
      for (const [k, v] of authCache) {
        if (v.expiresAt <= now) authCache.delete(k);
      }
      if (authCache.size >= AUTH_CACHE_MAX) authCache.clear();
    }
    authCache.set(cacheKey, { userId: data.id, expiresAt: now + AUTH_CACHE_TTL_MS });
    return { ok: true, principal: `user:${data.id}` };
  } catch {
    return { ok: false, reason: 'login' };
  }
}

function checkRateLimit(key: string, maxCount: number, windowMs: number, now: number): { ok: true } | { ok: false; retryAfterSec: number } {
  if (rateBuckets.size > RATE_MAP_MAX) {
    for (const [k, entry] of rateBuckets) {
      const fresh = entry.hits.filter((ts) => now - ts < 86_400_000);
      if (fresh.length === 0) rateBuckets.delete(k);
      else entry.hits = fresh;
    }
  }
  const existing = rateBuckets.get(key) ?? { hits: [] };
  const active = existing.hits.filter((ts) => now - ts < 86_400_000);
  const inWindow = active.filter((ts) => now - ts < windowMs);
  if (inWindow.length >= maxCount) {
    const oldest = inWindow[0];
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    existing.hits = active;
    rateBuckets.set(key, existing);
    return { ok: false, retryAfterSec };
  }
  active.push(now);
  existing.hits = active;
  rateBuckets.set(key, existing);
  return { ok: true };
}

function enforceServerRateLimits(ip: string, principal: string): { ok: true } | { ok: false; retryAfterSec: number } {
  const now = Date.now();
  const checks: Array<[string, number, number]> = [
    [`ip:m:${ip}`, RATE_LIMIT_MIN, 60_000],
    [`ip:h:${ip}`, RATE_LIMIT_HOUR, 3_600_000],
    [`p:m:${principal}`, RATE_LIMIT_MIN, 60_000],
    [`p:h:${principal}`, RATE_LIMIT_HOUR, 3_600_000],
    [`p:d:${principal}`, RATE_LIMIT_DAY, 86_400_000],
  ];
  for (const [key, limit, windowMs] of checks) {
    const r = checkRateLimit(key, limit, windowMs, now);
    if (!r.ok) return r;
  }
  return { ok: true };
}

function inspectMessages(messages: unknown): { ok: true; hasImage: boolean } | { ok: false; status: number; message: string } {
  if (!Array.isArray(messages) || messages.length === 0) {
    return { ok: false, status: 400, message: 'Bad Request: messages 必须为非空数组' };
  }
  if (messages.length > MAX_MESSAGES) {
    return { ok: false, status: 413, message: `对话轮数超过上限（最多 ${MAX_MESSAGES} 条），请刷新或新开对话` };
  }
  let imageCount = 0;
  for (const msg of messages) {
    if (!msg || typeof msg !== 'object') {
      return { ok: false, status: 400, message: 'Bad Request: message 格式无效' };
    }
    const content = (msg as { content?: unknown }).content;
    if (typeof content === 'string') {
      if (content.length > MAX_TEXT_CHARS) {
        return { ok: false, status: 413, message: '单条消息长度超出限制' };
      }
    } else if (Array.isArray(content)) {
      for (const part of content) {
        if (!part || typeof part !== 'object') continue;
        const p = part as { type?: unknown; text?: unknown };
        if (p.type === 'text' && typeof p.text === 'string' && p.text.length > MAX_TEXT_CHARS) {
          return { ok: false, status: 413, message: '单条文本内容超出限制' };
        }
        if (p.type === 'image_url') {
          imageCount += 1;
          if (imageCount > MAX_IMAGES) {
            return { ok: false, status: 413, message: `单次最多上传 ${MAX_IMAGES} 张截图` };
          }
        }
      }
    }
  }
  return { ok: true, hasImage: imageCount > 0 };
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

  // GET：探测服务端是否已配置 DEEPSEEK_API_KEY 以及当前请求是否已登录（不返回任何用户隐私）
  if (req.method === 'GET') {
    const authConfigured = !!(
      (process.env.SUPABASE_URL?.trim() && process.env.SUPABASE_ANON_KEY?.trim())
      || process.env.TUTOR_ACCESS_CODE?.trim()
    );
    const requiresLogin = !!envKey;
    let authenticated = false;
    if (envKey && authConfigured) {
      const check = await verifySiteAuth(req);
      authenticated = check.ok;
    }
    return new Response(
      JSON.stringify({ serverKey: !!envKey, defaultModel, requiresLogin, authenticated }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
      },
    );
  }
  if (req.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  // 先读取原始文本并做字节硬上限保护（防止超大 body 打爆内存）
  const declaredLen = Number(req.headers.get('content-length') ?? '0');
  if (declaredLen > MAX_VISION_BODY_BYTES) {
    return new Response('请求体超出上限（最大 4 MB）', { status: 413 });
  }
  const rawBody = await req.text();
  const bodyBytes = new TextEncoder().encode(rawBody).length;
  if (bodyBytes > MAX_VISION_BODY_BYTES) {
    return new Response('请求体超出上限（最大 4 MB）', { status: 413 });
  }

  let body: { model?: string; messages?: unknown; endpoint?: string; max_tokens?: unknown };
  try {
    body = JSON.parse(rawBody);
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
  const usingServerKey = !headerKey && isDefaultEndpoint;
  const apiKey = headerKey || (isDefaultEndpoint ? envKey : '');
  if (!apiKey) {
    return new Response(
      isDefaultEndpoint
        ? '未提供 API Key：请在右上角「设置」中配置助教模型，或由管理员配置环境变量 DEEPSEEK_API_KEY'
        : '自定义端点必须在「设置」中填入你自己的 API Key（站点环境变量 Key 不会转发给第三方端点）',
      { status: 401 },
    );
  }

  const upstreamModel = typeof body.model === 'string' && body.model.trim() ? body.model.trim() : defaultModel;
  let maxTokens: number | undefined;

  if (usingServerKey) {
    // 1) 严格来源校验
    if (!isAllowedSource(req)) {
      return new Response('请求来源未获授权（仅允许从 yarrow.life 官方页面调用站点默认助教）', { status: 403 });
    }

    // 2) 登录门槛（校验主站 Supabase JWT 或可选 TUTOR_ACCESS_CODE）
    const auth = await verifySiteAuth(req);
    if (!auth.ok) {
      return new Response(
        auth.reason === 'config'
          ? '站点默认助教尚未完成登录鉴权配置（SUPABASE_URL / SUPABASE_ANON_KEY），请先在右上角「设置」自填 API Key'
          : '请先登录 Yarrow 主站账号后再使用站点默认助教（前往 https://www.yarrow.life/login?next=/pro），或在右上角「设置」自填 API Key',
        { status: 401 },
      );
    }

    // 3) 消息/载荷校验 + 模型白名单 + max_tokens 封顶
    const msgCheck = inspectMessages(body.messages);
    if (!msgCheck.ok) {
      return new Response(msgCheck.message, { status: msgCheck.status });
    }
    if (!msgCheck.hasImage && bodyBytes > MAX_TEXT_BODY_BYTES) {
      return new Response('纯文本请求体超过上限（64 KB），请新开对话后再试', { status: 413 });
    }
    if (upstreamModel !== defaultModel && !ALLOWED_DEFAULT_MODELS.has(upstreamModel)) {
      return new Response(`站点默认 Key 仅允许调用指定模型（当前不支持 ${upstreamModel}）`, { status: 400 });
    }
    const requestedMax = typeof body.max_tokens === 'number' && Number.isFinite(body.max_tokens)
      ? Math.floor(body.max_tokens)
      : MAX_TOKENS_CAP;
    maxTokens = Math.max(1, Math.min(MAX_TOKENS_CAP, requestedMax));

    // 4) IP + 用户双维基础限流
    const rl = enforceServerRateLimits(extractClientIp(req), auth.principal);
    if (!rl.ok) {
      return new Response(`请求过于频繁，请 ${rl.retryAfterSec} 秒后再试（防刷保护）`, {
        status: 429,
        headers: { 'Retry-After': String(rl.retryAfterSec) },
      });
    }
  }

  const upstreamPayload: Record<string, unknown> = {
    model: upstreamModel,
    messages: body.messages,
    stream: true,
  };
  if (maxTokens !== undefined) upstreamPayload.max_tokens = maxTokens;

  const upstream = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(upstreamPayload),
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
