import { apiRequest } from "./api";

export const agentService = {
  listAgents: () => apiRequest("/agents"),
  createAgent: (payload) => apiRequest("/agents", { method: "POST", body: payload }),
  updateAgent: (id, payload) =>
    apiRequest(`/agents/${encodeURIComponent(id)}`, { method: "PUT", body: payload }),
  deleteAgent: (id) =>
    apiRequest(`/agents/${encodeURIComponent(id)}`, { method: "DELETE" }),

  listPersonas: () => apiRequest("/personas"),
  createPersona: (payload) => apiRequest("/personas", { method: "POST", body: payload }),
  updatePersona: (id, payload) =>
    apiRequest(`/personas/${encodeURIComponent(id)}`, { method: "PUT", body: payload }),
  deletePersona: (id) =>
    apiRequest(`/personas/${encodeURIComponent(id)}`, { method: "DELETE" }),
};
