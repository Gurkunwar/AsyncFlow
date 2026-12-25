import interLatin from "@fontsource-variable/inter/files/inter-latin-wght-normal.woff2?url";
import { Analytics } from "@vercel/analytics/react";
import type { ReactNode } from "react";
import { isRouteErrorResponse, Links, Meta, Outlet, Scripts, ScrollRestoration } from "react-router";
import type { Route } from "./+types/root";
import "./app.css";
import { buttonClass } from "./components/button";
import { SiteLayout } from "./components/site";
import { themeScript } from "./lib/theme";

export const links: Route.LinksFunction = () => [
  { rel: "icon", type: "image/svg+xml", href: "/asyncflow-logo.svg" },
  { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
  { rel: "preload", as: "font", type: "font/woff2", href: interLatin, crossOrigin: "anonymous" },
];

export function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#1e1f22" suppressHydrationWarning />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function Root() {
  return (
    <>
      <Outlet />
      <Analytics />
    </>
  );
}

/** Shown while the router works out a page that was not prerendered. */
export function HydrateFallback() {
  return (
    <p role="status" className="grid min-h-dvh place-items-center text-muted-foreground">
      Loading AsyncFlow…
    </p>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const missing = isRouteErrorResponse(error) && error.status === 404;
  return (
    <SiteLayout>
      <div className="mx-auto max-w-[1240px] px-4 py-24 sm:px-6">
        <h1 className="text-4xl font-bold tracking-tight">{missing ? "This page does not exist" : "Something broke on our side"}</h1>
        <p className="mt-4 max-w-[34rem] text-lg text-muted-foreground">
          {missing ? "The link may be old, or the address has a typo." : "Reload the page. If it keeps happening, tell us in the support server."}
        </p>
        <a href="/" className={`${buttonClass({ size: "lg" })} mt-8`}>
          Go to the home page
        </a>
      </div>
    </SiteLayout>
  );
}
