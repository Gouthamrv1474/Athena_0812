"use client";

import { useSearchParams } from "next/navigation";
import { canEditCatalog, toSetupRole } from "@/lib/forecast-rules";

/** Role from the ?role= query (see chrome.tsx TODO: later the signed-in user) and whether it may add / rename. */
export function useCatalogRole() {
  const role = toSetupRole(useSearchParams().get("role"));
  return { role, canEdit: canEditCatalog(role) };
}
