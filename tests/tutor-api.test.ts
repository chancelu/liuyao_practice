import { afterEach, describe, expect, it, vi } from 'vitest';
import handler from '../api/tutor';

describe('api/tutor (DeepSeek default)', () => {
  const originalEnv = { ...process.env };
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    process.env = { ...originalEnv };
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('reports DEEPSEEK_API_KEY readiness and defaultModel deepseek-flash on GET', async () => {
    delete process.env.DEEPSEEK_API_KEY;
    delete process.env.DEEPSEEK_MODEL;
    process.env.KIMI_API_KEY = 'legacy-kimi-key';

    const resUnset = await handler(new Request('https://www.yarrow.life/api/tutor', { method: 'GET' }));
    expect(resUnset.status).toBe(200);
    expect(await resUnset.json()).toEqual({ serverKey: false, defaultModel: 'deepseek-flash' });

    process.env.DEEPSEEK_API_KEY = 'ds-test-key';
    const resSet = await handler(new Request('https://www.yarrow.life/api/tutor', { method: 'GET' }));
    expect(await resSet.json()).toEqual({ serverKey: true, defaultModel: 'deepseek-flash' });
  });

  it('forwards default requests to DeepSeek chat completions with deepseek-flash and env key', async () => {
    process.env.DEEPSEEK_API_KEY = 'ds-env-key';
    const mockFetch = vi.fn(async () => new Response('data: {"choices":[{"delta":{"content":"好"}}]}\n\n', { status: 200 }));
    globalThis.fetch = mockFetch as typeof fetch;

    const res = await handler(
      new Request('https://www.yarrow.life/api/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: [{ role: 'user', content: 'hi' }] }),
      }),
    );

    expect(res.status).toBe(200);
    expect(mockFetch).toHaveBeenCalledTimes(1);
    const [url, init] = mockFetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.deepseek.com/chat/completions');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer ds-env-key');
    expect(JSON.parse(String(init.body))).toEqual({
      model: 'deepseek-flash',
      messages: [{ role: 'user', content: 'hi' }],
      stream: true,
    });
  });

  it('never leaks DEEPSEEK_API_KEY to custom endpoints and normalizes DeepSeek root URL', async () => {
    process.env.DEEPSEEK_API_KEY = 'ds-env-key';
    const mockFetch = vi.fn(async () => new Response('data: [DONE]\n\n', { status: 200 }));
    globalThis.fetch = mockFetch as typeof fetch;

    const blocked = await handler(
      new Request('https://www.yarrow.life/api/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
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
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: [{ role: 'user', content: 'hi' }] }),
      }),
    );
    expect(res.status).toBe(401);
    expect(mockFetch).not.toHaveBeenCalled();
  });
});
