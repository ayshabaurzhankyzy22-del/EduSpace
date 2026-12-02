/*
Student Names: Diana Zhaksylyk, Aisha Baurzhankyzy
Student IDs: 240116004, 240116054
Course: PED 379 — Web Programming
Section: 03p
Assignment: Midterm 2 Project
*/
// Provider credentials stay in this process. The browser calls the site's proxy.
import { createServer } from 'node:http';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const PROVIDERS = {
  gemini: { name: 'Gemini', defaultModel: 'gemini-flash-latest', keyVariable: 'GEMINI_API_KEY', modelVariable: 'GEMINI_MODEL' },
  openai: { name: 'OpenAI', defaultModel: 'gpt-5.4-mini', keyVariable: 'OPENAI_API_KEY', modelVariable: 'OPENAI_MODEL' },
};
const MAX_BODY_BYTES = 16 * 1024;
const TYPES = new Set(['assignments', 'quiz', 'lesson-plan']);
const LEVELS = new Set(['A2', 'B1', 'B2']);
const LANGUAGES = new Set(['English', 'Русский']);

class RequestError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function sendJSON(response, status, data) {
  if (response.destroyed || response.writableEnded) return;
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  response.end(JSON.stringify(data));
}

function readJSON(request) {
  return new Promise((resolveBody, rejectBody) => {
    let size = 0;
    let chunks = [];
    let rejected = false;
    const fail = error => {
      if (rejected) return;
      rejected = true;
      chunks = [];
      rejectBody(error);
    };
    request.on('data', chunk => {
      if (rejected) return; // Continue draining without retaining oversized data.
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        fail(new RequestError(413, 'BODY_TOO_LARGE', 'The request is too large. Shorten your topic and try again.'));
        return;
      }
      chunks.push(chunk);
    });
    request.on('end', () => {
      if (rejected) return;
      try { resolveBody(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
      catch { fail(new RequestError(400, 'INVALID_JSON', 'Send a valid JSON request.')); }
    });
    request.on('error', () => fail(new RequestError(400, 'REQUEST_INTERRUPTED', 'The request was interrupted. Please try again.')));
    request.on('aborted', () => fail(new RequestError(400, 'REQUEST_INTERRUPTED', 'The request was interrupted. Please try again.')));
  });
}

function validateInput(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new RequestError(400, 'VALIDATION_ERROR', 'Enter a topic, content type, class level, and output language.');
  }
  const prompt = typeof input.prompt === 'string' ? input.prompt.trim() : '';
  if (prompt.length < 10 || prompt.length > 2000) {
    throw new RequestError(400, 'VALIDATION_ERROR', 'Write a topic or request between 10 and 2,000 characters.');
  }
  if (!TYPES.has(input.type) || !LEVELS.has(input.level) || !LANGUAGES.has(input.language)) {
    throw new RequestError(400, 'VALIDATION_ERROR', 'Choose a valid content type, class level, and output language.');
  }
  return { prompt, type: input.type, level: input.level, language: input.language };
}

const TEACHING_INSTRUCTIONS = 'You are an experienced English-language teaching assistant. Create original, age-appropriate classroom materials. Follow the chosen CEFR level and output language. Keep the result concise but complete and suitable for a teacher to review. Do not invent personal information about students. Use readable plain text with headings, numbered tasks, and line breaks; do not use HTML or code fences. Separate student-facing tasks from teacher-only answers.';

function teachingPrompt(input) {
  const formats = {
    assignments: 'Create five varied, ready-to-use exercises. Give clear student instructions and put a teacher answer key in a separate final section.',
    quiz: 'Create a ten-question quiz with clear student instructions, a mixture of question formats, and a separate teacher answer key with brief explanations.',
    'lesson-plan': 'Create a complete 45-minute lesson plan with learning objectives, materials, timed stages, teacher and student actions, differentiation, an exit ticket, and homework. Timings must add up to 45 minutes.',
  };
  return `Class level: ${input.level}\nOutput language: ${input.language}\n${formats[input.type]}\n\nTeacher's topic or request:\n${input.prompt}`;
}

