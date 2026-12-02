# Feature Map — `byox-http`

## Architecture
- `src/core/parser.ts` — Raw HTTP/1.1 request parser (method, path, query params, headers, `Content-Length` body).
- `src/core/serializer.ts` — CRLF HTTP/1.1 response serializer & JSON helpers.
- `src/core/router.ts` — Dynamic `:id` route matcher + composable async middleware pipeline.
- `src/adapters/tcp-server.ts` — Raw `node:net` TCP socket server adapter (never uses `node:http`).
- `src/ui/server.ts` — Interactive HTTP Route Inspector served via `TcpHttpServer`.
- `src/cli/index.ts` — CLI entrypoint launching the raw TCP HTTP server.

## Verification
`node scripts/run-guardrails.ts && node --test tests/*.test.ts`
