import { useSyncExternalStore } from "react";

export function readPreference(key: string) {
  try {
    return window.localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}

function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  return () => window.removeEventListener("storage", listener);
}

// Use the same initial snapshot on the server and during hydration.
export function usePreference(key: string, fallback = "") {
  return useSyncExternalStore(subscribe, () => readPreference(key) || fallback, () => "");
}
