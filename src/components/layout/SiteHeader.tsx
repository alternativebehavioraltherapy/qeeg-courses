import { Link, useRouterState } from "@tanstack/react-router";
import { ChevronDown, Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { site } from "@/data/site";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const navBefore = [
  { to: "/", label: "Home" },
  { to: "/courses", label: "Courses" },
  { to: "/clips", label: "Course Clips" },
  { to: "/about", label: "About" },
] as const;

const resourceLinks = [
  { to: "/resources", label: "Standards, tools, and references" },
  { to: "/resources/simulator", label: "Brainwave Simulator" },
] as const;

const navAfter = [{ to: "/contact", label: "Contact" }] as const;

function resourcesActive(pathname: string) {
  return pathname === "/resources" || pathname.startsWith("/resources/");
}

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [resourcesOpen, setResourcesOpen] = useState(false);
  const resourcesRef = useRef<HTMLDivElement>(null);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const onResources = resourcesActive(pathname);

  useEffect(() => {
    setOpen(false);
    setResourcesOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!resourcesOpen) return;
    const onPointer = (event: MouseEvent) => {
      if (!resourcesRef.current?.contains(event.target as Node)) {
        setResourcesOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setResourcesOpen(false);
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [resourcesOpen]);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-bg/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link
          to="/"
          className="flex items-center gap-2.5 text-ink no-underline"
          onClick={() => setOpen(false)}
        >
          <img
            src="/images/logo-qeeg-ink.png"
            alt="qEEG Courses"
            className="h-9 w-auto max-w-[9.5rem] object-contain object-left sm:h-10 sm:max-w-[11rem]"
          />
        </Link>

        <nav className="hidden items-center gap-6 lg:flex" aria-label="Primary">
          {navBefore.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                "text-sm font-medium text-muted no-underline transition-colors hover:text-ink",
                pathname === item.to && "text-ink",
              )}
            >
              {item.label}
            </Link>
          ))}
          <div
            ref={resourcesRef}
            className="relative"
            onMouseEnter={() => setResourcesOpen(true)}
            onMouseLeave={() => setResourcesOpen(false)}
          >
            <button
              type="button"
              className={cn(
                "inline-flex items-center gap-1 text-sm font-medium text-muted transition-colors hover:text-ink",
                onResources && "text-ink",
              )}
              aria-expanded={resourcesOpen}
              aria-haspopup="menu"
              onClick={() => setResourcesOpen((value) => !value)}
            >
              Resources
              <ChevronDown
                className={cn("size-4 transition-transform", resourcesOpen && "rotate-180")}
                aria-hidden="true"
              />
            </button>
            {resourcesOpen ? (
              <div className="absolute left-0 top-full z-50 pt-2">
                <div
                  role="menu"
                  className="w-72 rounded-md border border-border bg-surface p-1 shadow-border"
                >
                  {resourceLinks.map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      role="menuitem"
                      className={cn(
                        "block rounded-sm px-3 py-2.5 text-sm text-ink no-underline hover:bg-surface-2",
                        pathname === item.to && "bg-surface-2",
                      )}
                      onClick={() => setResourcesOpen(false)}
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
          {navAfter.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                "text-sm font-medium text-muted no-underline transition-colors hover:text-ink",
                pathname === item.to && "text-ink",
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Button asChild size="sm">
            <a href={site.sales.memberLoginUrl}>
              <span className="sm:hidden">My courses</span>
              <span className="hidden sm:inline">Take me to my courses</span>
            </a>
          </Button>
          <Button asChild variant="outline" size="sm" className="hidden md:inline-flex">
            <a href={site.sales.starterBundle} target="_blank" rel="noopener noreferrer">
              Early bundle
            </a>
          </Button>
          <button
            type="button"
            className="inline-flex size-11 items-center justify-center rounded-md text-ink lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen((v) => !v)}
          >
            <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {open ? (
        <div id="mobile-nav" className="border-t border-border bg-bg px-4 py-4 lg:hidden">
          <nav className="grid gap-1" aria-label="Mobile">
            {navBefore.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className={cn(
                  "flex min-h-11 items-center rounded-md px-3 text-base text-ink no-underline hover:bg-surface-2",
                  pathname === item.to && "bg-surface-2",
                )}
              >
                {item.label}
              </Link>
            ))}
            <p className="px-3 pb-1 pt-3 text-xs font-medium uppercase tracking-[0.16em] text-muted">
              Resources
            </p>
            {resourceLinks.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className={cn(
                  "flex min-h-11 items-center rounded-md px-3 text-base text-ink no-underline hover:bg-surface-2",
                  pathname === item.to && "bg-surface-2",
                )}
              >
                {item.label}
              </Link>
            ))}
            {navAfter.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className={cn(
                  "flex min-h-11 items-center rounded-md px-3 text-base text-ink no-underline hover:bg-surface-2",
                  pathname === item.to && "bg-surface-2",
                )}
              >
                {item.label}
              </Link>
            ))}
            <a
              href={site.sales.memberLoginUrl}
              className="mt-2 flex min-h-11 items-center justify-center rounded-md bg-accent px-3 font-medium text-accent-fg no-underline"
            >
              Take me to my courses
            </a>
            <a
              href={site.sales.starterBundle}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-11 items-center justify-center rounded-md border border-border-strong px-3 font-medium text-ink no-underline"
            >
              Early bundle
            </a>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
