import type { Config } from "@react-router/dev/config";

export default {
  // Static hosting: public pages are prerendered, everything else falls back
  // to build/client/__spa-fallback.html (see vercel.json).
  ssr: false,
  prerender: ["/", "/how-its-built", "/login"],
} satisfies Config;
