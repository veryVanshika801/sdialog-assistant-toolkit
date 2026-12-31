import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { agentService } from "../services/agentService";
import { getHealth } from "../services/api";
import { useAuth } from "./AuthContext";

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const { isAuthenticated, user } = useAuth();
  const [health, setHealth] = useState(null);
  const [agents, setAgents] = useState([]);
  const [personas, setPersonas] = useState([]);
  const [sourceMode, setSourceMode] = useState("demo");
  const [bootError, setBootError] = useState(null);
  const [loading, setLoading] = useState(false);

  const refreshHealth = useCallback(async () => {
    try {
      const healthRes = await getHealth();
      setHealth(healthRes);
    } catch {
      // Leave previous health snapshot intact
    }
  }, []);

  const refreshAll = useCallback(async () => {
    if (!isAuthenticated) {
      setAgents([]);
      setPersonas([]);
      setBootError(null);
      setLoading(false);
      await refreshHealth();
      return;
    }
    setLoading(true);
    setBootError(null);
    try {
      const [healthRes, agentsRes, personasRes] = await Promise.all([
        getHealth(),
        agentService.listAgents(),
        agentService.listPersonas(),
      ]);
      setHealth(healthRes);
      setAgents(agentsRes.items || []);
      setPersonas(personasRes.items || []);
      setSourceMode(agentsRes.source_mode || "demo");
    } catch (err) {
      setBootError(err?.message || "Failed to load SDialog Studio state.");
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, refreshHealth]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll, user?.id]);

  return (
    <AppContext.Provider
      value={{
        health,
        agents,
        personas,
        sourceMode,
        loading,
        bootError,
        refreshAll,
        refreshHealth,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useAppContext must be used inside AppProvider");
  return ctx;
}
