import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createInspectorApp } from '../ui/server.ts';

export async function runHttpCli(args: string[]): Promise<number> {
  const port = args[0] ? Number(args[0]) : 4400;
  const app = createInspectorApp();
  const boundPort = await app.server.listen(port, '127.0.0.1');
  process.stdout.write(`byox-http raw TCP server listening on http://127.0.0.1:${boundPort}\n`);
  return 0;
}

const currentFile = fileURLToPath(import.meta.url);
if (process.argv[1] && resolve(process.argv[1]) === resolve(currentFile)) {
  runHttpCli(process.argv.slice(2)).catch((err: unknown) => {
    process.stderr.write(String(err) + '\n');
    process.exitCode = 1;
  });
}
