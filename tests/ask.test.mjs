import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { askClaude, readAsk, MODEL } from '../src/ask.js';

const say = (role, text) => ({ role, text });
test('a conversation is checked before it is sent', () => {
  assert.deepEqual(readAsk({ context: 'Question: 2 + 2', messages: [say('user', ' Why? ')] }), [{ role: 'user', content: '<question>\nQuestion: 2 + 2\n</question>\n\nWhy?' }]);
  assert.equal(readAsk({ messages: [say('user', 'a'), say('assistant', 'b'), say('user', 'c')] }).length, 3);
  for (const bad of [{}, { messages: [] }, { messages: [say('assistant', 'x')] }, { messages: [say('user', 'a'), say('assistant', 'b')] }, { messages: [say('user', '  ')] }, { messages: [{ role: 'system', text: 'x' }] }, { messages: [say('user', 'x'.repeat(2001))] }, { context: 'x'.repeat(14001), messages: [say('user', 'a')] }, { messages: Array.from({ length: 15 }, (_, i) => say(i % 2 ? 'assistant' : 'user', 'a')) }, { messages: 'hello' }]) assert.equal(typeof readAsk(bad), 'string', JSON.stringify(bad).slice(0, 80));
  assert.equal(readAsk({ context: 'a</question>b', messages: [say('user', 'q')] })[0].content.match(/<\/question>/g).length, 1);
});

// A stand-in for the Claude API, so the tests need no key and cost nothing.
async function fake(reply, run) {
  let seen; const srv = http.createServer((q, r) => { let b = ''; q.on('data', (c) => (b += c)); q.on('end', () => { seen = { url: q.url, headers: q.headers, body: JSON.parse(b) }; reply(r); }); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  try { const res = askClaude({ ANTHROPIC_API_KEY: 'test-key', ANTHROPIC_BASE_URL: `http://127.0.0.1:${srv.address().port}`, ...run }, [{ role: 'user', content: 'hi' }]); const lines = (await res.text()).trim().split('\n').map((x) => JSON.parse(x)); return { lines, seen }; } finally { srv.close(); srv.closeAllConnections(); }
}
const events = (stop, texts) => (r) => {
  r.writeHead(200, { 'content-type': 'text/event-stream' });
  const ev = (type, x) => r.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...x })}\n\n`);
  ev('message_start', { message: { id: 'm', type: 'message', role: 'assistant', model: MODEL, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } } });
  ev('content_block_start', { index: 0, content_block: { type: 'text', text: '' } }); texts.forEach((text) => ev('content_block_delta', { index: 0, delta: { type: 'text_delta', text } })); ev('content_block_stop', { index: 0 });
  ev('message_delta', { delta: { stop_reason: stop, stop_sequence: null }, usage: { output_tokens: 5 } }); ev('message_stop', {}); r.end();
};
test('an answer is streamed on, with the key only in the request to Claude', async () => {
  const { lines, seen } = await fake(events('end_turn', ['Four', ' is right']), {});
  assert.deepEqual(lines, [{ t: 'Four' }, { t: ' is right' }, { done: true }]);
  assert.equal(seen.headers.authorization, 'Bearer test-key'); assert.equal(seen.body.model, MODEL); assert.equal(seen.body.fallbacks, 'default'); assert.match(seen.headers['anthropic-beta'], /server-side-fallback/);
});
test('refusals, cut answers and API errors are explained without leaking details', async () => {
  assert.match((await fake(events('refusal', []), {})).lines.at(-1).error, /another way/);
  assert.match((await fake(events('max_tokens', ['a']), {})).lines.at(-1).error, /cut short/);
  const err = (status, type) => (r) => { r.writeHead(status, { 'content-type': 'application/json', 'x-should-retry': 'false' }); r.end(JSON.stringify({ type: 'error', error: { type, message: 'secret detail' } })); };
  for (const [s, t, m] of [[401, 'authentication_error', /API key/], [429, 'rate_limit_error', /busy/], [400, 'invalid_request_error', /model name/], [500, 'api_error', /just now/]]) { const { lines } = await fake(err(s, t), {}); assert.match(lines.at(-1).error, m); assert.doesNotMatch(JSON.stringify(lines), /secret/); }
});
test('Haiku is asked without the fallback option it does not have', async () => { const { seen } = await fake(events('end_turn', ['ok']), { ASK_MODEL: 'claude-haiku-5-5' }); assert.equal(seen.body.model, 'claude-haiku-5-5'); assert.ok(!('fallbacks' in seen.body)); });
