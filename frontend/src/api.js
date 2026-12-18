
const API_URL = "http://127.0.0.1:8000";

export async function getAgents() {
  const response = await fetch(`${API_URL}/agents`);

  if (!response.ok) {
    throw new Error("Could not fetch agents");
  }

  return await response.json();
}

export async function createAgent(agentData) {
  const response = await fetch(`${API_URL}/agents`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(agentData),
  });

  if (!response.ok) {
    throw new Error("Could not create agent");
  }

  return await response.json();
}

export async function deleteAgent(agentId) {
  const response = await fetch(`${API_URL}/agents/${agentId}`, {
    method: "DELETE",
  });

  if (!response.ok) {
    throw new Error("Could not delete agent");
  }

  return true;
}
