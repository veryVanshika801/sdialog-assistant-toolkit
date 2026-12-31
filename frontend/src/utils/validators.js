export function validateAgentForm(values) {
  const errors = {};
  if (!values.name?.trim()) errors.name = "Agent name is required.";
  if (!values.model_name?.trim()) errors.model_name = "Model identifier is required.";
  const temp = Number(values.temperature);
  if (Number.isNaN(temp) || temp < 0 || temp > 2) {
    errors.temperature = "Temperature must be between 0 and 2.";
  }
  const tokens = Number(values.max_tokens);
  if (!Number.isInteger(tokens) || tokens < 16 || tokens > 32768) {
    errors.max_tokens = "Max tokens must be an integer between 16 and 32768.";
  }
  return errors;
}

export function validatePersonaForm(values) {
  const errors = {};
  if (!values.name?.trim()) errors.name = "Persona name is required.";
  if (!values.role?.trim()) errors.role = "Role is required.";
  if (values.age !== "" && values.age !== undefined && values.age !== null) {
    const age = Number(values.age);
    if (!Number.isInteger(age) || age < 0 || age > 130) {
      errors.age = "Age must be a whole number between 0 and 130.";
    }
  }
  return errors;
}

export function validateSimulationForm(values) {
  const errors = {};
  if (!values.title?.trim()) errors.title = "Simulation title is required.";
  if (!values.agent_a_id) errors.agent_a_id = "Select Agent A.";
  if (!values.agent_b_id) errors.agent_b_id = "Select Agent B.";
  if (values.agent_a_id && values.agent_b_id && values.agent_a_id === values.agent_b_id) {
    errors.agent_b_id = "Agent B must be different from Agent A.";
  }
  const turns = Number(values.max_turns);
  if (!Number.isInteger(turns) || turns < 2 || turns > 30) {
    errors.max_turns = "Max turns must be between 2 and 30.";
  }
  return errors;
}
