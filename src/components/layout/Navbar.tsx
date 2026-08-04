"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useTheme } from "next-themes";
import { useState, useSyncExternalStore } from "react";
import { Menu, X } from "lucide-react";
import { navLinks, siteConfig } from "@/lib/site";

/* ── Animated Sun / Moon icon ─────────────────────────────────────────────── */
function ThemeIcon({ isDark }: { isDark: boolean }) {
  return (
    <span
      className="relative flex items-center justify-center w-5 h-5 transition-transform duration-500"
      style={{ transform: isDark ? "rotate(0deg)" : "rotate(180deg)" }}
      aria-hidden
    >
      {isDark ? (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="w-4 h-4"
        >
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
        </svg>
      ) : (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="w-4 h-4"
        >
          <circle cx="12" cy="12" r="5" />
          <line x1="12" y1="1" x2="12" y2="3" />
          <line x1="12" y1="21" x2="12" y2="23" />
          <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
          <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
          <line x1="1" y1="12" x2="3" y2="12" />
          <line x1="21" y1="12" x2="23" y2="12" />
          <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
          <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
        </svg>
      )}
    </span>
  );
}

/* ── Navbar ───────────────────────────────────────────────────────────────── */
export function Navbar() {
  const { theme, setTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const isDark = mounted ? theme === "dark" : false;

  function toggleTheme() {
    setTheme(isDark ? "light" : "dark");
  }

  function closeMobile() {
    setMobileOpen(false);
  }

  return (
    <header className="fixed top-0 left-0 w-full z-50 border-b border-border/70 bg-background/82 backdrop-blur-xl transition-colors duration-300">
      <div className="section-content h-16 flex items-center justify-between gap-4">
        <Link
          href="/"
          className="font-mono text-lg font-semibold tracking-tighter text-foreground hover:text-accent transition-colors duration-200 shrink-0"
        >
          &lt;{siteConfig.name}/&gt;
        </Link>

        <nav className="hidden md:flex items-center gap-6">
          {navLinks.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors duration-200 quiet-link"
            >
              {label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <Button
            asChild
            variant="outline"
            size="sm"
            className="hidden md:inline-flex rounded-full bg-card/70 border-border/80 hover:border-accent/50 transition-colors"
          >
            <a href={siteConfig.resumeUrl} target="_blank" rel="noopener noreferrer">
              View Resume
            </a>
          </Button>

          <Button asChild size="sm" className="hidden sm:inline-flex rounded-full">
            <Link href="#contact">Get In Touch</Link>
          </Button>

          <button
            onClick={toggleTheme}
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            className="relative flex items-center justify-center w-9 h-9 rounded-full border border-border/70 bg-background/72 backdrop-blur text-muted-foreground hover:text-foreground hover:border-accent/50 hover:bg-accent/10 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {mounted && <ThemeIcon isDark={isDark} />}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            className="md:hidden flex items-center justify-center w-9 h-9 rounded-full border border-border/70 bg-background/72 backdrop-blur text-muted-foreground hover:text-foreground hover:border-accent/50 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-border/70 bg-background/95 backdrop-blur-xl">
          <nav className="section-content py-4 flex flex-col gap-1">
            {navLinks.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                onClick={closeMobile}
                className="px-3 py-2.5 rounded-lg text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-card/60 transition-colors"
              >
                {label}
              </Link>
            ))}
            <div className="flex flex-col gap-2 pt-3 mt-2 border-t border-border/70">
              <Button
                asChild
                variant="outline"
                className="rounded-full bg-card/70 border-border/80 w-full"
              >
                <a
                  href={siteConfig.resumeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={closeMobile}
                >
                  View Resume
                </a>
              </Button>
              <Button asChild className="rounded-full w-full">
                <Link href="#contact" onClick={closeMobile}>
                  Get In Touch
                </Link>
              </Button>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
