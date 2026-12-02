import assert from 'node:assert/strict';
import { Duplex } from 'node:stream';
import test from 'node:test';
import { createInspectorApp } from '../src/ui/server.ts';

test('TcpHttpServer processes raw HTTP/1.1 frames over duplex stream and handles malformed requests', async () => {
  const app = createInspectorApp();

  const clientChunks: Buffer[] = [];
  const socketStub = new Duplex({
    read() {},
    write(chunk: Buffer, _enc, cb) {
      clientChunks.push(chunk);
      cb();
    }
  });

  const completed = new Promise<string>((resolveDone) => {
    socketStub.on('finish', () => {
      resolveDone(Buffer.concat(clientChunks).toString('utf8'));
    });
  });

  app.server.attachDuplex(socketStub);
  socketStub.push(Buffer.from('GET /api/items/99?filter=active HTTP/1.1\r\nHost: localhost\r\n\r\n', 'utf8'));
  const rawResponse = await completed;

  assert.ok(rawResponse.startsWith('HTTP/1.1 200 OK\r\n'));
  assert.ok(rawResponse.includes('x-request-id: req-1'));
  assert.ok(rawResponse.includes('"id":"99"'));

  const badResp = (await app.server.processRawFrame(Buffer.from('GARBAGE_FRAME\r\n\r\n', 'utf8'))).toString('utf8');
  assert.ok(badResp.startsWith('HTTP/1.1 400 Bad Request'));
});
