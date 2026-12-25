import { useSyncExternalStore } from "react";

export type SessionUser = { id: string; username: string; avatar?: string };

export const getToken = () => localStorage.getItem("token");

export function getUser(): SessionUser | null {
  try {
    return JSON.parse(localStorage.getItem("user") ?? "null");
  } catch {
    return null;
  }
}

export function saveSession(token: string, user: SessionUser) {
  localStorage.setItem("token", token);
  localStorage.setItem("user", JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
}

const subscribe = (onChange: () => void) => {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
};

/** False in the prerendered HTML, then the real answer in the browser. */
export const useLoggedIn = () =>
  useSyncExternalStore(
    subscribe,
    () => !!getToken(),
    () => false,
  );
