import { execFile } from 'node:child_process';
// No shell: arguments are passed directly to the executable.
export function run(file, args, { timeout = 10000, env = {} } = {}) {
  return new Promise(resolve => {
    execFile(file, args, { timeout, maxBuffer: 1024 * 1024, windowsHide: true, env: { ...process.env, ...env } }, (error, stdout, stderr) => {
      resolve({ ok: !error, code: error?.code ?? 0, timedOut: Boolean(error?.killed), stdout, stderr, error: error?.message ?? null });
    });
  });
}
