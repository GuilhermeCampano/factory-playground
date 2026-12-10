// The whole app locally: the API and the web app, each on its own port. Ctrl-C stops both.
//   npm run dev:stack                     web on 5190, API on 5191
//   PORT=5290 API_PORT=5291 npm run dev:stack
// The factory runs the same two services itself (factory.json devServer.services) on free ports.
import { spawn } from 'node:child_process';

const webPort = process.env.PORT || '5190';
const apiPort = process.env.API_PORT || '5191';
if (webPort === '5173' || apiPort === '5173') {
  console.error('Port 5173 is the owner\'s: pick another.');
  process.exit(1);
}
const services = [
  { name: 'api', args: ['api/server.js'], env: { PORT: apiPort, WEB_ORIGIN: `http://localhost:${webPort}` } },
  { name: 'web', args: ['dev.js'], env: { PORT: webPort, API_URL: `http://localhost:${apiPort}` } },
];

const children = services.map(({ name, args, env }) => {
  const child = spawn(process.execPath, args, { env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
  for (const stream of [child.stdout, child.stderr]) stream.on('data', (d) => process.stdout.write(String(d).replace(/^(?=.)/gm, `[${name}] `)));
  child.on('exit', (code) => {
    if (stopping) return;
    console.log(`[${name}] exited (${code ?? 'signal'}); stopping the stack`);
    stop(code ?? 1);
  });
  return child;
});

let stopping = false;
function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const c of children) if (c.exitCode === null) c.kill('SIGTERM');
  setTimeout(() => process.exit(code), 200);
}
process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));
