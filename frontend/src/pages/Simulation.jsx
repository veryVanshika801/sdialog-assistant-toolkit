import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import ConversationPanel from "../components/ConversationPanel";
import ErrorState from "../components/ErrorState";
import SimulationControls from "../components/SimulationControls";
import { useAppContext } from "../context/AppContext";
import { useSimulation } from "../hooks/useSimulation";
import { validateSimulationForm } from "../utils/validators";

const DEFAULT_VALUES = {
  title: "Billing Refund Verification Run",
  agent_a_id: "",
  agent_b_id: "",
  objective: "Verify customer account ID before refunding",
  orchestration: "SimpleReflexOrchestrator",
  context_location: "Web chat",
  context_environment: "Customer support portal",
  context_circumstances: "Customer requests refund for a duplicate $29.99 charge",
  max_turns: 6,
  seed: 13,
  mode: "auto",
};

export default function Simulation() {
  const { agents } = useAppContext();
  const { result, running, error, run, reset } = useSimulation();
  const [values, setValues] = useState(DEFAULT_VALUES);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (agents.length >= 2 && !values.agent_a_id && !values.agent_b_id) {
      setValues((prev) => ({
        ...prev,
        agent_a_id: agents[1]?.id || agents[0].id,
        agent_b_id: agents[0].id,
      }));
    }
  }, [agents, values.agent_a_id, values.agent_b_id]);

  const handleChange = (field, value) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validation = validateSimulationForm(values);
    if (Object.keys(validation).length) {
      setErrors(validation);
      return;
    }
    await run({
      ...values,
      max_turns: Number(values.max_turns),
      seed: values.seed === "" ? null : Number(values.seed),
    });
  };

  const handleReset = () => {
    setValues({
      ...DEFAULT_VALUES,
      agent_a_id: agents[1]?.id || agents[0]?.id || "",
      agent_b_id: agents[0]?.id || "",
    });
    setErrors({});
    reset();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink">Simulation</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Choose your agents and let them have a conversation.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-4">
          <SimulationControls
            values={values}
            errors={errors}
            agents={agents}
            running={running}
            onChange={handleChange}
            onSubmit={handleSubmit}
            onReset={handleReset}
          />
          {error ? <ErrorState message={error} /> : null}
        </div>

        <div className="lg:col-span-7">
          {result ? (
            <div className="space-y-4">
              <ConversationPanel conversation={result} />
              <div className="flex flex-wrap items-center gap-3">
                <Link to="/app/evaluation" className="btn-primary">
                  Evaluate This Conversation
                </Link>
                <Link to="/app/conversations" className="btn-secondary">
                  View Saved Conversations
                </Link>
              </div>
            </div>
          ) : (
            <div className="studio-card overflow-hidden">
              <img
                src="/assets/simulation_blocks_banner.jpg"
                alt="Two abstract conversational agents exchanging structured speech blocks across a blueprint grid"
                referrerPolicy="no-referrer"
                className="aspect-[4/3] w-full object-cover border-b border-hairline"
              />
              <div className="p-6">
                <h3 className="font-display text-base font-semibold text-ink">
                  Ready to start a conversation
                </h3>
                <p className="mt-1 text-sm text-ink-muted">
                  Choose <span className="font-medium text-ink">Auto</span> or{" "}
                  <span className="font-medium text-ink">Demo Mode</span> to run a clearly labelled
                  sample conversation, or select{" "}
                  <span className="font-medium text-ink">SDialog Live</span> when the live Python
                  SDialog engine is connected.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
