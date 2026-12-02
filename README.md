# `byox-http` — Build Your Own HTTP/1.1 Server over Raw TCP

Implementación desde cero del protocolo HTTP/1.1 sobre sockets TCP puros (`node:net`), con parser de cabeceras y cuerpo `Content-Length`, serializador CRLF, router dinámico con parámetros `:id` y cadena de middlewares.

```bash
node --test tests/*.test.ts
node scripts/run-guardrails.ts
```
