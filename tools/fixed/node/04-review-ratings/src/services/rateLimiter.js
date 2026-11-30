// In-memory sliding-window limiter: at most MAX_PER_WINDOW reviews per key in WINDOW_MS.
const WINDOW_MS = 60 * 1000;
const MAX_PER_WINDOW = 3;
const hits = new Map(); // key -> timestamps (ms) of accepted reviews

function recent(key, now) {
  const list = (hits.get(key) || []).filter(t => now - t < WINDOW_MS);
  hits.set(key, list);
  return list;
}

function isLimited(key, now = Date.now()) {
  return recent(key, now).length >= MAX_PER_WINDOW;
}

function record(key, now = Date.now()) {
  recent(key, now).push(now);
}

function reset() {
  hits.clear();
}

module.exports = { WINDOW_MS, MAX_PER_WINDOW, isLimited, record, reset };
