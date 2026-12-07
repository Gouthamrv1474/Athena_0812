"use client";

import * as React from "react";
import { LANDING_PERSONAS, type LandingPersonaId } from "@/lib/landing-config";

const STORAGE_KEY = "athena-landing-persona";

type LandingPersonaContextValue = {
  personaId: LandingPersonaId;
  setPersonaId: (id: LandingPersonaId) => void;
};

const LandingPersonaContext = React.createContext<LandingPersonaContextValue | null>(null);

export function LandingPersonaProvider({ children }: { children: React.ReactNode }) {
  const [personaId, setPersonaIdState] = React.useState<LandingPersonaId>("owner");

  React.useEffect(() => {
    const stored = sessionStorage.getItem(STORAGE_KEY);
    if (stored === "owner" || stored === "co-owner" || stored === "country") {
      setPersonaIdState(stored);
    }
  }, []);

  const setPersonaId = React.useCallback((id: LandingPersonaId) => {
    setPersonaIdState(id);
    sessionStorage.setItem(STORAGE_KEY, id);
  }, []);

  const value = React.useMemo(() => ({ personaId, setPersonaId }), [personaId, setPersonaId]);

  return <LandingPersonaContext.Provider value={value}>{children}</LandingPersonaContext.Provider>;
}

export function useLandingPersona() {
  const value = React.useContext(LandingPersonaContext);
  if (!value) {
    throw new Error("useLandingPersona must be used inside LandingPersonaProvider");
  }
  return { ...value, config: LANDING_PERSONAS[value.personaId] };
}
