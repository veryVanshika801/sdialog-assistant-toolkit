import { config } from "../config.js";

/**
 * HTTP bridge to the Python FastAPI integration service (`python_service/app.py`).
 * Never fabricates a successful live response when the Python service is unreachable.
 */
const EXPECTED_SERVICE = "sdialog-studio-python";

export async function probePythonService() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), Math.min(config.pythonTimeoutMs, 2000));
  try {
    const response = await fetch(`${config.pythonServiceUrl}/health`, {
      method: "GET",
      signal: controller.signal,
    });
    if (!response.ok) {
      return {
        reachable: false,
        url: config.pythonServiceUrl,
        error: `HTTP ${response.status}`,
        sdialog: null,
      };
    }
    const data = await response.json();
    if (data?.service !== EXPECTED_SERVICE) {
      return {
        reachable: false,
        url: config.pythonServiceUrl,
        error: "Port responds with a non-SDialog service",
        sdialog: null,
      };
    }
    return {
      reachable: true,
      url: config.pythonServiceUrl,
      error: null,
      demo_mode: Boolean(data.demo_mode),
      sdialog: data.sdialog || null,
    };
  } catch (err) {
    return {
      reachable: false,
      url: config.pythonServiceUrl,
      error: err.name === "AbortError" ? "Connection timed out" : err.message || "Service unreachable",
      sdialog: null,
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function callPythonService(endpoint, { method = "GET", body = undefined } = {}) {
  const probe = await probePythonService();
  if (!probe.reachable) {
    const bridgeErr = new Error(
      `Python integration service unavailable at ${config.pythonServiceUrl}: ${probe.error}`
    );
    bridgeErr.status = 503;
    bridgeErr.unavailable = true;
    throw bridgeErr;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), config.pythonTimeoutMs);
  try {
    const response = await fetch(`${config.pythonServiceUrl}${endpoint}`, {
      method,
      headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    const text = await response.text();
    let parsed = null;
    try {
      parsed = text ? JSON.parse(text) : null;
    } catch {
      parsed = text;
    }
    if (!response.ok) {
      const err = new Error(parsed?.detail || parsed?.error || `Python service returned HTTP ${response.status}`);
      err.status = response.status;
      err.fromPython = true;
      throw err;
    }
    return parsed;
  } catch (err) {
    if (err.fromPython) throw err;
    const bridgeErr = new Error(
      err.name === "AbortError"
        ? `Python integration service timed out at ${config.pythonServiceUrl}`
        : `Python integration service unavailable at ${config.pythonServiceUrl}: ${err.message}`
    );
    bridgeErr.status = 503;
    bridgeErr.unavailable = true;
    throw bridgeErr;
  } finally {
    clearTimeout(timeout);
  }
}
