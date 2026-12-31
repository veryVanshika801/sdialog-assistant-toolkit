import { apiRequest } from "./api";

export const conversationService = {
  list: () => apiRequest("/conversations"),
  get: (id) => apiRequest(`/conversations/${encodeURIComponent(id)}`),
  remove: (id) => apiRequest(`/conversations/${encodeURIComponent(id)}`, { method: "DELETE" }),
  exportContent: (id, format = "json") =>
    apiRequest(`/conversations/${encodeURIComponent(id)}/export?format=${format}`, {
      rawText: true,
    }),
  exportUrl: (id, format = "json") =>
    `/api/conversations/${encodeURIComponent(id)}/export?format=${format}`,
};