function geminiBody(input) {
  return {
    systemInstruction: {
      parts: [{ text: TEACHING_INSTRUCTIONS }],
    },
    contents: [{ role: 'user', parts: [{ text: teachingPrompt(input) }] }],
    generationConfig: { temperature: 0.7, maxOutputTokens: 8192 },
  };
}

function openAIBody(input, model) {
  return {
    model,
    instructions: TEACHING_INSTRUCTIONS,
    input: teachingPrompt(input),
    max_output_tokens: 4096,
    store: false,
  };
}

function upstreamError(status, body, provider) {
  if (provider === 'openai') {
    if (status === 401) return new RequestError(502, 'API_AUTH_ERROR', 'OpenAI could not authenticate. Check OPENAI_API_KEY on the AI server.');
    if (status === 403) return new RequestError(502, 'API_PERMISSION_DENIED', 'OpenAI denied access to this project or model (403). Ask the project owner to check API permissions and model access.');
    if (status === 404) return new RequestError(502, 'MODEL_UNAVAILABLE', 'The configured OpenAI model is unavailable. Check OPENAI_MODEL and model access on the AI server.');
    if (status === 429) {
      if (body?.error?.code === 'insufficient_quota' || body?.error?.type === 'insufficient_quota') return new RequestError(429, 'QUOTA_EXHAUSTED', 'The OpenAI project has no available API quota. Ask the project owner to check the project quota before trying again.');
      return new RequestError(429, 'RATE_LIMITED', 'OpenAI is receiving too many requests. Wait before trying again.');
    }
    if (status >= 500) return new RequestError(502, 'OPENAI_UNAVAILABLE', 'OpenAI is temporarily unavailable. Please try again later.');
    return new RequestError(502, 'OPENAI_REQUEST_FAILED', 'OpenAI rejected the request. Check the AI server model and API configuration.');
  }
  const reasons = Array.isArray(body?.error?.details) ? body.error.details.map(detail => detail?.reason) : [];
  if (status === 401 || reasons.some(reason => ['API_KEY_INVALID', 'API_KEY_EXPIRED'].includes(reason))) {
    return new RequestError(502, 'API_AUTH_ERROR', 'Gemini could not authenticate. Check GEMINI_API_KEY and API access on the AI server.');
  }
  if (status === 403 || reasons.some(reason => ['API_KEY_SERVICE_BLOCKED', 'API_KEY_HTTP_REFERRER_BLOCKED', 'API_KEY_IP_ADDRESS_BLOCKED'].includes(reason))) {
    return new RequestError(502, 'API_PERMISSION_DENIED', 'Google denied access to this project or model (403). Ask the project owner to check Gemini API permissions and key restrictions.');
  }
  if (status === 429) return new RequestError(429, 'RATE_LIMITED', 'Gemini is receiving too many requests or your quota is exhausted. Wait and check your API quota before trying again.');
  if (status === 404) return new RequestError(502, 'MODEL_UNAVAILABLE', 'The configured Gemini model is unavailable. Check GEMINI_MODEL on the AI server.');
  if (status >= 500) return new RequestError(502, 'GEMINI_UNAVAILABLE', 'Gemini is temporarily unavailable. Please try again later.');
  return new RequestError(502, 'GEMINI_REQUEST_FAILED', 'Gemini rejected the request. Check the AI server model and API configuration.');
}

function extractText(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new RequestError(502, 'INVALID_RESPONSE', 'Gemini returned an unexpected response. Please try again.');
  }
  const candidate = Array.isArray(body.candidates) ? body.candidates[0] : undefined;
  const blockedReasons = new Set(['SAFETY', 'RECITATION', 'BLOCKLIST', 'PROHIBITED_CONTENT', 'SPII', 'IMAGE_SAFETY', 'IMAGE_PROHIBITED_CONTENT', 'ESCALATION']);
  if ((body.promptFeedback?.blockReason && body.promptFeedback.blockReason !== 'BLOCK_REASON_UNSPECIFIED') || blockedReasons.has(candidate?.finishReason)) {
    throw new RequestError(422, 'CONTENT_BLOCKED', 'Gemini could not generate this request. Rephrase it as an educational classroom task and try again.');
  }
  if (candidate?.finishReason === 'MAX_TOKENS' || candidate?.finishReason === 'CONTINUATION') {
    throw new RequestError(502, 'INCOMPLETE_RESPONSE', 'The draft exceeded the response limit. Ask for a shorter task and try again.');
  }
  if (candidate?.finishReason && !['STOP', 'FINISH_REASON_UNSPECIFIED'].includes(candidate.finishReason)) {
    throw new RequestError(502, 'GENERATION_STOPPED', 'Gemini could not complete this draft. Adjust your request and try again.');
  }
  if (body.candidates !== undefined && !Array.isArray(body.candidates)) {
    throw new RequestError(502, 'INVALID_RESPONSE', 'Gemini returned an unexpected response. Please try again.');
  }
  // Empty candidate/parts is deliberately returned as empty, for a visible UI state.
  const parts = candidate?.content?.parts;
  if (parts !== undefined && !Array.isArray(parts)) {
    throw new RequestError(502, 'INVALID_RESPONSE', 'Gemini returned an unexpected response. Please try again.');
  }
  return (parts || []).filter(part => part && part.thought !== true && typeof part.text === 'string').map(part => part.text).join('\n').trim();
}

