export interface HttpResponseData {
  status: number;
  headers?: Record<string, string>;
  body: string;
}

const STATUS_TEXT: Record<number, string> = {
  200: 'OK',
  201: 'Created',
  204: 'No Content',
  400: 'Bad Request',
  404: 'Not Found',
  500: 'Internal Server Error'
};

export function jsonResponse(status: number, payload: unknown, headers: Record<string, string> = {}): HttpResponseData {
  return {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      ...headers
    },
    body: JSON.stringify(payload)
  };
}

export function htmlResponse(status: number, html: string, headers: Record<string, string> = {}): HttpResponseData {
  return {
    status,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      ...headers
    },
    body: html
  };
}

export function serializeHttpResponse(res: HttpResponseData): Buffer {
  const reason = STATUS_TEXT[res.status] ?? 'OK';
  const bodyBuf = Buffer.from(res.body, 'utf8');
  const mergedHeaders: Record<string, string> = {
    connection: 'close',
    'content-length': String(bodyBuf.length),
    'content-type': 'text/plain; charset=utf-8',
    ...(res.headers ?? {})
  };

  const headerLines = Object.entries(mergedHeaders).map(([k, v]) => `${k}: ${v}`);
  const head = [`HTTP/1.1 ${res.status} ${reason}`, ...headerLines, '', ''].join('\r\n');
  return Buffer.concat([Buffer.from(head, 'utf8'), bodyBuf]);
}
