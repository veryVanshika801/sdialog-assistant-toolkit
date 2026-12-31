import { ArrowRight, X } from "lucide-react";
import { Link } from "react-router-dom";

const STEPS = [
  {
    step: 1,
    title: "Create a persona",
    description: "Describe a personality, role, and speaking style (for example, a friendly support agent).",
    to: "/app/personas",
  },
  {
    step: 2,
    title: "Create an AI agent",
    description: "Set up an AI character with a name, instructions, and model.",
    to: "/app/agents",
  },
  {
    step: 3,
    title: "Assign the persona to the agent",
    description: "Link a persona inside the agent form so it knows how to behave.",
    to: "/app/agents",
  },
  {
    step: 4,
    title: "Start a simulation",
    description: "Pick two agents, set a scenario, and let them have a conversation.",
    to: "/app/simulation",
  },
  {
    step: 5,
    title: "View the conversation",
    description: "Read the saved messages and see which rules or tools were used.",
    to: "/app/conversations",
  },
  {
    step: 6,
    title: "Evaluate the result",
    description: "Run simple checks to see how well the conversation went.",
    to: "/app/evaluation",
  },
];

export default function WelcomeWalkthrough({ onDismiss }) {
  return (
    <section
      aria-label="Beginner walkthrough"
      className="studio-card-soft border border-violet-200 bg-gradient-to-br from-[#F7F4FF] via-white to-[#ECFEFF]/50 p-6"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-accent">Getting started guide</p>
          <h2 className="mt-1 font-display text-lg font-semibold text-ink">
            New to SDialog Studio? Follow these 6 simple steps.
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Click any step below to jump straight to that page. You can skip this guide and reopen it anytime from the sidebar.
          </p>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Skip getting started guide"
          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-ink-muted hover:bg-sidebar hover:text-ink whitespace-nowrap shrink-0"
        >
          Skip guide
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <ol className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {STEPS.map((item) => (
          <li key={item.step}>
            <Link
              to={item.to}
              className="group flex h-full flex-col justify-between rounded-xl border border-hairline bg-white p-4 transition-colors hover:border-accent/40 hover:bg-accent-soft/40"
            >
              <div>
                <div className="font-mono text-xs font-semibold tabular-nums text-accent">
                  Step {item.step}
                </div>
                <div className="mt-1 font-display text-sm font-semibold text-ink">
                  {item.title}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                  {item.description}
                </p>
              </div>
              <div className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-accent">
                Open
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </div>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
