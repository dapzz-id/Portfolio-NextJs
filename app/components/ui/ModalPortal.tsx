"use client";

import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";

const emptySubscribe = () => () => {};
let activeModalCount = 0;

/**
 * Portals modal overlays directly into `document.body` so they escape any
 * parent stacking context (e.g. `relative z-10` content wrappers) and sit cleanly
 * above the fixed Navbar, while hiding the navbar and locking background scroll.
 */
export default function ModalPortal({ children }: { children: ReactNode }) {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  useEffect(() => {
    if (!isClient) return;

    activeModalCount += 1;
    if (activeModalCount === 1) {
      document.documentElement.dataset.modalOpen = "true";
      document.body.style.overflow = "hidden";
    }

    return () => {
      activeModalCount = Math.max(0, activeModalCount - 1);
      if (activeModalCount === 0) {
        delete document.documentElement.dataset.modalOpen;
        document.body.style.overflow = "";
      }
    };
  }, [isClient]);

  if (!isClient) return null;
  return createPortal(children, document.body);
}
