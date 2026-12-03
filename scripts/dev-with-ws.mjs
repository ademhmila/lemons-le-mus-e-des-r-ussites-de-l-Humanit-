import { spawn } from 'node:child_process';
import path from 'node:path';

const relay = spawn(process.execPath, [path.resolve('scripts/dev-ws-relay.mjs')], {
  stdio: 'inherit',
});

const nextBin = path.resolve('node_modules/next/dist/bin/next');
const nextProc = spawn(process.execPath, [nextBin, 'dev'], {
  stdio: 'inherit',
});

function shutdown(signal) {
  try {
    relay.kill(signal);
  } catch {}
  try {
    nextProc.kill(signal);
  } catch {}
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

nextProc.on('exit', (code) => {
  try {
    relay.kill('SIGTERM');
  } catch {}
  process.exit(code ?? 0);
});
