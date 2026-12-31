"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

export default function TrinetraTransition() {
  const router = useRouter();
  const pathname = usePathname();

  const [visible, setVisible] = useState(false);

  const pendingPath = useRef<string | null>(null);
  const navigationTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const routeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const previousPath = useRef(pathname);

  // Intercept internal page-to-page links.
  useEffect(() => {
    function handleNavigation(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target;
      if (!(target instanceof Element)) return;

      const anchor = target.closest("a");
      if (!anchor || anchor.hasAttribute("download")) return;
      if (anchor.target && anchor.target !== "_self") return;

      const destination = new URL(anchor.href, window.location.href);

      if (destination.origin !== window.location.origin) return;

      // Do not animate same-page section links.
      if (destination.pathname === window.location.pathname) return;

      // Prevent multiple navigation timers.
      if (navigationTimer.current) return;

      event.preventDefault();

      setVisible(true);
      pendingPath.current = destination.pathname;

      navigationTimer.current = setTimeout(() => {
        router.push(
          destination.pathname + destination.search + destination.hash
        );

        navigationTimer.current = null;
      }, 5000);
    }

    document.addEventListener("click", handleNavigation);

    return () => {
      document.removeEventListener("click", handleNavigation);

      if (navigationTimer.current) {
        clearTimeout(navigationTimer.current);
      }

      if (routeTimer.current) {
        clearTimeout(routeTimer.current);
      }
    };
  }, [router]);

  // Also support browser Back/Forward and programmatic route changes.
  useEffect(() => {
    if (previousPath.current === pathname) return;

    previousPath.current = pathname;

    if (pendingPath.current === pathname) {
      pendingPath.current = null;
      setVisible(false);
      return;
    }

    setVisible(true);

    if (routeTimer.current) {
      clearTimeout(routeTimer.current);
    }

    routeTimer.current = setTimeout(() => {
      setVisible(false);
      routeTimer.current = null;
    }, 5000);
  }, [pathname]);

  if (!visible) return null;

  return (
    <div
      className="trinetra-transition-screen"
      role="status"
      aria-live="polite"
      aria-label="Loading the next TRINETRA page"
    >
      <div className="trinetra-loader">
        <svg
          className="trinetra-loader-arcs"
          viewBox="0 0 180 180"
          aria-hidden="true"
        >
          <path
            className="trinetra-arc trinetra-arc-blue"
            d="M 24 90 A 66 66 0 0 1 156 90"
          />
          <path
            className="trinetra-arc trinetra-arc-green"
            d="M 156 90 A 66 66 0 0 1 24 90"
          />
        </svg>

        <div className="trinetra-loader-logo">
          <img
            src="/brand/trinetra-logo.png"
            alt="TRINETRA Healthcare Intelligence"
          />
        </div>
      </div>
<div className="trinetra-loader-progress">
        <span />
      </div>
    </div>
  );
}
