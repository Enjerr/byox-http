export interface ParsedHttpRequest {
  method: string;
  target: string;
  path: string;
  query: Record<string, string>;
  version: string;
  headers: Record<string, string>;
  body: string;
}

export function parseHttpRequest(rawBuffer: Buffer | string): ParsedHttpRequest {
  const buf = typeof rawBuffer === 'string' ? Buffer.from(rawBuffer, 'utf8') : rawBuffer;
  const delimiter = Buffer.from('\r\n\r\n');
  const headerEnd = buf.indexOf(delimiter);
  if (headerEnd === -1) {
    throw new Error('Malformed HTTP request: missing CRLF header terminator.');
  }

  const headText = buf.subarray(0, headerEnd).toString('utf8');
  const lines = headText.split('\r\n');
  const requestLine = lines[0]?.trim() ?? '';
  const parts = requestLine.split(' ');
  if (parts.length !== 3 || !parts[2].startsWith('HTTP/1.')) {
    throw new Error(`Malformed HTTP request line: "${requestLine}".`);
  }

  const method = parts[0].toUpperCase();
  const target = parts[1];
  const version = parts[2];

  const headers: Record<string, string> = {};
  for (let i = 1; i < lines.length; i += 1) {
    const line = lines[i];
    const colon = line.indexOf(':');
    if (colon <= 0) {
      throw new Error(`Malformed HTTP header line: "${line}".`);
    }
    const key = line.slice(0, colon).trim().toLowerCase();
    const val = line.slice(colon + 1).trim();
    headers[key] = val;
  }

  const qIdx = target.indexOf('?');
  const path = qIdx === -1 ? target : target.slice(0, qIdx);
  const query: Record<string, string> = {};
  if (qIdx !== -1) {
    const qs = target.slice(qIdx + 1);
    for (const pair of qs.split('&')) {
      if (!pair) {
        continue;
      }
      const eq = pair.indexOf('=');
      const k = decodeURIComponent(eq === -1 ? pair : pair.slice(0, eq));
      const v = decodeURIComponent(eq === -1 ? '' : pair.slice(eq + 1));
      query[k] = v;
    }
  }

  const contentLengthRaw = headers['content-length'];
  const expectedLength = contentLengthRaw ? Number(contentLengthRaw) : 0;
  if (Number.isNaN(expectedLength) || expectedLength < 0) {
    throw new Error('Invalid Content-Length header.');
  }

  const bodyStart = headerEnd + 4;
  const bodySlice = buf.subarray(bodyStart, bodyStart + expectedLength);
  if (bodySlice.length < expectedLength) {
    throw new Error('Incomplete HTTP request body.');
  }

  return {
    method,
    target,
    path,
    query,
    version,
    headers,
    body: bodySlice.toString('utf8')
  };
}
