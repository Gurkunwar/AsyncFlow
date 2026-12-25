// Hairline UI · theme-toggle · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components
// Cut down to its icon button and drawn by CSS, so a saved theme shows the right icon before any script runs.

import { switchTheme } from "@/lib/theme";

/** One drawing: a disc that grows into the moon, rays that fold in, and a shadow that slides across to carve the crescent. */
function SunMoon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[18px] *:origin-[12px_12px] *:duration-500 *:ease-out">
      <mask id="crescent">
        <rect width="24" height="24" fill="white" />
        <circle cx="12" cy="12" r="8" className="translate-x-[14px] -translate-y-[14px] transition-[translate] duration-500 ease-out dark:translate-x-[5px] dark:-translate-y-[5px]" />
      </mask>
      <circle cx="12" cy="12" r="8" fill="currentColor" mask="url(#crescent)" className="scale-55 transition-[scale] dark:scale-105" />
      <path
        d="M12 2.5v2m0 15v2m9.5-9.5h-2m-15 0h-2m16.2-6.7-1.4 1.4M6.7 17.3l-1.4 1.4m13.4 0-1.4-1.4M6.7 6.7 5.3 5.3"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        className="transition-[rotate,scale,opacity] dark:scale-40 dark:-rotate-90 dark:opacity-0"
      />
    </svg>
  );
}

/** The new theme spreads from the button in a circle (.theme-change in app.css). Browsers without view transitions just switch. */
function reveal(from: HTMLElement) {
  if (!document.startViewTransition) return switchTheme();
  const root = document.documentElement;
  const { x, y, width, height } = from.getBoundingClientRect();
  root.style.setProperty("--x", `${x + width / 2}px`);
  root.style.setProperty("--y", `${y + height / 2}px`);
  root.classList.add("theme-change");
  void document.startViewTransition(switchTheme).finished.finally(() => root.classList.remove("theme-change"));
}

export function ThemeToggle({ className = "" }: { className?: string }) {
  return (
    <button
      type="button"
      onClick={(event) => reveal(event.currentTarget)}
      className={`inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-[color,background-color,scale] duration-150 hover:bg-hover hover:text-foreground active:scale-95 pointer-coarse:size-11 ${className}`}
    >
      <SunMoon />
      <span className="sr-only dark:hidden">Switch to dark theme</span>
      <span className="sr-only hidden dark:block">Switch to light theme</span>
    </button>
  );
}
