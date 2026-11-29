// Alpenwacht – gemeinsamer Event-Bus (siehe Issue #1)
const listeners = new Map();

export function on(type, handler) {
  if (!listeners.has(type)) listeners.set(type, new Set());
  listeners.get(type).add(handler);
  return () => off(type, handler);
}

export function off(type, handler) {
  listeners.get(type)?.delete(handler);
}

export function emit(type, payload) {
  listeners.get(type)?.forEach((handler) => handler(payload));
}
