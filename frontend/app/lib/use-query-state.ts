import { useCallback } from "react";
import { useSearchParams } from "react-router";

/** Filters, tabs and page numbers live in the URL, so a view can be shared and Back works. */
export function useQueryState() {
  const [params, setParams] = useSearchParams();
  const update = useCallback(
    (changes: Record<string, string | number | null>) =>
      setParams(
        () => {
          // Read the address bar, not the last render: two quick changes must both survive.
          const next = new URLSearchParams(window.location.search);
          for (const [key, value] of Object.entries(changes)) {
            if (value === null || value === "") next.delete(key);
            else next.set(key, String(value));
          }
          return next;
        },
        { replace: true, preventScrollReset: true },
      ),
    [setParams],
  );
  return [params, update] as const;
}
