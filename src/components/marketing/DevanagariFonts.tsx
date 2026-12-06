"use client";

import { useEffect } from "react";

// Marketing pages hold the Devanagari font files (about 230 KB) back until the page has loaded, so the first
// screen only waits for the small Latin files. This turns them on: html.nm-deva-ready (src/app/globals.css).
export default function DevanagariFonts() {
  useEffect(() => {
    let idle = 0;
    const ready = () => document.documentElement.classList.add("nm-deva-ready");
    // After load, at the first idle moment (at most a second later), so the first paint never waits for them.
    const afterLoad = () => {
      idle = window.requestIdleCallback ? window.requestIdleCallback(ready, { timeout: 1000 }) : window.setTimeout(ready, 200);
    };
    if (document.readyState === "complete") afterLoad();
    else window.addEventListener("load", afterLoad, { once: true });
    return () => {
      window.removeEventListener("load", afterLoad);
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
    };
  }, []);
  return null;
}
