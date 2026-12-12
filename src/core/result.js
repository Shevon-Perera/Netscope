export function observation(test, target, status, evidence = {}, error = null, started = Date.now()) {
  if (!['pass', 'fail', 'unknown', 'skip'].includes(status)) throw new TypeError('Invalid status');
  return { test, target, environment: process.platform, status, observedAt: new Date().toISOString(), durationMs: Math.max(0, Date.now() - started), evidence, error };
}
export function latencyStats(samples) {
  if (!Array.isArray(samples) || samples.some(x => typeof x !== 'number' || !Number.isFinite(x) || x < 0)) throw new TypeError('Expected finite nonnegative RTT samples');
  if (!samples.length) return { count: 0, minMs: null, maxMs: null, avgMs: null };
  return { count: samples.length, minMs: Math.min(...samples), maxMs: Math.max(...samples), avgMs: samples.reduce((a,b)=>a+b,0)/samples.length };
}
