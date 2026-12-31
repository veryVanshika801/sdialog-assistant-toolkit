import Dashboard from "./pages/Dashboard";
import Agents from "./pages/Agents";
import Personas from "./pages/Personas";
import Simulation from "./pages/Simulation";
import Conversations from "./pages/Conversations";
import Evaluation from "./pages/Evaluation";
import Analytics from "./pages/Analytics";
import Settings from "./pages/Settings";

export const APP_ROUTES = [
  { path: "/app", index: true, title: "Dashboard", element: <Dashboard /> },
  { path: "/app/agents", title: "Agents", element: <Agents /> },
  { path: "/app/personas", title: "Personas", element: <Personas /> },
  { path: "/app/simulation", title: "Simulation", element: <Simulation /> },
  { path: "/app/conversations", title: "Conversations", element: <Conversations /> },
  { path: "/app/evaluation", title: "Evaluation", element: <Evaluation /> },
  { path: "/app/analytics", title: "Analytics", element: <Analytics /> },
  { path: "/app/settings", title: "Settings", element: <Settings /> },
];
