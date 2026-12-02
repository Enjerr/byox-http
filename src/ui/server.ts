import { TcpHttpServer } from '../adapters/tcp-server.ts';
import { HttpRouter } from '../core/router.ts';
import { htmlResponse, jsonResponse } from '../core/serializer.ts';

export interface InspectorContext {
  router: HttpRouter;
  server: TcpHttpServer;
  getRequestCount: () => number;
}

export function createInspectorApp(): InspectorContext {
  const router = new HttpRouter();
  let requestCount = 0;

  router.use(async (ctx, next) => {
    requestCount += 1;
    ctx.state.requestId = `req-${requestCount}`;
    const res = await next();
    return {
      ...res,
      headers: {
        ...(res.headers ?? {}),
        'x-request-id': ctx.state.requestId,
        'access-control-allow-origin': '*'
      }
    };
  });

  router.register('GET', '/', () => {
    const list = router
      .listRoutes()
      .map((r) => `<li><code>${r.method} ${r.pattern}</code></li>`)
      .join('');
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>BYOX HTTP Inspector</title></head><body><h1>BYOX Raw TCP HTTP/1.1 Server</h1><div id="metrics-box">Requests: ${requestCount}</div><ul id="route-list">${list}</ul></body></html>`;
    return htmlResponse(200, html);
  });

  router.register('GET', '/api/routes', () => jsonResponse(200, { routes: router.listRoutes() }));
  router.register('GET', '/api/metrics', () => jsonResponse(200, { requests: requestCount }));
  router.register('POST', '/api/echo', (ctx) => {
    const parsed = ctx.request.body ? (JSON.parse(ctx.request.body) as Record<string, unknown>) : {};
    return jsonResponse(200, { echo: parsed, requestId: ctx.state.requestId });
  });
  router.register('GET', '/api/items/:id', (ctx) =>
    jsonResponse(200, { id: ctx.params.id, query: ctx.request.query })
  );

  return {
    router,
    server: new TcpHttpServer(router),
    getRequestCount: () => requestCount
  };
}
