const SIGN_OUT_STORAGE_KEY = "pcc:auth:signout";
const SIGN_OUT_CHANNEL_NAME = "pcc-auth-sync";

export function broadcastSignOut(): void {
  if (typeof window === "undefined") {
    return;
  }

  const timestamp = String(Date.now());
  try {
    window.localStorage.setItem(SIGN_OUT_STORAGE_KEY, timestamp);
  } catch {
    // Ignore storage quota / privacy-mode errors.
  }

  if (typeof BroadcastChannel !== "undefined") {
    try {
      const channel = new BroadcastChannel(SIGN_OUT_CHANNEL_NAME);
      channel.postMessage({ type: "signout", timestamp });
      channel.close();
    } catch {
      // Ignore BroadcastChannel errors in restricted contexts.
    }
  }
}

export function subscribeToSignOut(onSignOut: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key === SIGN_OUT_STORAGE_KEY) {
      onSignOut();
    }
  };
  window.addEventListener("storage", handleStorage);

  let channel: BroadcastChannel | null = null;
  if (typeof BroadcastChannel !== "undefined") {
    try {
      channel = new BroadcastChannel(SIGN_OUT_CHANNEL_NAME);
      channel.onmessage = (event: MessageEvent) => {
        if (event.data && typeof event.data === "object" && (event.data as { type?: unknown }).type === "signout") {
          onSignOut();
        }
      };
    } catch {
      channel = null;
    }
  }

  return () => {
    window.removeEventListener("storage", handleStorage);
    if (channel) {
      channel.close();
    }
  };
}
