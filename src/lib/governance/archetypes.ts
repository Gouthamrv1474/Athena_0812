// Archetype overlay. The SME workbook has four sheets (Bio, GLP-1, In-house Gx, Cross-regional BD) for
// "differences from the global skeleton", all still blank. The mechanism is wired up end to end so that
// filling a row here shows up on the step detail and the journey; until then every archetype follows
// the skeleton. Archetype names are themselves an open query (Q2).

export type ArchetypeId = "bio" | "glp1" | "inhouse-gx" | "cross-regional-bd";

export const ARCHETYPES: { id: ArchetypeId; label: string }[] = [
  { id: "bio", label: "Bio" },
  { id: "glp1", label: "GLP-1" },
  { id: "inhouse-gx", label: "In-house Gx" },
  { id: "cross-regional-bd", label: "Cross-regional BD" },
];

export function archetypeLabel(id: ArchetypeId) {
  return ARCHETYPES.find((a) => a.id === id)?.label ?? id;
}

/** One row of an archetype sheet: what differs for this archetype at a given skeleton step. */
export type ArchetypeOverride = {
  stepId: string;
  differs: string;
  roleChange?: string;
  regionCountryInvolvement?: string;
  ruleOrException?: string;
  raisedBy?: string;
  status?: string;
};

export const ARCHETYPE_OVERRIDES: Record<ArchetypeId, ArchetypeOverride[]> = {
  bio: [],
  glp1: [],
  "inhouse-gx": [],
  "cross-regional-bd": [],
};

export function overrideFor(archetype: ArchetypeId, stepId: string) {
  return ARCHETYPE_OVERRIDES[archetype].find((o) => o.stepId === stepId);
}

export function overrideCount(archetype: ArchetypeId) {
  return ARCHETYPE_OVERRIDES[archetype].length;
}
