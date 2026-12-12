import os from 'node:os';
import { run } from '../core/process.js';
import { observation } from '../core/result.js';
export function interfaces(source = os.networkInterfaces()) {
  return Object.entries(source).flatMap(([name, addresses]) => (addresses ?? []).map(a => ({ name, address: a.address, family: a.family, netmask: a.netmask, cidr: a.cidr, mac: a.mac, internal: a.internal })));
}
export function linuxRoutes(rows) {
  return rows.map(r => ({ destination: r.dst === 'default' ? '0.0.0.0/0' : r.dst, gateway: r.gateway ?? null, interface: r.dev ?? null, metric: r.metric ?? null, interfaceMetric: null }));
}
export function windowsRoutes(rows) {
  return (Array.isArray(rows) ? rows : rows ? [rows] : []).map(r => ({ destination: r.DestinationPrefix, gateway: r.NextHop === '0.0.0.0' ? null : r.NextHop, interface: r.InterfaceAlias ?? String(r.InterfaceIndex), metric: r.RouteMetric ?? null, interfaceMetric: r.InterfaceMetric ?? null }));
}
export async function routes(platform = process.platform, runner = run) {
  const start = Date.now();
  let result, normalize;
  if (platform === 'linux') {
    result = await runner('ip', ['-j', '-4', 'route', 'show'], { env: { LC_ALL: 'C' } }); normalize = linuxRoutes;
  } else if (platform === 'win32') {
    result = await runner('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', 'Get-NetRoute -AddressFamily IPv4 | Select-Object DestinationPrefix,NextHop,InterfaceAlias,InterfaceIndex,RouteMetric,InterfaceMetric | ConvertTo-Json -Compress'], { timeout: 20000 }); normalize = windowsRoutes;
  } else return observation('routes', 'local', 'skip', {}, 'Unsupported route collector', start);
  if (!result.ok) return observation('routes', 'local', 'unknown', {}, result.timedOut ? 'Route collection timed out' : `Route collector failed (${result.code})`, start);
  try { return observation('routes', 'local', 'pass', { routes: normalize(JSON.parse(result.stdout.trim() || '[]')) }, null, start); }
  catch { return observation('routes', 'local', 'unknown', {}, 'Invalid route collector output', start); }
}
export async function inspect() {
  return { platform: process.platform, release: os.release(), interfaces: interfaces(), routes: await routes() };
}
