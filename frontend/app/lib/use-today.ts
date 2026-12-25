import { useSyncExternalStore } from "react";

// The prerendered page and the browser must agree, so the real date only arrives after hydration.
const PRERENDER_DATE = new Date("2026-01-15T00:00:00Z");
const noSubscription = () => () => {};
let today: Date | undefined;

export const useToday = () =>
  useSyncExternalStore(
    noSubscription,
    () => (today ??= new Date()),
    () => PRERENDER_DATE,
  );
