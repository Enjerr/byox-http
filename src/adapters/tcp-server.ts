import { createServer, type Server, type Socket } from 'node:net';
import type { Duplex } from 'node:stream';
import { parseHttpRequest } from '../core/parser.ts';
import type { HttpRouter } from '../core/router.ts';
import { jsonResponse, serializeHttpResponse } from '../core/serializer.ts';

function isCompleteHttpFrame(buf: Buffer): boolean {
  const headerEnd = buf.indexOf('\r\n\r\n');
  if (headerEnd === -1) {
    return false;
  }
  const head = buf.subarray(0, headerEnd).toString('utf8');
  const match = /\r\ncontent-length:\s*(\d+)/i.exec(head);
  const contentLength = match ? Number(match[1]) : 0;
  return buf.length >= headerEnd + 4 + contentLength;
}

export class TcpHttpServer {
  private readonly router: HttpRouter;
  private server: Server | null = null;

  constructor(router: HttpRouter) {
    this.router = router;
  }

  async processRawFrame(raw: Buffer): Promise<Buffer> {
    try {
      const request = parseHttpRequest(raw);
      const response = await this.router.handle(request);
      return serializeHttpResponse(response);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Bad Request';
      return serializeHttpResponse(jsonResponse(400, { error: msg }));
    }
  }

  attachDuplex(stream: Duplex): void {
    let buffered = Buffer.alloc(0);
    let handled = false;
    stream.on('data', (chunk: Buffer) => {
      if (handled) {
        return;
      }
      buffered = Buffer.concat([buffered, chunk]);
      if (isCompleteHttpFrame(buffered)) {
        handled = true;
        void this.processRawFrame(buffered).then((wireResponse) => {
          stream.end(wireResponse);
        });
      }
    });
  }

  listen(port: number, host = '127.0.0.1'): Promise<number> {
    const netServer = createServer((socket: Socket) => {
      this.attachDuplex(socket);
    });
    this.server = netServer;
    return new Promise((resolveListen, rejectListen) => {
      netServer.once('error', rejectListen);
      netServer.listen(port, host, () => {
        const addr = netServer.address();
        if (!addr || typeof addr === 'string') {
          rejectListen(new Error('Invalid TCP address.'));
          return;
        }
        resolveListen(addr.port);
      });
    });
  }

  close(): Promise<void> {
    const active = this.server;
    if (!active) {
      return Promise.resolve();
    }
    this.server = null;
    return new Promise((resolveClose) => active.close(() => resolveClose()));
  }
}
