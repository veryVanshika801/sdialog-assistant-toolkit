import { apiRequest } from "./api";

export const settingsService = {
  get: () => apiRequest("/settings"),
  update: (payload) => apiRequest("/settings", { method: "PUT", body: payload }),
};
