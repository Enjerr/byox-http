import assert from 'node:assert/strict';
import test from 'node:test';
import { parseHttpRequest } from '../src/core/parser.ts';
import { HttpRouter } from '../src/core/router.ts';
import { jsonResponse, serializeHttpResponse } from '../src/core/serializer.ts';

test('parseHttpRequest extracts method, path, query, headers, and Content-Length body', () => {
  const body = JSON.stringify({ hello: 'world' });
  const raw = [
    'POST /api/items?limit=10&sort=asc HTTP/1.1',
    'Host: example.local',
    'Content-Type: application/json',
    `Content-Length: ${Buffer.byteLength(body)}`,
    '',
    body
  ].join('\r\n');

  const req = parseHttpRequest(raw);
  assert.equal(req.method, 'POST');
  assert.equal(req.path, '/api/items');
  assert.deepEqual(req.query, { limit: '10', sort: 'asc' });
  assert.equal(req.headers.host, 'example.local');
  assert.equal(req.body, body);
});

test('HttpRouter matches dynamic :id parameters and executes middleware chain', async () => {
  const router = new HttpRouter();
  router.use(async (ctx, next) => {
    ctx.state.trace = 'mw-1';
    const res = await next();
    return { ...res, headers: { ...(res.headers ?? {}), 'x-trace': ctx.state.trace } };
  });
  router.register('GET', '/users/:id', (ctx) => jsonResponse(200, { userId: ctx.params.id }));

  const req = parseHttpRequest('GET /users/42 HTTP/1.1\r\nHost: localhost\r\n\r\n');
  const res = await router.handle(req);
  const wire = serializeHttpResponse(res).toString('utf8');

  assert.ok(wire.startsWith('HTTP/1.1 200 OK\r\n'));
  assert.ok(wire.includes('x-trace: mw-1'));
  assert.ok(wire.includes('{"userId":"42"}'));
});
