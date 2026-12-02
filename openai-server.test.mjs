/*
Student Names: Diana Zhaksylyk, Aisha Baurzhankyzy
Student IDs: 240116004, 240116054
Course: PED 379 — Web Programming
Section: 03p
Assignment: Midterm 2 Project
*/
import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createAIServer } from '../ai-server/server.mjs';

const input = { prompt: 'Present simple and daily routines', type: 'assignments', level: 'A2', language: 'English' };
const secret = 'test-openai-private-key';
const completed = (text = 'Exercise 1. Describe your morning.') => ({
  status: 'completed',
  output: [{ type: 'message', role: 'assistant', content: [{ type: 'output_text', text }] }],
});
const reply = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

async function withServer(options, run) {
  const server = createAIServer({ provider: 'openai', ...options });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = (body = input) => fetch(`${base}/api/generate`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  try { await run({ base, post }); }
  finally { await new Promise(resolve => { server.close(resolve); server.closeAllConnections(); }); }
}

test('OpenAI uses Responses API with a server-only Bearer key and private storage disabled', async () => {
  let forwarded;
  await withServer({ apiKey: secret, fetchImpl: async (url, init) => {
    forwarded = { url, init };
    return reply(completed());
  } }, async ({ post }) => {
    const response = await post({ ...input, prompt: `  ${input.prompt}  ` });
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.deepEqual(body, { text: 'Exercise 1. Describe your morning.', model: 'gpt-5.4-mini', provider: 'openai' });
    assert.equal(forwarded.url, 'https://api.openai.com/v1/responses');
    assert.equal(forwarded.init.headers.Authorization, `Bearer ${secret}`);
    assert.equal(forwarded.init.headers['x-goog-api-key'], undefined);
    assert.equal(forwarded.url.includes(secret), false);
    const request = JSON.parse(forwarded.init.body);
    assert.equal(request.model, 'gpt-5.4-mini');
    assert.equal(request.store, false);
    assert.equal(request.max_output_tokens, 4096);
    assert.match(request.instructions, /English-language teaching assistant/);
    assert.match(request.input, /Class level: A2/);
    assert.match(request.input, /Teacher's topic or request:\nPresent simple and daily routines$/);
    assert.equal(JSON.stringify(request).includes(secret), false);
    assert.equal(JSON.stringify(body).includes(secret), false);
    assert.equal(response.headers.get('cache-control'), 'no-store');
  });
});

test('OpenAI health exposes the selected provider and model without its key', async () => {
  await withServer({}, async ({ base, post }) => {
    const health = await fetch(`${base}/health`).then(response => response.json());
    assert.deepEqual(health, { status: 'ok', configured: false, model: 'gpt-5.4-mini', provider: 'openai' });
    const response = await post();
    assert.equal(response.status, 503);
    const error = await response.json();
    assert.equal(error.error.code, 'AI_NOT_CONFIGURED');
    assert.match(error.error.message, /OPENAI_API_KEY/);
    assert.doesNotMatch(error.error.message, /GEMINI_API_KEY/);
  });
  await withServer({ apiKey: secret, model: 'classroom-test-model' }, async ({ base }) => {
    const text = await fetch(`${base}/health`).then(response => response.text());
    const health = JSON.parse(text);
    assert.equal(health.configured, true);
    assert.equal(health.model, 'classroom-test-model');
    assert.equal(text.includes(secret), false);
  });
});

test('OpenAI receives quiz and lesson-plan requirements, language, and custom model', async () => {
  const requests = [];
  await withServer({ apiKey: secret, model: 'classroom-test-model', fetchImpl: async (_url, init) => {
    requests.push(JSON.parse(init.body));
    return reply(completed());
  } }, async ({ post }) => {
    assert.equal((await post({ ...input, type: 'quiz', level: 'B1', language: 'Русский' })).status, 200);
    assert.equal((await post({ ...input, type: 'lesson-plan', level: 'B2' })).status, 200);
    assert.match(requests[0].input, /ten-question quiz/);
    assert.match(requests[0].input, /Output language: Русский/);
    assert.match(requests[1].input, /45-minute lesson plan/);
    assert.match(requests[1].input, /Class level: B2/);
    assert.ok(requests.every(request => request.model === 'classroom-test-model'));
  });
});

test('OpenAI form validation runs before any provider request', async () => {
  let requests = 0;
  await withServer({ apiKey: secret, fetchImpl: async () => { requests++; return reply(completed()); } }, async ({ post }) => {
    for (const bad of [null, [], {}, { ...input, prompt: 'short' }, { ...input, prompt: 'x'.repeat(2001) }, { ...input, type: 'unknown' }, { ...input, level: 'C9' }, { ...input, language: 'unknown' }]) {
      const response = await post(bad);
      assert.equal(response.status, 400);
      assert.equal((await response.json()).error.code, 'VALIDATION_ERROR');
    }
    assert.equal(requests, 0);
  });
});

test('OpenAI parses only final message output_text items and preserves empty responses', async () => {
  const outputs = [
    [{ status: 'completed', output: [{ type: 'reasoning', summary: [{ type: 'summary_text', text: 'not final' }] }, { type: 'message', content: [{ type: 'output_text', text: 'Task one.' }, { type: 'output_text', text: 'Task two.' }] }] }, 'Task one.\nTask two.'],
    [{ status: 'completed', output: [] }, ''],
    [{ status: 'completed', output: [{ type: 'message', content: [] }] }, ''],
  ];
  for (const [body, expected] of outputs) {
    await withServer({ apiKey: secret, fetchImpl: async () => reply(body) }, async ({ post }) => {
      const response = await post();
      assert.equal(response.status, 200);
      assert.equal((await response.json()).text, expected);
    });
  }
});

test('OpenAI refusal, incomplete, failed, and malformed outputs are recoverable errors', async () => {
  for (const [body, expectedStatus, expectedCode] of [
    [{ status: 'completed', output: [{ type: 'message', content: [{ type: 'refusal', refusal: `private provider text ${secret}` }] }] }, 422, 'CONTENT_BLOCKED'],
    [{ status: 'incomplete', incomplete_details: { reason: 'max_output_tokens' }, output: [{ type: 'message', content: [{ type: 'output_text', text: 'unfinished' }] }] }, 502, 'INCOMPLETE_RESPONSE'],
    [{ status: 'failed', error: { message: secret }, output: [] }, 502, 'OPENAI_REQUEST_FAILED'],
    [{ status: 'completed', output: 'wrong' }, 502, 'INVALID_RESPONSE'],
    [{ status: 'completed', output: [{ type: 'message', content: 'wrong' }] }, 502, 'INVALID_RESPONSE'],
  ]) {
    await withServer({ apiKey: secret, fetchImpl: async () => reply(body) }, async ({ post }) => {
      const response = await post();
      const text = await response.text();
      assert.equal(response.status, expectedStatus);
      assert.equal(JSON.parse(text).error.code, expectedCode);
      assert.equal(text.includes(secret), false);
      assert.equal(text.includes('unfinished'), false);
    });
  }
});

test('OpenAI errors distinguish invalid key, permissions, model, quota and rate limits', async () => {
  for (const [status, code, expectedStatus, expectedCode] of [
    [401, 'invalid_api_key', 502, 'API_AUTH_ERROR'],
    [403, 'permission_denied', 502, 'API_PERMISSION_DENIED'],
    [404, 'model_not_found', 502, 'MODEL_UNAVAILABLE'],
    [429, 'insufficient_quota', 429, 'QUOTA_EXHAUSTED'],
    [429, 'rate_limit_exceeded', 429, 'RATE_LIMITED'],
    [500, 'server_error', 502, 'OPENAI_UNAVAILABLE'],
  ]) {
    await withServer({ apiKey: secret, fetchImpl: async () => reply({ error: { code, type: code, message: `provider error ${secret}` } }, status) }, async ({ post }) => {
      const response = await post();
      const text = await response.text();
      assert.equal(response.status, expectedStatus);
      assert.equal(JSON.parse(text).error.code, expectedCode);
      assert.equal(text.includes(secret), false);
    });
  }
});

test('OpenAI connection failures, invalid JSON and timeouts do not leak provider errors', async () => {
  for (const [fetchImpl, expectedStatus, expectedCode] of [
    [async () => { throw new Error(`connection ${secret}`); }, 502, 'AI_CONNECTION_ERROR'],
    [async () => new Response(`invalid json ${secret}`), 502, 'INVALID_RESPONSE'],
    [async (_url, { signal }) => new Promise((_resolve, reject) => signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')), { once: true })), 504, 'AI_TIMEOUT'],
  ]) {
    await withServer({ apiKey: secret, fetchImpl, timeoutMs: 20 }, async ({ post }) => {
      const response = await post();
      const text = await response.text();
      assert.equal(response.status, expectedStatus);
      assert.equal(JSON.parse(text).error.code, expectedCode);
      assert.equal(text.includes(secret), false);
    });
  }
});

test('provider configuration rejects unsupported providers and model URLs before listening', () => {
  assert.throws(() => createAIServer({ provider: 'unknown', apiKey: secret }), /AI_PROVIDER|provider/i);
  assert.throws(() => createAIServer({ provider: 'openai', apiKey: secret, model: 'https://example.com/model' }), /MODEL|model/i);
});

test('client JSON cannot change the configured provider, model, key or endpoint', async () => {
  for (const provider of ['openai', 'gemini']) {
    let forwarded;
    await withServer({ provider, apiKey: secret, fetchImpl: async (url, init) => {
      forwarded = { url, init };
      return reply(provider === 'openai' ? completed() : { candidates: [] });
    } }, async ({ post }) => {
      const response = await post({ ...input, provider: provider === 'openai' ? 'gemini' : 'openai', model: 'client-selected-model', apiKey: 'client-supplied-key', baseURL: 'https://unrelated.example/api' });
      const body = await response.json();
      assert.equal(response.status, 200);
      assert.equal(body.provider, provider);
      assert.equal(body.model, provider === 'openai' ? 'gpt-5.4-mini' : 'gemini-flash-latest');
      assert.equal(new URL(forwarded.url).hostname, provider === 'openai' ? 'api.openai.com' : 'generativelanguage.googleapis.com');
      assert.equal(forwarded.init.headers.Authorization, provider === 'openai' ? `Bearer ${secret}` : undefined);
      assert.equal(forwarded.init.headers['x-goog-api-key'], provider === 'gemini' ? secret : undefined);
      assert.equal(forwarded.init.body.includes('client-supplied-key'), false);
      assert.equal(forwarded.init.body.includes('client-selected-model'), false);
      assert.equal(forwarded.init.body.includes('unrelated.example'), false);
    });
  }
});
