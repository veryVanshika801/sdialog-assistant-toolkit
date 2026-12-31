import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BarChart3,
  Bot,
  CheckCircle2,
  ClipboardCheck,
  Cpu,
  GitBranch,
  Library,
  Menu,
  MessageSquare,
  Users,
  X,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

const NAV_LINKS = [
  { href: "#product", label: "Overview" },
  { href: "#features", label: "Features" },
  { href: "#workflow", label: "How to use" },
  { href: "#technology", label: "How it runs" },
  { href: "#about", label: "About" },
];

const INTRO_PILLARS = [
  {
    title: "Create AI characters",
    description:
      "Build AI agents with different roles, instructions, and personalities in one simple place.",
    tint: "bg-[#F3EFFE] text-[#6D28D9]",
    icon: Bot,
  },
  {
    title: "Watch them talk",
    description:
      "Pair two agents together, set a situation, and see the conversation unfold message by message.",
    tint: "bg-[#ECFEFF] text-[#0891B2]",
    icon: GitBranch,
  },
  {
    title: "Check the results",
    description:
      "Run clear checks to see if the agents stayed polite, balanced, and followed your rules.",
    tint: "bg-[#FDF2F8] text-[#DB2777]",
    icon: ClipboardCheck,
  },
  {
    title: "Built alongside SDialog",
    description:
      "The original SDialog Python toolkit stays untouched beside the studio, ready whenever you connect it.",
    tint: "bg-[#EEF2FF] text-[#4F46E5]",
    icon: Cpu,
  },
];

const CORE_FEATURES = [
  {
    title: "AI Agents",
    subtitle: "Agent Builder",
    description: "Create different AI characters with their own roles and behaviour.",
    example: "Example: Create a customer and a support agent.",
    icon: Bot,
    accent: "bg-[#F3EFFE] text-[#6D28D9]",
  },
  {
    title: "Personas",
    subtitle: "Persona Management",
    description: "Define how an AI agent should behave and communicate.",
    example: "Example: Make an agent polite, professional, or friendly.",
    icon: Users,
    accent: "bg-[#EEF2FF] text-[#4F46E5]",
  },
  {
    title: "Simulation",
    subtitle: "Multi-Agent Simulation",
    description: "Run a conversation between multiple AI agents in a chosen situation.",
    example: "Example: See how a support agent handles a billing question.",
    icon: MessageSquare,
    accent: "bg-[#ECFEFF] text-[#0891B2]",
  },
  {
    title: "Rules & Flow",
    subtitle: "Dialogue Orchestration",
    description: "Control how agents interact with each other and follow instructions.",
    example: "Example: Require an agent to verify an ID before refunding.",
    icon: GitBranch,
    accent: "bg-[#FDF2F8] text-[#DB2777]",
  },
  {
    title: "Conversations",
    subtitle: "Conversation Library",
    description: "Read, search, and export the conversations created by your agents.",
    example: "Example: Download a chat transcript as JSON or plain text.",
    icon: Library,
    accent: "bg-[#FFF7ED] text-[#C2410C]",
  },
  {
    title: "Evaluation",
    subtitle: "Evaluation Engine",
    description: "Check how well the conversation went and whether it followed your rules.",
    example: "Example: Check politeness, turn fairness, and tools used.",
    icon: ClipboardCheck,
    accent: "bg-[#F3EFFE] text-[#6D28D9]",
  },
  {
    title: "Analytics",
    subtitle: "Analytics",
    description: "Understand your results through simple charts and clear statistics.",
    example: "Example: Compare average scores across your saved chats.",
    icon: BarChart3,
    accent: "bg-[#ECFEFF] text-[#0891B2]",
  },
  {
    title: "AI Models",
    subtitle: "Model Integration",
    description: "Choose which AI model powers your agents when connected to the Python service.",
    example: "Example: Use OpenAI, Gemini, Anthropic, Ollama, or Hugging Face.",
    icon: Cpu,
    accent: "bg-[#EEF2FF] text-[#4F46E5]",
  },
];

const WORKFLOW_STEPS = [
  {
    num: "1",
    title: "Create your agents",
    description: "Add two AI characters you want to see talk, such as a customer and a helper.",
  },
  {
    num: "2",
    title: "Give them personalities",
    description: "Write simple persona profiles so each agent speaks in the right tone and role.",
  },
  {
    num: "3",
    title: "Run a conversation",
    description: "Describe the situation, pick how many messages to exchange, and start the chat.",
  },
  {
    num: "4",
    title: "Review and evaluate the results",
    description: "Read the saved transcript, check what happened, and review simple quality scores.",
  },
];

