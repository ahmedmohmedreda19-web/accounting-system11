// Real-time event bus using globalThis
export type AppEvent = {
  type: string;
  data?: unknown;
};

declare global {
  // eslint-disable-next-line no-var
  var __appEventListeners: Set<(event: AppEvent) => void> | undefined;
}

function getListeners(): Set<(event: AppEvent) => void> {
  if (!globalThis.__appEventListeners) {
    globalThis.__appEventListeners = new Set();
  }
  return globalThis.__appEventListeners;
}

export function subscribe(onEvent: (event: AppEvent) => void) {
  getListeners().add(onEvent);
  return () => {
    getListeners().delete(onEvent);
  };
}

export function emit(event: AppEvent) {
  for (const listener of getListeners()) {
    try {
      listener(event);
    } catch {
      // ignore listener errors
    }
  }
}

export function emitRefresh(table?: string) {
  emit({ type: table || "refresh", data: { timestamp: Date.now() } });
}