function extractOpenAIText(body) {
  const invalid = () => new RequestError(502, 'INVALID_RESPONSE', 'OpenAI returned an unexpected response. Please try again.');
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw invalid();
  if (body.error || body.status === 'failed') throw new RequestError(502, 'OPENAI_REQUEST_FAILED', 'OpenAI could not complete this draft. Adjust your request and try again.');
  if (body.status === 'incomplete') {
    if (body.incomplete_details?.reason === 'content_filter') throw new RequestError(422, 'CONTENT_BLOCKED', 'OpenAI could not generate this request. Rephrase it as an educational classroom task and try again.');
    throw new RequestError(502, 'INCOMPLETE_RESPONSE', 'The draft was not completed. Ask for a shorter task and try again.');
  }
  if (['queued', 'in_progress', 'cancelled'].includes(body.status)) throw new RequestError(502, 'GENERATION_STOPPED', 'OpenAI did not complete this draft. Please try again.');
  if (body.status !== 'completed' || !Array.isArray(body.output)) throw invalid();
  const texts = [];
  for (const item of body.output) {
    if (!item || typeof item !== 'object') throw invalid();
    // Reasoning items are never displayed. Raw REST output can contain many item types.
    if (item.type !== 'message') continue;
    if (!Array.isArray(item.content)) throw invalid();
    if (item.status && item.status !== 'completed') throw new RequestError(502, 'INCOMPLETE_RESPONSE', 'The draft was not completed. Ask for a shorter task and try again.');
    for (const part of item.content) {
      if (!part || typeof part !== 'object') throw invalid();
      if (part.type === 'refusal') throw new RequestError(422, 'CONTENT_BLOCKED', 'OpenAI could not generate this request. Rephrase it as an educational classroom task and try again.');
      if (part.type === 'output_text') {
        if (typeof part.text !== 'string') throw invalid();
        texts.push(part.text);
      }
    }
  }
  return texts.join('\n').trim();
}

