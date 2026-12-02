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

const validInput = { prompt: 'Past simple and weekend activities', type: 'assignments', level: 'B1', language: 'English' };
const reply = data => new Response(JSON.stringify(data), { headers: { 'Content-Type': 'application/json' } });

async function withServer(options, run) {
  const server = createAIServer(options);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = (body = validInput, init = {}) => fetch(`${base}/api/generate`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), ...init });
  try { await run({ base, post }); }
  finally { await new Promise(resolve => server.close(resolve)); }
}

test('forwards validated choices to Gemini and keeps the API key in a header', async () => {
  let forwarded;
  await withServer({ apiKey: 'test-private-key', fetchImpl: async (url, init) => {
    forwarded = { url, init };
    return reply({ candidates: [{ content: { parts: [{ thought: true, text: 'internal reasoning' }, { text: 'Exercise 1: Complete the sentences.' }] }, finishReason: 'STOP' }] });
  } }, async ({ post }) => {
    const response = await post({ ...validInput, prompt: '  Past simple and weekend activities  ' });
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.text, 'Exercise 1: Complete the sentences.');
    assert.equal(body.model, 'gemini-flash-latest');
    assert.equal(forwarded.init.headers['x-goog-api-key'], 'test-private-key');
    assert.equal(forwarded.url.includes('test-private-key'), false);
    assert.equal(JSON.stringify(body).includes('test-private-key'), false);
    const request = JSON.parse(forwarded.init.body);
    assert.match(request.contents[0].parts[0].text, /Class level: B1/);
    assert.match(request.contents[0].parts[0].text, /Teacher's topic or request:\nPast simple and weekend activities$/);
    assert.ok(request.systemInstruction.parts[0].text);
    assert.equal(response.headers.get('cache-control'), 'no-store');
  });
});

test('quiz and lesson-plan choices are passed to the prompt with Russian output', async () => {
  const prompts = [];
  await withServer({ apiKey: 'test-key', fetchImpl: async (_url, init) => {
    prompts.push(JSON.parse(init.body).contents[0].parts[0].text);
    return reply({ candidates: [] });
  } }, async ({ post }) => {
    assert.equal((await post({ ...validInput, type: 'quiz', level: 'A2', language: 'Русский' })).status, 200);
    assert.equal((await post({ ...validInput, type: 'lesson-plan', level: 'B2', language: 'Русский' })).status, 200);
    assert.match(prompts[0], /ten-question quiz/);
    assert.match(prompts[0], /Output language: Русский/);
    assert.match(prompts[1], /45-minute lesson plan/);
  });
});

test('rejects invalid form input before any Gemini request', async () => {
  let calls = 0;
  await withServer({ apiKey: 'test-key', fetchImpl: async () => { calls++; return reply({}); } }, async ({ post }) => {
    for (const input of [null, [], {}, { ...validInput, prompt: '   ' }, { ...validInput, prompt: 'short' }, { ...validInput, prompt: 'x'.repeat(2001) }, { ...validInput, type: 'anything' }, { ...validInput, level: 'C9' }, { ...validInput, language: 'unknown' }]) {
      const response = await post(input);
      assert.equal(response.status, 400);
      assert.equal((await response.json()).error.code, 'VALIDATION_ERROR');
    }
    assert.equal(calls, 0);
  });
});

test('handles malformed JSON, wrong content type, methods, paths, and large bodies', async () => {
  await withServer({ apiKey: 'test-key' }, async ({ base, post }) => {
    const malformed = await post(validInput, { body: '{' });
    assert.equal(malformed.status, 400);
    assert.equal((await malformed.json()).error.code, 'INVALID_JSON');
    assert.equal((await post(validInput, { headers: { 'Content-Type': 'text/plain' } })).status, 415);
    assert.equal((await fetch(`${base}/api/generate`)).status, 405);
    assert.equal((await fetch(`${base}/no-such-file`)).status, 404);
    assert.equal((await fetch(`${base}/.env`)).status, 404);
    const oversized = await post({ ...validInput, prompt: 'x'.repeat(20_000) });
    assert.equal(oversized.status, 413);
    assert.equal((await oversized.json()).error.code, 'BODY_TOO_LARGE');
  });
});

