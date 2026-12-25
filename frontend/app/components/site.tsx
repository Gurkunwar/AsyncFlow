import type { ReactNode } from "react";
import { Link } from "react-router";
import { links } from "@/content/site";
import { useLoggedIn } from "@/lib/session";
import { buttonClass } from "./button";
import { Logo } from "./logo";
import { ThemeToggle } from "./ui/theme-toggle";

const quietLink = "text-sm text-muted-foreground transition-colors hover:text-foreground";

/** The frame around every public page. */
export function SiteLayout({ children }: { children: ReactNode }) {
  const loggedIn = useLoggedIn();
  return (
    <div className="min-h-dvh bg-background">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-primary focus:text-primary-foreground focus:px-4 focus:py-2"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-30 border-b border-border/60 bg-canvas/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1240px] items-center gap-6 px-4 sm:px-6">
          <Link to="/" aria-label="AsyncFlow home" className="mr-auto flex rounded-md">
            <Logo />
          </Link>
          <nav aria-label="Main" className="flex items-center gap-6">
            <Link to="/how-its-built" className={`${quietLink} hidden sm:block`}>
              How it’s built
            </Link>
            <a href={links.repo} className={`${quietLink} hidden sm:block`}>
              GitHub
            </a>
            <Link to={loggedIn ? "/dashboard" : "/login"} className={buttonClass({ variant: "secondary" })}>
              {loggedIn ? "Dashboard" : "Log in"}
            </Link>
          </nav>
          <ThemeToggle className="-mr-2 -ml-3" />
        </div>
      </header>
      <main id="main">{children}</main>
      <footer className="border-t border-border/60">
        <div className="mx-auto flex max-w-[1240px] flex-col gap-8 px-4 py-12 sm:px-6 md:flex-row md:items-end">
          <div className="mr-auto">
            <Logo />
            <p className="mt-3 text-sm text-muted-foreground">
              © <span suppressHydrationWarning>{new Date().getFullYear()}</span> AsyncFlow. Built to make work better, by{" "}
              <a href={links.author} className="text-foreground underline underline-offset-4">
                Gurkunwar Singh
              </a>
              .
            </p>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-3">
            <Link to="/how-its-built" className={quietLink}>
              How it’s built
            </Link>
            <a href={links.repo} className={quietLink}>
              GitHub
            </a>
            <a href={links.support} className={quietLink}>
              Support server
            </a>
            <a href={links.coffee} className={quietLink}>
              Buy me a coffee
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
