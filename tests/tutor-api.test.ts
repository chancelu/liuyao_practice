import { afterEach, describe, expect, it, vi } from 'vitest';
import handler, { __resetTutorGuardsForTest } from '../api/tutor';

const ORIGIN_HEADERS = {
  'Content-Type': 'application/json',
  Origin: 'https://www.yarrow.life',
  'Sec-Fetch-Site': 'same-origin',
};

const VALID_COOKIE = `sb-testref-auth-token=${encodeURIComponent(JSON.stringify({ access_token: 'valid-jwt-token-12345' }))}`;

describe('api/tutor (DeepSeek default + anti-abuse guards)', () => {
  const originalEnv = { ...process.env };
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    process.env = { ...originalEnv };
    globalThis.fetch = originalFetch;
    __resetTutorGuardsForTest();
    vi.restoreAllMocks();
  });

  function setupAuthEnv() {
    process.env.DEEPSEEK_API_KEY = 'ds-env-key';
    process.env.SUPABASE_URL = 'https://testref.supabase.co';
    process.env.SUPABASE_ANON_KEY = 'anon-key';
  }

  function mockAuthAndDeepSeek(userId = 'user-1') {
    const fn = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('/auth/v1/user')) {
        return new Response(JSON.stringify({ id: userId }), { status: 200 });
      }
      return new Response('data: {"choices":[{"delta":{"content":"好"}}]}\n\n', { status: 200 });
    });
    globalThis.fetch = fn as typeof fetch;
    return fn;
  }

  it('reports DEEPSEEK_API_KEY readiness, defaultModel, requiresLogin, and authenticated status on GET', async () => {
    delete process.env.DEEPSEEK_API_KEY;
    delete process.env.DEEPSEEK_MODEL;
    process.env.KIMI_API_KEY = 'legacy-kimi-key';

    const resUnset = await handler(new Request('https://www.yarrow.life/api/tutor', { method: 'GET' }));
    expect(resUnset.status).toBe(200);
    expect(await resUnset.json()).toEqual({
      serverKey: false,
      defaultModel: 'deepseek-flash',
      requiresLogin: false,
      authenticated: false,
    });

    setupAuthEnv();
    mockAuthAndDeepSeek();

    const resAnon = await handler(new Request('https://www.yarrow.life/api/tutor', { method: 'GET' }));
    expect(await resAnon.json()).toEqual({
      serverKey: true,
      defaultModel: 'deepseek-flash',
      requiresLogin: true,
      authenticated: false,
    });

    const resAuthed = await handler(
      new Request('https://www.yarrow.life/api/tutor', {
        method: 'GET',
        headers: { Cookie: VALID_COOKIE },
      }),
    );
    expect(await resAuthed.json()).toEqual({
      serverKey: true,
      defaultModel: 'deepseek-flash',
      requiresLogin: true,
      authenticated: true,
    });
  });

  it('blocks requests from missing or unauthorized origins with 403', async () => {
    setupAuthEnv();
    const mockFetch = mockAuthAndDeepSeek();

    const noOrigin = await handler(
      new Request('https://www.yarrow.life/api/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: VALID_COOKIE },
        body: JSON.stringify({ messages: [{ role: 'user', content: 'hi' }] }),
      }),
    );
    expect(noOrigin.status).toBe(403);

    const evilOrigin = await handler(
      new Request('https://www.yarrow.life/api/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example', Cookie: VALID_COOKIE },
        body: JSON.stringify({ messages: [{ role: 'user', content: 'hi' }] }),
      }),
    );
    expect(evilOrigin.status).toBe(403);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('requires Yarrow login cookie (or optional TUTOR_ACCESS_CODE) when using server key', async () => {
    setupAuthEnv();
    process.env.TUTOR_ACCESS_CODE = 'friend-secret-code';
    const mockFetch = mockAuthAndDeepSeek();

    const unauthed = await handler(
      new Request('https://www.yarrow.life/api/tutor', {
        method: 'POST',
        headers: ORIGIN_HEADERS,
        body: JSON.stringify({ messages: [{ role: 'user', content: 'hi' }] }),
      }),
    );
    expect(unauthed.status).toBe(401);

    const viaCode = await handler(
      new Request('https://www.yarrow.life/api/tutor', {
        method: 'POST',
        headers: { ...ORIGIN_HEADERS, 'x-tutor-code': 'friend-secret-code' },
        body: JSON.stringify({ messages: [{ role: 'user', content: 'hi' }] }),
      }),
    );
    expect(viaCode.status).toBe(200);
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it('forwards authenticated default requests to DeepSeek with max_tokens cap', async () => {
    setupAuthEnv();
    const mockFetch = mockAuthAndDeepSeek();

    const res = await handler(
      new Request('https://www.yarrow.life/api/tutor', {
        method: 'POST',
        headers: { ...ORIGIN_HEADERS, Cookie: VALID_COOKIE },
        body: JSON.stringify({ messages: [{ role: 'user', content: 'hi' }], max_tokens: 999999 }),
      }),
    );

    expect(res.status).toBe(200);
    const dsCall = mockFetch.mock.calls.find(([u]) => String(u).includes('api.deepseek.com'));
    expect(dsCall).toBeTruthy();
    const [url, init] = dsCall as unknown as [string, RequestInit];
    expect(url).toBe('https://api.deepseek.com/chat/completions');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer ds-env-key');
    expect(JSON.parse(String(init.body))).toEqual({
      model: 'deepseek-flash',
      messages: [{ role: 'user', content: 'hi' }],
      stream: true,
      max_tokens: 4096,
    });
  });

  it('enforces model allowlist, payload size limit, and per-minute rate limit', async () => {
    setupAuthEnv();
    mockAuthAndDeepSeek();

    const badModel = await handler(
      new Request('https://www.yarrow.life/api/tutor', {
        method: 'POST',
        headers: { ...ORIGIN_HEADERS, Cookie: VALID_COOKIE },
        body: JSON.stringify({ model: 'expensive-unknown-model', messages: [{ role: 'user', content: 'hi' }] }),
      }),
    );
    expect(badModel.status).toBe(400);

    const tooBigText = await handler(
      new Request('https://www.yarrow.life/api/tutor', {
        method: 'POST',
        headers: { ...ORIGIN_HEADERS, Cookie: VALID_COOKIE },
        body: JSON.stringify({ messages: [{ role: 'user', content: 'a'.repeat(70_000) }] }),
      }),
    );
    expect(tooBigText.status).toBe(413);

    __resetTutorGuardsForTest();
    let hit429 = false;
    for (let i = 0; i < 15; i += 1) {
      const r = await handler(
        new Request('https://www.yarrow.life/api/tutor', {
          method: 'POST',
          headers: { ...ORIGIN_HEADERS, Cookie: VALID_COOKIE, 'x-real-ip': '1.2.3.4' },
          body: JSON.stringify({ messages: [{ role: 'user', content: 'hi' }] }),
        }),
      );
      if (r.status === 429) {
        hit429 = true;
        expect(Number(r.headers.get('Retry-After'))).toBeGreaterThan(0);
        break;
      }
    }
    expect(hit429).toBe(true);
  });

  it('never leaks DEEPSEEK_API_KEY to custom endpoints and lets BYOK bypass site login gate', async () => {
    setupAuthEnv();
    const mockFetch = mockAuthAndDeepSeek();

    const blocked = await handler(
      new Request('https://www.yarrow.life/api/tutor', {
        method: 'POST',
        headers: ORIGIN_HEADERS,
        body: JSON.stringify({ endpoint: 'https://api.openai.com/v1/chat/completions', messages: [] }),
      }),
    );
    expect(blocked.status).toBe(401);
    expect(mockFetch).not.toHaveBeenCalled();

    const ok = await handler(
      new Request('https://www.yarrow.life/api/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-api-key': 'user-override-key' },
        body: JSON.stringify({ endpoint: 'https://api.deepseek.com/', model: 'deepseek-v4-pro', messages: [] }),
      }),
    );
    expect(ok.status).toBe(200);
    const [url, init] = mockFetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.deepseek.com/chat/completions');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer user-override-key');
    expect(JSON.parse(String(init.body)).model).toBe('deepseek-v4-pro');
  });

  it('never uses legacy KIMI_API_KEY for the default DeepSeek endpoint', async () => {
    delete process.env.DEEPSEEK_API_KEY;
    process.env.KIMI_API_KEY = 'legacy-kimi-key';
    const mockFetch = vi.fn();
    globalThis.fetch = mockFetch as typeof fetch;

    const res = await handler(
      new Request('https://www.yarrow.life/api/tutor', {
        method: 'POST',
        headers: ORIGIN_HEADERS,
        body: JSON.stringify({ messages: [{ role: 'user', content: 'hi' }] }),
      }),
    );
    expect(res.status).toBe(401);
    expect(mockFetch).not.toHaveBeenCalled();
  });
});
