"use client";

import { useEffect } from "react";

const QUESTION = "You have changes that are not saved. Leave this page without saving them?";

/** Asked by buttons that leave the page (Cancel). */
export const confirmLeave = (unsaved: boolean) => !unsaved || window.confirm(QUESTION);

type NavEvent = Event & { navigationType?: string };

/** While `on`, asks before the page is left: closing the tab, a link in the admin, or the Back button. */
export function useUnsaved(on: boolean) {
  useEffect(() => {
    if (!on) return;
    const closing = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    // Links inside the admin change the page without closing it, so "beforeunload" never fires for them.
    const click = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      const to = new URL(a.href, window.location.href);
      if (to.origin !== window.location.origin || (to.pathname === window.location.pathname && to.search === window.location.search)) return;
      if (!window.confirm(QUESTION)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    const nav = (window as Window & { navigation?: EventTarget }).navigation;
    const back = (e: NavEvent) => {
      if (e.navigationType === "traverse" && e.cancelable && !window.confirm(QUESTION)) e.preventDefault();
    };
    window.addEventListener("beforeunload", closing);
    window.addEventListener("click", click, true);
    nav?.addEventListener("navigate", back);
    return () => {
      window.removeEventListener("beforeunload", closing);
      window.removeEventListener("click", click, true);
      nav?.removeEventListener("navigate", back);
    };
  }, [on]);
}
