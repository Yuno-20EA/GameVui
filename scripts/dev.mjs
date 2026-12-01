import { spawn } from 'node:child_process';

const isWindows = process.platform === 'win32';
const npmCmd = isWindows ? 'npm.cmd' : 'npm';

function launch(name, args, extraEnv = {}) {
  const child = spawn(npmCmd, args, {
    stdio: 'inherit',
    shell: isWindows,
    env: { ...process.env, ...extraEnv },
  });

  child.on('exit', (code) => {
    if (code !== null && code !== 0) {
      console.error(`[${name}] exited with code ${String(code)}`);
      process.exitCode = code;
    }
  });

  return child;
}

const api = launch('api', ['run', 'dev:api'], {
  PORT: process.env.API_PORT || '3001',
});
const web = launch('web', ['run', 'dev:web']);

function shutdown() {
  api.kill('SIGINT');
  web.kill('SIGINT');
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
