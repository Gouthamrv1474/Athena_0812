// Project profile. The SMEs asked us not to use the term "archetype" (query Q2): a project is described by its
// CCO Platform (Biosimilars, GLP-1, Generics and AI, where Generics and AI follow the same process) and its
// Product Source (In-house or BD). The four profile sheets in the SME workbook (Bio, GLP-1, In-house Gx,
// Cross-regional BD) are still blank, but the mechanism for "what differs" is wired end to end.

export type PlatformId = "biosimilars" | "glp1" | "generics-ai";
export type SourceId = "in-house" | "bd";

export const PLATFORMS: { id: PlatformId; label: string }[] = [
  { id: "biosimilars", label: "Biosimilars" },
  { id: "glp1", label: "GLP-1" },
  { id: "generics-ai", label: "Generics and AI" },
];

export const SOURCES: { id: SourceId; label: string }[] = [
  { id: "in-house", label: "In-house" },
  { id: "bd", label: "BD" },
];

export type Profile = { platform: PlatformId; source: SourceId };

export const platformLabel = (id: PlatformId) => PLATFORMS.find((p) => p.id === id)?.label ?? id;
export const sourceLabel = (id: SourceId) => SOURCES.find((s) => s.id === id)?.label ?? id;
export const profileLabel = (p: Profile) => `${platformLabel(p.platform)} · ${sourceLabel(p.source)}`;

/** One row of a profile sheet: what differs for this platform or source at a given step. */
export type ProfileOverride = {
  stepId: string;
  differs: string;
  roleChange?: string;
  regionCountryInvolvement?: string;
  ruleOrException?: string;
  raisedBy?: string;
  status?: string;
};

export const PROFILE_OVERRIDES: Record<PlatformId | SourceId, ProfileOverride[]> = {
  biosimilars: [],
  glp1: [],
  "generics-ai": [],
  "in-house": [],
  bd: [],
};

export function overrideFor(p: Profile, stepId: string) {
  return [...PROFILE_OVERRIDES[p.platform], ...PROFILE_OVERRIDES[p.source]].find((o) => o.stepId === stepId);
}

export function overrideCount(p: Profile) {
  return PROFILE_OVERRIDES[p.platform].length + PROFILE_OVERRIDES[p.source].length;
}