export function createAIServer({ provider = 'gemini', apiKey = '', model = PROVIDERS[provider]?.defaultModel, fetchImpl = globalThis.fetch, timeoutMs = 45_000 } = {}) {
  if (!['gemini', 'openai'].includes(provider)) throw new Error('AI_PROVIDER must be gemini or openai.');
  const config = PROVIDERS[provider];
  const key = typeof apiKey === 'string' ? apiKey.trim() : '';
  if (typeof model !== 'string' || !/^[a-zA-Z0-9._-]+$/.test(model)) throw new Error(`${config.modelVariable} must contain a model name without a URL or path.`);
  if (typeof fetchImpl !== 'function') throw new Error('This server requires a Node.js version with built-in fetch.');

  const server = createServer(async (request, response) => {
    try {
      const path = new URL(request.url, 'http://localhost').pathname;
      if (path === '/health' && request.method === 'GET') {
        sendJSON(response, 200, { status: 'ok', configured: Boolean(key), model, provider });
        return;
      }
      if (path !== '/api/generate') {
        sendJSON(response, 404, { error: { code: 'NOT_FOUND', message: 'Endpoint not found.' } });
        return;
      }
      if (request.method !== 'POST') {
        response.setHeader('Allow', 'POST');
        throw new RequestError(405, 'METHOD_NOT_ALLOWED', 'Use POST to generate teaching materials.');
      }
      if (request.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') {
        request.resume();
        throw new RequestError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Send the request as application/json.');
      }
      if (Number(request.headers['content-length']) > MAX_BODY_BYTES) {
        request.resume();
        throw new RequestError(413, 'BODY_TOO_LARGE', 'The request is too large. Shorten your topic and try again.');
      }
      const input = validateInput(await readJSON(request));
      if (!key) throw new RequestError(503, 'AI_NOT_CONFIGURED', `Add ${config.keyVariable} to ai-server/.env, then restart the AI server.`);

      const controller = new AbortController();
      let timedOut = false;
      const timeout = setTimeout(() => { timedOut = true; controller.abort(); }, timeoutMs);
      const cancel = () => { if (!response.writableEnded) controller.abort(); };
      response.once('close', cancel);
      try {
        const url = provider === 'openai' ? 'https://api.openai.com/v1/responses' : `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
        const headers = provider === 'openai' ? { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` } : { 'Content-Type': 'application/json', 'x-goog-api-key': key };
        const upstream = await fetchImpl(url, {
          method: 'POST',
          headers,
          body: JSON.stringify(provider === 'openai' ? openAIBody(input, model) : geminiBody(input)),
          signal: controller.signal,
        });
        let body;
        try { body = await upstream.json(); }
        catch {
          if (controller.signal.aborted) throw new Error('Request aborted');
          if (!upstream.ok) throw upstreamError(upstream.status, null, provider);
          throw new RequestError(502, 'INVALID_RESPONSE', `${config.name} returned an unexpected response. Please try again.`);
        }
        if (!upstream.ok) throw upstreamError(upstream.status, body, provider);
        sendJSON(response, 200, { text: provider === 'openai' ? extractOpenAIText(body) : extractText(body), model, provider });
      } catch (error) {
        if (timedOut) throw new RequestError(504, 'AI_TIMEOUT', `${config.name} took too long to respond. Please try a shorter request.`);
        if (error instanceof RequestError) throw error;
        throw new RequestError(502, 'AI_CONNECTION_ERROR', `The AI server could not reach ${config.name}. Check the server connection and try again.`);
      } finally {
        clearTimeout(timeout);
        response.removeListener('close', cancel);
      }
    } catch (error) {
      const safeError = error instanceof RequestError ? error : new RequestError(500, 'SERVER_ERROR', 'The AI server could not process the request. Please try again.');
      // Never return or log raw provider errors: they can contain configuration.
      sendJSON(response, safeError.status, { error: { code: safeError.code, message: safeError.message } });
    }
  });
  server.requestTimeout = 60_000;
  server.headersTimeout = 10_000;
  return server;
}

// Importing this module in tests does not read .env or start a process.
const invokedDirectly = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invokedDirectly) {
  try {
    try { process.loadEnvFile(resolve(dirname(fileURLToPath(import.meta.url)), '.env')); }
    catch (error) { if (error.code !== 'ENOENT') throw new Error('Could not read ai-server/.env. Check the file format and permissions.'); }
    const port = Number(process.env.AI_PORT || 3001);
    if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('AI_PORT must be a port number from 1 to 65535.');
    const provider = (process.env.AI_PROVIDER || 'gemini').trim().toLowerCase();
    if (!['gemini', 'openai'].includes(provider)) throw new Error('AI_PROVIDER must be gemini or openai.');
    const config = PROVIDERS[provider];
    const server = createAIServer({ provider, apiKey: process.env[config.keyVariable], model: process.env[config.modelVariable]?.trim() || config.defaultModel });
    server.on('error', error => {
      console.error(error.code === 'EADDRINUSE' ? `AI server port ${port} is already in use. Stop the other AI server or change AI_PORT.` : 'The AI server could not start. Check the port and server configuration.');
      process.exitCode = 1;
    });
    server.listen(port, '127.0.0.1', () => {
      console.log(`EduSpace AI server: http://127.0.0.1:${port}`);
      console.log(`AI provider: ${config.name}`);
      if (!process.env[config.keyVariable]?.trim()) console.log(`${config.name} is not configured yet. Add ${config.keyVariable} to ai-server/.env and restart this server.`);
    });
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