test('missing API key returns a setup error and health does not expose secrets', async () => {
  await withServer({}, async ({ base, post }) => {
    const health = await fetch(`${base}/health`).then(response => response.json());
    assert.deepEqual(health, { status: 'ok', configured: false, model: 'gemini-flash-latest', provider: 'gemini' });
    const response = await post();
    assert.equal(response.status, 503);
    assert.equal((await response.json()).error.code, 'AI_NOT_CONFIGURED');
  });
  await withServer({ apiKey: 'test-private-key' }, async ({ base }) => {
    const health = await fetch(`${base}/health`).then(response => response.text());
    assert.equal(JSON.parse(health).configured, true);
    assert.equal(health.includes('test-private-key'), false);
  });
});

test('returns empty output for an empty candidate list or absent text parts', async () => {
  for (const body of [{ candidates: [] }, { candidates: [{ content: { parts: [] }, finishReason: 'STOP' }] }, { candidates: [{ content: { parts: [{ thought: true, text: 'not final output' }] } }] }]) {
    await withServer({ apiKey: 'test-key', fetchImpl: async () => reply(body) }, async ({ post }) => {
      const response = await post();
      assert.equal(response.status, 200);
      assert.equal((await response.json()).text, '');
    });
  }
});

test('maps provider errors without returning provider text or the secret', async () => {
  for (const [status, upstreamBody, expectedStatus, expectedCode] of [
    [400, { error: { message: 'test-private-key', details: [{ reason: 'API_KEY_INVALID' }] } }, 502, 'API_AUTH_ERROR'],
    [403, { error: { message: 'test-private-key' } }, 502, 'API_PERMISSION_DENIED'],
    [403, { error: { message: 'test-private-key', details: [{ reason: 'API_KEY_INVALID' }] } }, 502, 'API_AUTH_ERROR'],
    [400, { error: { message: 'test-private-key', details: [{ reason: 'API_KEY_SERVICE_BLOCKED' }] } }, 502, 'API_PERMISSION_DENIED'],
    [429, { error: { message: 'test-private-key' } }, 429, 'RATE_LIMITED'],
    [404, { error: { message: 'test-private-key' } }, 502, 'MODEL_UNAVAILABLE'],
    [500, { error: { message: 'test-private-key' } }, 502, 'GEMINI_UNAVAILABLE'],
  ]) {
    await withServer({ apiKey: 'test-private-key', fetchImpl: async () => new Response(JSON.stringify(upstreamBody), { status }) }, async ({ post }) => {
      const response = await post();
      const text = await response.text();
      assert.equal(response.status, expectedStatus);
      assert.equal(JSON.parse(text).error.code, expectedCode);
      assert.equal(text.includes('test-private-key'), false);
    });
  }
});

test('blocked and incomplete drafts are errors rather than success', async () => {
  for (const [body, expectedStatus, expectedCode] of [
    [{ promptFeedback: { blockReason: 'SAFETY' } }, 422, 'CONTENT_BLOCKED'],
    [{ candidates: [{ finishReason: 'SAFETY' }] }, 422, 'CONTENT_BLOCKED'],
    [{ candidates: [{ finishReason: 'MAX_TOKENS', content: { parts: [{ text: 'unfinished' }] } }] }, 502, 'INCOMPLETE_RESPONSE'],
    [{ candidates: 'wrong type' }, 502, 'INVALID_RESPONSE'],
  ]) {
    await withServer({ apiKey: 'test-key', fetchImpl: async () => reply(body) }, async ({ post }) => {
      const response = await post();
      assert.equal(response.status, expectedStatus);
      assert.equal((await response.json()).error.code, expectedCode);
    });
  }
});

test('network failure, malformed upstream JSON, and timeout produce recoverable errors', async () => {
  for (const [fetchImpl, expectedStatus, expectedCode] of [
    [async () => { throw new Error('network test-private-key'); }, 502, 'AI_CONNECTION_ERROR'],
    [async () => new Response('<html>not JSON</html>'), 502, 'INVALID_RESPONSE'],
    [async (_url, { signal }) => new Promise((_resolve, reject) => signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')), { once: true })), 504, 'AI_TIMEOUT'],
  ]) {
    await withServer({ apiKey: 'test-private-key', fetchImpl, timeoutMs: 20 }, async ({ post }) => {
      const response = await post();
      const text = await response.text();
      assert.equal(response.status, expectedStatus);
      assert.equal(JSON.parse(text).error.code, expectedCode);
      assert.equal(text.includes('test-private-key'), false);
    });
  }
});
