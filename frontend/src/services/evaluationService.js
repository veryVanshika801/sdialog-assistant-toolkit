import { apiRequest } from "./api";

export const evaluationService = {
  list: (conversationId = "") =>
    apiRequest(
      conversationId
        ? `/evaluations?conversation_id=${encodeURIComponent(conversationId)}`
        : "/evaluations"
    ),
  run: (payload) => apiRequest("/evaluations", { method: "POST", body: payload }),
};
