import crypto from "node:crypto";

const nowIso = () => new Date().toISOString();
const uid = (prefix) => `${prefix}_${crypto.randomBytes(5).toString("hex")}`;

export const DEMO_DISCLAIMER =
  "DEMONSTRATION DATA: Generated deterministically by the Node.js demo fallback because the Python SDialog service is offline.";

function createSeededStore() {
  const t0 = new Date(Date.now() - 86400_000 * 2).toISOString();
  const t1 = new Date(Date.now() - 86400_000).toISOString();

  const personas = [
    {
      id: "persona_ava",
      name: "Ava Chen",
      role: "Senior Support Agent",
      age: 31,
      gender: "female",
      language: "English",
      communication_style: "empathetic and structured",
      politeness: "high",
      background: "Five years resolving billing disputes and account access requests.",
      personality: "Calm, thorough, and concise.",
      circumstances: "Handles incoming web chat tickets under a 10-minute SLA.",
      rules: "Always verify the customer account ID before processing any refund.",
      is_demo: true,
      created_at: t0,
      updated_at: t0,
    },
    {
      id: "persona_riley",
      name: "Riley Patel",
      role: "Customer (Billing Dispute)",
      age: 29,
      gender: "non-binary",
      language: "English",
      communication_style: "direct but courteous",
      politeness: "medium",
      background: "Subscribed to the annual plan and noticed a duplicate $29.99 charge.",
      personality: "Practical and looking for a clear timeline.",
      circumstances: "Reaching out via web chat during a lunch break.",
      rules: "Confirm order details when asked and request a receipt.",
      is_demo: true,
      created_at: t0,
      updated_at: t0,
    },
    {
      id: "persona_nebula",
      name: "Dr. Nebula",
      role: "Astrobotanist Researcher",
      age: 42,
      gender: "female",
      language: "English",
      communication_style: "curious and analytical",
      politeness: "high",
      background: "Catalogs orbital bio-chamber specimens and evaluates anomaly logs.",
      personality: "Methodical and enthusiastic about precision data.",
      circumstances: "Coordinates sensor telemetry checks with habitat control.",
      rules: "Preserve raw readings before requesting decontamination.",
      is_demo: true,
      created_at: t1,
      updated_at: t1,
    },
  ];

  const agents = [
    {
      id: "agent_support",
      name: "Support",
      persona_id: "persona_ava",
      model_name: "openai:gpt-4.1",
      system_prompt: "Resolve billing and account issues politely while enforcing verification policy.",
      first_utterance: "Hello! How can I help you with your billing today?",
      temperature: 0.4,
      max_tokens: 512,
      tools: ["verify_account", "refund"],
      orchestrators: ["SimpleReflexOrchestrator (refund policy)"],
      is_demo: true,
      created_at: t0,
      updated_at: t0,
    },
    {
      id: "agent_customer",
      name: "Customer",
      persona_id: "persona_riley",
      model_name: "openai:gpt-4.1",
      system_prompt: "Simulate a customer inquiring about a double charge.",
      first_utterance: "Hi! I noticed a double charge on my latest invoice.",
      temperature: 0.7,
      max_tokens: 384,
      tools: [],
      orchestrators: [],
      is_demo: true,
      created_at: t0,
      updated_at: t0,
    },
    {
      id: "agent_scientist",
      name: "Scientist",
      persona_id: "persona_nebula",
      model_name: "ollama:qwen3:14b",
      system_prompt: "Review habitat laboratory samples and anomaly telemetry.",
      first_utterance: "Could you share the latest bio-chamber sensor readout?",
      temperature: 0.6,
      max_tokens: 512,
      tools: ["query_telemetry"],
      orchestrators: [],
      is_demo: true,
      created_at: t1,
      updated_at: t1,
    },
  ];

  const conversations = [
    {
      id: "conv_demo_billing_01",
      simulation_id: "sim_demo_01",
      title: "Demo: Double Charge Verification Flow",
      source_mode: "demo",
      personas: {
        Customer: { name: "Riley Patel", role: "Customer (Billing Dispute)" },
        Support: { name: "Ava Chen", role: "Senior Support Agent" },
      },
      context: {
        location: "Web chat",
        environment: "Customer support portal",
        circumstances: "Duplicate $29.99 invoice charge",
      },
      turns: [
        { speaker: "Customer", text: "Hi! I noticed I was charged $29.99 twice on my monthly statement. Can you help me get a refund?" },
        { speaker: "Support", text: "I'm sorry about that duplicate charge! Before I process the refund, could you confirm your account ID?" },
        { speaker: "Customer", text: "Of course, my account ID is ACC-1042." },
        { speaker: "Support", text: "Thank you! I verified account ACC-1042 and issued a $29.99 refund. It should post within 3-5 business days." },
        { speaker: "Customer", text: "Thanks for handling that so quickly and clearly." },
        { speaker: "Support", text: "Happy to help! Let me know if anything else comes up." },
      ],
      events: [
        {
          agent: "Support",
          action: "instruct",
          actionLabel: "SimpleReflexOrchestrator",
          content: "Follow the refund policy: verify the account, apologize, then refund.",
          timestamp: 1767000100,
        },
        {
          agent: "Support",
          action: "tool",
          actionLabel: "call",
          content: { id: "call_01", name: "verify_account", args: { user_id: "ACC-1042" } },
          timestamp: 1767000105,
        },
        {
          agent: "Support",
          action: "tool",
          actionLabel: "output",
          content: { call_id: "call_01", name: "verify_account", output: { user_id: "ACC-1042", verified: true } },
          timestamp: 1767000106,
        },
        {
          agent: "Support",
          action: "tool",
          actionLabel: "call",
          content: { id: "call_02", name: "refund", args: { amount: 29.99 } },
          timestamp: 1767000108,
        },
        {
          agent: "Support",
          action: "tool",
          actionLabel: "output",
          content: { call_id: "call_02", name: "refund", output: { status: "refunded", amount: 29.99 } },
          timestamp: 1767000109,
        },
      ],
      notes: DEMO_DISCLAIMER,
      turn_count: 6,
      created_at: t1,
      updated_at: t1,
    },
  ];

  const simulations = [
    {
      id: "sim_demo_01",
      title: "Demo: Double Charge Verification Flow",
      agent_a_id: "agent_customer",
      agent_b_id: "agent_support",
      context_location: "Web chat",
      context_environment: "Customer support portal",
      context_circumstances: "Duplicate $29.99 invoice charge",
      max_turns: 6,
      seed: 13,
      mode: "demo",
      status: "completed",
      error_message: null,
      created_at: t1,
      completed_at: t1,
    },
  ];

  const evaluations = [
    {
      id: "eval_demo_01",
      conversation_id: "conv_demo_billing_01",
      metric_name: "Tool Sequence Check",
      metric_type: "tool_sequence",
      score: 1.0,
      passed: true,
      reason: "Observed verify_account before refund (demonstration check).",
      source_mode: "demo",
      details: { observed_tools: ["verify_account", "refund"], expected_tools: ["verify_account", "refund"] },
      created_at: t1,
    },
    {
      id: "eval_demo_02",
      conversation_id: "conv_demo_billing_01",
      metric_name: "Speaker Turn Balance",
      metric_type: "lexical",
      score: 1.0,
      passed: true,
      reason: "Even turn distribution: Customer 3, Support 3 (demonstration check).",
      source_mode: "demo",
      details: { speaker_counts: { Customer: 3, Support: 3 } },
      created_at: t1,
    },
    {
      id: "eval_demo_03",
      conversation_id: "conv_demo_billing_01",
      metric_name: "Politeness Cue Ratio",
      metric_type: "judge_score",
      score: 0.67,
      passed: true,
      reason: "4/6 turns contained courteous or apologetic phrasing (demonstration check).",
      source_mode: "demo",
      details: { polite_turns: 4 },
      created_at: t1,
    },
  ];

  return { personas, agents, conversations, simulations, evaluations };
}

export function createSeededDemoData() {
  return createSeededStore();
}

export const demoStore = createSeededStore();

export function makeId(prefix) {
  return uid(prefix);
}

export function timestamp() {
  return nowIso();
}
