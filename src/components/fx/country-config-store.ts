"use client";

import { useSyncExternalStore } from "react";
import { SEED, type CountryConfigs } from "@/lib/country-config";

/** Country defaults edited by the CoE, shared with every forecast. Browser storage until the Sanity pull exists. */
const STORAGE = "athena-country-config-v1";
let state: CountryConfigs = SEED;
let loaded = false;
const listeners = new Set<() => void>();

export function setCountryConfigs(next: CountryConfigs) {
  state = next;
  try { localStorage.setItem(STORAGE, JSON.stringify(next)); } catch { /* storage blocked: keep in memory */ }
  listeners.forEach((l) => l());
}

export function useCountryConfigs(): CountryConfigs {
  return useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => { listeners.delete(cb); }; },
    () => {
      if (!loaded && typeof window !== "undefined") {
        loaded = true;
        try { const raw = localStorage.getItem(STORAGE); if (raw) state = JSON.parse(raw) as CountryConfigs; } catch { /* corrupt: keep seed */ }
      }
      return state;
    },
    () => SEED,
  );
}
