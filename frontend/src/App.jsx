
import { useState, useEffect } from "react";
import { getAgents } from "./api";
import {
  LayoutDashboard,
  Bot,
  MessageSquare,
  ChartNoAxesCombined,
  Settings,
  Plus,
  Search,
  Bell,
  ArrowUpRight,
  Sparkles,
  Users,
  Clock,
  MoreHorizontal,
} from "lucide-react";
import "./App.css";

function App() {
  const [activePage, setActivePage] = useState("Dashboard");
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getAgents()
      .then((data) => {
        setAgents(data);
        setError("");
      })
      .catch((err) => {
        setError(err.message);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const navigation = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "Agent Studio", icon: Bot },
    { name: "Playground", icon: MessageSquare },
    { name: "Evaluations", icon: ChartNoAxesCombined },
  ];

  const stats = [
    {
      title: "Total Agents",
      value: loading ? "..." : String(agents.length),
      note: "Your created assistants",
      icon: Bot,
      color: "purple",
    },
    {
      title: "Conversations",
      value: "128",
      note: "Total interactions",
      icon: MessageSquare,
      color: "yellow",
    },
    {
      title: "Evaluations",
      value: "16",
      note: "Tests completed",
      icon: ChartNoAxesCombined,
      color: "teal",
    },
    {
      title: "Active Users",
      value: "32",
      note: "Using your agents",
      icon: Users,
      color: "pink",
    },
  ];

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">S</div>
          <div>
            <h2>SDialog<span>.</span></h2>
            <p>ASSISTANT TOOLKIT</p>
          </div>
        </div>

        <div className="workspace">
          <span className="workspace-dot"></span>
          Personal Workspace
          <MoreHorizontal size={18} />
        </div>

        <p className="nav-heading">WORKSPACE</p>

        <nav className="navigation">
          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.name}
                className={`nav-item ${
                  activePage === item.name ? "active" : ""
                }`}
                onClick={() => setActivePage(item.name)}
              >
                <Icon size={19} />
                <span>{item.name}</span>

                {item.name === "Agent Studio" && (
                  <span className="nav-count">
                    {loading ? "..." : agents.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <button className="nav-item">
            <Settings size={19} />
            <span>Settings</span>
          </button>

          <div className="profile">
            <div className="avatar">V</div>
            <div className="profile-info">
              <strong>My Workspace</strong>
              <span>Free Plan</span>
            </div>
            <MoreHorizontal size={18} />
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">
            Workspace <span>/</span> <strong>{activePage}</strong>
          </div>

          <div className="topbar-actions">
            <button className="icon-button" aria-label="Search">
              <Search size={19} />
            </button>
            <button className="icon-button" aria-label="Notifications">
              <Bell size={19} />
            </button>
            <div className="top-avatar">V</div>
          </div>
        </header>

        <div className="page-container">
          <section className="welcome-section">
            <div className="welcome-text">
              <div className="eyebrow">
                <Sparkles size={14} />
                YOUR AI WORKSPACE
              </div>

              <h1>
                Build. Test.
                <br />
                <span>Talk to your AI agents.</span>
              </h1>

              <p>
                Create intelligent assistants, experiment with conversations,
                and evaluate how they perform — all in one place.
              </p>

              <button
                className="primary-button"
                onClick={() => setActivePage("Agent Studio")}
              >
                <Plus size={18} />
                Create an agent
                <ArrowUpRight size={17} />
              </button>
            </div>

            <div className="welcome-art">
              <div className="art-circle circle-one"></div>
              <div className="art-circle circle-two"></div>

              <div className="art-card">
                <div className="art-card-top">
                  <span className="art-status"></span>
                  AI ASSISTANT
                </div>

                <div className="art-bot">
                  <Bot size={42} />
                </div>

                <h3>Ready to build?</h3>
                <p>Your next idea starts here.</p>

                <div className="art-lines">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>

              <div className="floating-star">✳</div>
              <div className="floating-spark">✦</div>
            </div>
          </section>

          <section className="stats-section">
            <div className="section-heading">
              <div>
                <p className="eyebrow">AT A GLANCE</p>
                <h2>Your workspace overview</h2>
              </div>

              <span className="live-label">
                <span></span>
                {error ? "API ERROR" : "LIVE DATA"}
              </span>
            </div>

            <div className="stats-grid">
              {stats.map((stat) => {
                const Icon = stat.icon;

                return (
                  <div className="stat-card" key={stat.title}>
                    <div className={`stat-icon ${stat.color}`}>
                      <Icon size={21} />
                    </div>

                    <p>{stat.title}</p>
                    <h3>{stat.value}</h3>
                    <span>{stat.note}</span>
                  </div>
                );
              })}
            </div>

            {error && (
              <p className="error-message">
                Could not connect to the backend: {error}
              </p>
            )}
          </section>

          <section className="bottom-grid">
            <div className="activity-panel">
              <div className="panel-heading">
                <div>
                  <p className="eyebrow">WHAT'S HAPPENING</p>
                  <h2>Recent activity</h2>
                </div>

                <button className="text-button">
                  View all <ArrowUpRight size={15} />
                </button>
              </div>

              <div className="activity-item">
                <div className="activity-icon purple">
                  <Bot size={18} />
                </div>

                <div className="activity-details">
                  <strong>New agent created</strong>
                  <span>Customer Support Assistant</span>
                </div>

                <time>
                  <Clock size={13} /> 2 min ago
                </time>
              </div>

              <div className="activity-item">
                <div className="activity-icon yellow">
                  <MessageSquare size={18} />
                </div>

                <div className="activity-details">
                  <strong>Conversation started</strong>
                  <span>Python Learning Assistant</span>
                </div>

                <time>
                  <Clock size={13} /> 1 hour ago
                </time>
              </div>

              <div className="activity-item">
                <div className="activity-icon teal">
                  <ChartNoAxesCombined size={18} />
                </div>

                <div className="activity-details">
                  <strong>Evaluation completed</strong>
                  <span>Response Quality Test</span>
                </div>

                <time>
                  <Clock size={13} /> Yesterday
                </time>
              </div>
            </div>

            <div className="quick-panel">
              <div className="quick-decoration">✳</div>

              <p className="eyebrow">QUICK START</p>
              <h2>Have an idea for an assistant?</h2>

              <p>
                Give your agent a name, define its personality, and start
                experimenting.
              </p>

              <button
                className="quick-button"
                onClick={() => setActivePage("Agent Studio")}
              >
                Open Agent Studio <ArrowUpRight size={17} />
              </button>
            </div>
          </section>

          <footer className="footer">
            <span>Made for people building with AI.</span>
            <span>SDIALOG TOOLKIT · 0.1.0</span>
          </footer>
        </div>
      </main>
    </div>
  );
}

export default App;
