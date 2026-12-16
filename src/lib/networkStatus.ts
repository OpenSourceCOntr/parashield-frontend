type NetworkStatusListener = () => void;

interface NetworkState {
  requestsFailing: boolean;
  listeners: Set<NetworkStatusListener>;
  probeInterval: ReturnType<typeof setInterval> | null;
}

const state: NetworkState = {
  requestsFailing: false,
  listeners: new Set(),
  probeInterval: null,
};

function stopProbe(): void {
  if (state.probeInterval !== null) {
    clearInterval(state.probeInterval);
    state.probeInterval = null;
  }
}

function startProbe(): void {
  if (state.probeInterval !== null) return;
  state.probeInterval = setInterval(async () => {
    try {
      const online = navigator.onLine;
      if (!online) return;
      await fetch('/favicon.ico', { method: 'HEAD', cache: 'no-store' });
      reportRequestSuccess();
    } catch {
      // still failing
    }
  }, 10_000);
}

function syncProbe(): void {
  if (state.requestsFailing && state.listeners.size > 0) {
    startProbe();
  } else {
    stopProbe();
  }
}

export function subscribe(listener: NetworkStatusListener): () => void {
  state.listeners.add(listener);
  syncProbe();
  return () => unsubscribe(listener);
}

export function unsubscribe(listener: NetworkStatusListener): void {
  state.listeners.delete(listener);
  syncProbe();
}

export function reportRequestFailure(): void {
  if (!state.requestsFailing) {
    state.requestsFailing = true;
    state.listeners.forEach((l) => l());
    syncProbe();
  }
}

export function reportRequestSuccess(): void {
  if (state.requestsFailing) {
    state.requestsFailing = false;
    state.listeners.forEach((l) => l());
    syncProbe();
  }
}

export function isRequestsFailing(): boolean {
  return state.requestsFailing;
}

export function resetNetworkStatus(): void {
  stopProbe();
  state.requestsFailing = false;
  state.listeners.clear();
}
