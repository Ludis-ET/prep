// Tiny persistent store (localStorage) with a React hook.
import { useCallback, useSyncExternalStore } from "react";

const KEY = "oaprep.app.v1";
const subs = new Set();
let state = (() => {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
})();

export function getItem(key, fallback) {
  return state[key] === undefined ? fallback : state[key];
}

export function setItem(key, value) {
  const next = typeof value === "function" ? value(state[key]) : value;
  state = { ...state, [key]: next };
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage full or blocked */ }
  subs.forEach(fn => fn());
}

function subscribe(fn) {
  subs.add(fn);
  return () => subs.delete(fn);
}

export function usePersist(key, fallback) {
  const value = useSyncExternalStore(subscribe, () => state[key]);
  const set = useCallback(v => setItem(key, prev => (typeof v === "function" ? v(prev === undefined ? fallback : prev) : v)), [key]); // eslint-disable-line
  return [value === undefined ? fallback : value, set];
}
