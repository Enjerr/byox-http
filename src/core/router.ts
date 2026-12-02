import type { ParsedHttpRequest } from './parser.ts';
import { jsonResponse, type HttpResponseData } from './serializer.ts';

export interface RouteContext {
  request: ParsedHttpRequest;
  params: Record<string, string>;
  state: Record<string, string>;
}

export type RouteHandler = (ctx: RouteContext) => Promise<HttpResponseData> | HttpResponseData;
export type Middleware = (ctx: RouteContext, next: () => Promise<HttpResponseData>) => Promise<HttpResponseData>;

interface RouteDefinition {
  method: string;
  pattern: string;
  segments: string[];
  handler: RouteHandler;
}

export class HttpRouter {
  private readonly routes: RouteDefinition[] = [];
  private readonly middlewares: Middleware[] = [];

  use(mw: Middleware): void {
    this.middlewares.push(mw);
  }

  register(method: string, pattern: string, handler: RouteHandler): void {
    const segments = pattern.split('/').filter((s) => s.length > 0);
    this.routes.push({
      method: method.toUpperCase(),
      pattern,
      segments,
      handler
    });
  }

  listRoutes(): Array<{ method: string; pattern: string }> {
    return this.routes.map((r) => ({ method: r.method, pattern: r.pattern }));
  }

  private matchRoute(method: string, path: string): { route: RouteDefinition; params: Record<string, string> } | null {
    const reqSegments = path.split('/').filter((s) => s.length > 0);
    for (const route of this.routes) {
      if (route.method !== method.toUpperCase()) {
        continue;
      }
      if (route.segments.length !== reqSegments.length) {
        continue;
      }
      const params: Record<string, string> = {};
      let matched = true;
      for (let i = 0; i < route.segments.length; i += 1) {
        const expected = route.segments[i];
        const actual = reqSegments[i];
        if (expected.startsWith(':')) {
          params[expected.slice(1)] = decodeURIComponent(actual);
        } else if (expected !== actual) {
          matched = false;
          break;
        }
      }
      if (matched) {
        return { route, params };
      }
    }
    return null;
  }

  async handle(request: ParsedHttpRequest): Promise<HttpResponseData> {
    const matched = this.matchRoute(request.method, request.path);
    const ctx: RouteContext = {
      request,
      params: matched ? matched.params : {},
      state: {}
    };

    const terminal = async (): Promise<HttpResponseData> => {
      if (!matched) {
        return jsonResponse(404, { error: 'Not Found', path: request.path });
      }
      return matched.route.handler(ctx);
    };

    let runner = terminal;
    for (let i = this.middlewares.length - 1; i >= 0; i -= 1) {
      const mw = this.middlewares[i];
      const next = runner;
      runner = () => mw(ctx, next);
    }
    return runner();
  }
}
