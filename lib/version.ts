"use client";

import { useSyncExternalStore } from "react";

/** "classic" = the original scrolling page; "drive" = the Systems City experience. */
export type SiteVersion = "classic" | "drive";

export const VERSION_STORAGE_KEY = "site-version";

/** Runs in <head> before first paint so the saved version never flashes. Classic is the default. */
export const versionInitScript = `(function(){try{if(localStorage.getItem("${VERSION_STORAGE_KEY}")==="drive"){document.documentElement.setAttribute("data-version","drive")}}catch(e){}})()`;

function readVersion(): SiteVersion {
  return document.documentElement.getAttribute("data-version") === "drive" ? "drive" : "classic";
}

function subscribe(callback: () => void) {
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-version"] });
  return () => observer.disconnect();
}

/** Server render and hydration always see "classic"; the client switches right after. */
export function useSiteVersion(): SiteVersion {
  return useSyncExternalStore(subscribe, readVersion, () => "classic");
}

export function setSiteVersion(next: SiteVersion) {
  const root = document.documentElement;
  if (next === "drive") root.setAttribute("data-version", "drive");
  else root.removeAttribute("data-version");
  try {
    localStorage.setItem(VERSION_STORAGE_KEY, next);
  } catch {
    /* storage unavailable — version still applies for this visit */
  }
}