const TECH_STACK = [
  {
    name: "Studio web interface",
    status: "Ready now",
    detail: "The friendly React website you are using for building agents, chats, and charts.",
  },
  {
    name: "Saved workspace server",
    status: "Ready now",
    detail: "Node.js server that protects your login and saves your agents and chats to disk.",
  },
  {
    name: "Demo Mode (sample data)",
    status: "Ready now",
    detail: "Uses built-in sample conversations so you can learn safely without any API key.",
  },
  {
    name: "Python SDialog service",
    status: "Needs Python setup",
    detail: "Connects to the real SDialog toolkit for live AI generation when run outside this sandbox.",
  },
  {
    name: "External AI model keys",
    status: "Optional",
    detail: "API keys live safely in server settings (never in your browser) when using live AI.",
  },
  {
    name: "Audio & model inspection",
    status: "Planned for UI",
    detail: "Available in the original Python files; visual studio screens are not added yet.",
  },
];

export default function HomePage() {
  const { isAuthenticated, enterDemo, submitting } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [demoError, setDemoError] = useState(null);

  const handleTryDemo = async () => {
    setDemoError(null);
    try {
      await enterDemo();
      navigate("/app");
    } catch (err) {
      setDemoError(err.message || "Could not start demo session.");
    }
  };

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <header className="sticky top-0 z-30 border-b border-hairline bg-canvas/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-5 lg:px-8">
          <Link
            to="/"
            className="font-display text-lg font-bold tracking-tight text-ink whitespace-nowrap shrink-0"
          >
            SDialog Studio
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-ink-muted md:flex" aria-label="Homepage navigation">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="whitespace-nowrap shrink-0 transition-colors hover:text-accent"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to={isAuthenticated ? "/app" : "/login"}
              className="btn-primary text-xs sm:text-sm"
            >
              {isAuthenticated ? "Open Studio" : "Get Started"}
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="rounded-lg p-2 text-ink-muted hover:bg-sidebar md:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen ? (
          <nav className="border-t border-hairline bg-surface px-5 py-4 md:hidden" aria-label="Mobile navigation">
            <div className="flex flex-col gap-3 text-sm font-medium text-ink-muted">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-1 hover:text-accent"
                >
                  {link.label}
                </a>
              ))}
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1 text-accent"
              >
                Sign in
              </Link>
            </div>
          </nav>
        ) : null}
      </header>

      <main>
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-hairline bg-gradient-to-b from-[#FFFFFF] via-[#FAF9FC] to-[#F4F0FD]">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 lg:grid-cols-12 lg:px-8 lg:py-24">
            <div className="lg:col-span-5">
              <p className="text-xs font-medium text-accent">
                Build · Simulate · Analyze · Evaluate
              </p>
              <h1
                className="mt-4 font-display text-4xl font-bold leading-[1.08] tracking-tight text-ink sm:text-5xl lg:text-[3.5rem]"
                style={{ textWrap: "balance" }}
              >
                Conversations, <span className="gradient-text">Engineered.</span>
              </h1>
              <p className="mt-5 max-w-lg text-base leading-relaxed text-ink-muted">
                Create AI characters with different personalities, let them talk through
                real-world situations, and easily check how well the conversation went — all in one workspace.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link to={isAuthenticated ? "/app" : "/login"} className="btn-primary px-6 py-3">
                  Explore Studio
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <button
                  type="button"
                  onClick={handleTryDemo}
                  disabled={submitting}
                  className="btn-secondary px-6 py-3"
                >
                  {submitting ? "Starting Demo…" : "Try Demo"}
                </button>
              </div>

              {demoError ? (
                <p className="mt-3 text-xs text-red-700">{demoError}</p>
              ) : null}

              <p className="mt-6 text-xs leading-relaxed text-ink-subtle">
                Try Demo uses sample data and needs no API key. Already have an account?{" "}
                <Link to="/login" className="font-medium text-accent hover:underline">
                  Sign in
                </Link>
              </p>
            </div>

            <div className="relative lg:col-span-7">
              <div className="studio-card-soft overflow-hidden bg-white p-2 sm:p-3">
                <img
                  src="/assets/studio_hero_agents.jpg"
                  alt="People arranging simple building blocks for AI agent conversations on a board"
                  referrerPolicy="no-referrer"
                  className="aspect-[16/9] w-full rounded-xl object-cover"
                />
              </div>

              <div className="animate-float-slow studio-card-soft absolute -bottom-5 left-4 hidden max-w-[220px] px-4 py-3 sm:block">
                <div className="text-[11px] font-medium text-ink-subtle">Example chat</div>
                <div className="mt-0.5 text-sm font-semibold text-ink">Support · Customer</div>
                <div className="mt-1 text-xs text-ink-muted">Two AI roles talking together</div>
              </div>

              <div className="animate-float-delayed studio-card-soft absolute -top-4 right-4 hidden max-w-[220px] px-4 py-3 sm:block">
                <div className="text-[11px] font-medium text-cyanBrand">Quality checks</div>
                <div className="mt-0.5 text-sm font-semibold text-ink">Simple review scores</div>
                <div className="mt-1 text-xs text-ink-muted">See which tools were used</div>
              </div>
            </div>
          </div>
        </section>

        {/* Product Introduction */}
        <section id="product" className="mx-auto max-w-6xl px-5 py-20 lg:px-8">
          <div className="max-w-2xl">
            <h2
              className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl"
              style={{ textWrap: "balance" }}
            >
              Everything you need to explore AI conversations.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-ink-muted">
              Whether you are a student learning how chatbots work or a developer testing
              agent rules, SDialog Studio guides you from designing characters to reviewing their chats.
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {INTRO_PILLARS.map(({ title, description, tint, icon: Icon }) => (
              <div key={title} className="studio-card p-6 transition-transform duration-200 hover:-translate-y-0.5">
                <div className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${tint}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-display text-base font-semibold text-ink">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">{description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Core Features */}
        <section id="features" className="border-y border-hairline bg-surface py-20">
          <div className="mx-auto max-w-6xl px-5 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-accent">What you can do</p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
                Key features, explained simply
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                Every tool inside SDialog Studio has a clear job — here is what each one does and an example of how to use it.
              </p>
            </div>

            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {CORE_FEATURES.map(({ title, subtitle, description, example, icon: Icon, accent }) => (
                <article
                  key={title}
                  className="flex flex-col justify-between rounded-2xl border border-hairline bg-canvas/70 p-6 transition-colors duration-200 hover:bg-white hover:shadow-card"
                >
                  <div>
                    <div className={`inline-flex h-9 w-9 items-center justify-center rounded-lg ${accent}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <h3 className="mt-4 font-display text-base font-semibold text-ink">{title}</h3>
                    <p className="mt-0.5 text-[11px] font-medium text-ink-subtle">{subtitle}</p>
                    <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">{description}</p>
                  </div>
                  <p className="mt-4 border-t border-hairline pt-3 text-xs leading-relaxed text-ink-subtle">
                    {example}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* How to use SDialog Studio */}
        <section id="workflow" className="mx-auto max-w-6xl px-5 py-20 lg:px-8">
          <div className="grid items-end justify-between gap-6 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="text-xs font-medium text-indigoBrand">Step by step</p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
                How to use SDialog Studio
              </h2>
            </div>
            <p className="text-sm leading-relaxed text-ink-muted lg:col-span-6">
              You do not need prior experience with conversational AI to get started. Follow these
              four simple steps inside the workspace.
            </p>
          </div>

          <div className="mt-10 studio-card-soft overflow-hidden bg-white p-3">
            <img
              src="/assets/workflow_orchestration_art.jpg"
              alt="Visual flow showing personas connecting to branching conversations, rules, and charts"
              referrerPolicy="no-referrer"
              className="aspect-[16/9] max-h-[340px] w-full rounded-xl object-cover"
            />
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {WORKFLOW_STEPS.map((step) => (
              <div key={step.num} className="border-t border-hairline pt-5">
                <div className="font-mono text-xs font-semibold tabular-nums text-accent">
                  Step {step.num}
                </div>
                <h3 className="mt-2 font-display text-lg font-semibold text-ink">{step.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{step.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Honest Product Preview */}
        <section className="border-y border-hairline bg-gradient-to-br from-[#F4F0FD] via-[#FAF9FC] to-[#ECFEFF]/60 py-20">
          <div className="mx-auto max-w-6xl px-5 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-xl">
                <p className="text-xs font-medium text-accent">Sample preview</p>
                <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink">
                  What a saved conversation looks like
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                  This example comes from the built-in Demo Account. It uses sample data so you can
                  explore safely without connecting an external AI service.
                </p>
              </div>
              <button type="button" onClick={handleTryDemo} className="btn-secondary">
                Open Demo Workspace
              </button>
            </div>

            <div className="mt-10 studio-card-soft overflow-hidden bg-white">
              <div className="flex items-center justify-between border-b border-hairline bg-sidebar/70 px-5 py-3 text-xs text-ink-subtle">
                <span className="font-display font-semibold text-ink">Sample Demo Chat · Billing Help</span>
                <span className="font-mono tabular-nums">6 messages · 5 tracked events</span>
              </div>
              <div className="grid divide-y divide-hairline lg:grid-cols-12 lg:divide-x lg:divide-y-0">
                <div className="p-6 lg:col-span-7 space-y-3">
                  <div className="max-w-md rounded-2xl bg-sidebar px-4 py-3 text-sm text-ink">
                    <div className="text-xs font-medium text-ink-subtle">Customer · Message 1</div>
                    <p className="mt-1">Hi! I noticed I was charged $29.99 twice on my monthly statement. Can you help?</p>
                  </div>
                  <div className="ml-auto max-w-md rounded-2xl bg-gradient-to-br from-[#6D28D9] to-[#4F46E5] px-4 py-3 text-sm text-white">
                    <div className="text-xs text-white/80">Support · Message 2</div>
                    <p className="mt-1">I'm sorry about that duplicate charge. Could you confirm your account ID before I refund it?</p>
                  </div>
                  <div className="max-w-md rounded-2xl bg-sidebar px-4 py-3 text-sm text-ink">
                    <div className="text-xs font-medium text-ink-subtle">Customer · Message 3</div>
                    <p className="mt-1">Of course, my account ID is ACC-1042.</p>
                  </div>
                </div>
                <div className="p-6 lg:col-span-5">
                  <h3 className="font-display text-sm font-semibold text-ink">Sample check results</h3>
                  <dl className="mt-4 divide-y divide-hairline text-sm">
                    <div className="flex items-center justify-between py-2.5">
                      <dt className="text-ink-muted">Tools used in right order</dt>
                      <dd className="font-mono text-xs tabular-nums text-emerald-700">100% (1.00)</dd>
                    </div>
                    <div className="flex items-center justify-between py-2.5">
                      <dt className="text-ink-muted">Fair chance to speak</dt>
                      <dd className="font-mono text-xs tabular-nums text-emerald-700">100% (1.00)</dd>
                    </div>
                    <div className="flex items-center justify-between py-2.5">
                      <dt className="text-ink-muted">Polite wording ratio</dt>
                      <dd className="font-mono text-xs tabular-nums text-emerald-700">67% (0.67)</dd>
                    </div>
                  </dl>
                  <p className="mt-4 text-xs leading-relaxed text-ink-subtle">
                    These sample scores are calculated locally from built-in demo messages — not real AI model outputs.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How it runs */}
        <section id="technology" className="mx-auto max-w-6xl px-5 py-20 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-cyanBrand">Honest status</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
              What works right now vs. what needs extra setup
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">
              We want you to know exactly what runs locally in Demo Mode and what requires connecting
              the separate Python SDialog service.
            </p>
          </div>

          <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {TECH_STACK.map((item) => (
              <div key={item.name} className="studio-card p-5">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-display text-sm font-semibold text-ink">{item.name}</h3>
                  <span className="shrink-0 text-xs font-medium text-ink-subtle whitespace-nowrap">
                    {item.status}
                  </span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">{item.detail}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Final CTA */}
        <section id="about" className="mx-auto max-w-6xl px-5 pb-20 lg:px-8">
          <div className="rounded-3xl bg-gradient-to-br from-[#6D28D9] via-[#4F46E5] to-[#0891B2] px-7 py-14 text-center text-white sm:px-12">
            <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Ready to try your first AI conversation?
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-white/85 sm:text-base">
              Start immediately with the Demo Account using sample data, or sign in to your own
              saved workspace.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                to={isAuthenticated ? "/app" : "/login"}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-semibold text-[#4F46E5] transition-opacity hover:opacity-95 whitespace-nowrap shrink-0"
              >
                Enter SDialog Studio
                <ArrowRight className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={handleTryDemo}
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-xl border border-white/40 bg-white/10 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/20 whitespace-nowrap shrink-0"
              >
                Try Demo Workspace
              </button>
            </div>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-5 text-xs text-white/80">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5" /> Original SDialog toolkit preserved
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5" /> No API key needed to explore
              </span>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-hairline bg-surface">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 text-sm text-ink-muted sm:flex-row sm:items-center sm:justify-between lg:px-8">
          <div>
            <div className="font-display text-base font-bold text-ink">SDialog Studio</div>
            <p className="mt-1 text-xs text-ink-subtle">
              An easy-to-use workspace built alongside the open-source SDialog Python toolkit.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs font-medium">
            <a href="#product" className="hover:text-accent">Overview</a>
            <a href="#features" className="hover:text-accent">Features</a>
            <a href="#workflow" className="hover:text-accent">How to use</a>
            <a
              href="https://github.com/idiap/sdialog"
              target="_blank"
              rel="noreferrer"
              className="hover:text-accent"
            >
              SDialog GitHub
            </a>
            <Link to="/login" className="hover:text-accent">Sign in</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
