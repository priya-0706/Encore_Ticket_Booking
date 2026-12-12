import { useSyncExternalStore } from "react";
let currentTime = 0;
const listeners = new Set();
let interval;
function tick() {
  currentTime = Date.now();
  listeners.forEach((listener) => listener());
}
function subscribe(listener) {
  listeners.add(listener);
  if (!interval) {
    tick();
    interval = setInterval(tick, 30_000);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && interval) {
      clearInterval(interval);
      interval = undefined;
    }
  };
}
function getSnapshot() {
  return currentTime;
}
export function useCurrentTime() {
  return useSyncExternalStore(subscribe, getSnapshot, () => 0);
}
