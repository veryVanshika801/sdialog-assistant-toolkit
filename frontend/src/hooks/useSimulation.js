import { useCallback, useState } from "react";
import { simulationService } from "../services/simulationService";

export function useSimulation() {
  const [result, setResult] = useState(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState(null);

  const run = useCallback(async (payload) => {
    setRunning(true);
    setError(null);
    try {
      const response = await simulationService.run(payload);
      setResult(response.item);
      return response.item;
    } catch (err) {
      setError(err?.message || "Simulation request failed.");
      return null;
    } finally {
      setRunning(false);
    }
  }, []);

  const reset = useCallback(() => {
    setResult(null);
    setError(null);
  }, []);

  return { result, running, error, run, reset };
}
