import { apiRequest } from "./api";

export const simulationService = {
  list: () => apiRequest("/simulations"),
  run: (payload) => apiRequest("/simulations", { method: "POST", body: payload }),
};
