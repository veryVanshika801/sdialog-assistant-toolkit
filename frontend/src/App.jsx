import { useState } from "react";
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";

import Navbar from "./components/Navbar";
import Sidebar from "./components/Sidebar";
import { useAppContext } from "./context/AppContext";
import { useAuth } from "./context/AuthContext";
import Dashboard from "./pages/Dashboard";
import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import { APP_ROUTES } from "./routes";

function RequireAuth({ children }) {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  return children;
}

function WorkspaceShell() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showGuide, setShowGuide] = useState(true);
  const { sourceMode } = useAppContext();
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const currentRoute =
    APP_ROUTES.find((r) => r.path === location.pathname) || APP_ROUTES[0];

  const primaryAction =
    location.pathname !== "/app/simulation" ? (
      <Link to="/app/simulation" className="btn-primary text-xs">
        New Conversation
      </Link>
    ) : null;

  const handleOpenGuide = () => {
    setShowGuide(true);
    if (location.pathname !== "/app") {
      navigate("/app");
    }
  };

  return (
    <div className="flex min-h-screen bg-canvas text-ink">
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        sourceMode={sourceMode}
        user={user}
        onLogout={logout}
        onOpenGuide={handleOpenGuide}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar
          title={currentRoute.title}
          breadcrumb={currentRoute.title}
          onOpenSidebar={() => setSidebarOpen(true)}
          action={primaryAction}
          user={user}
        />
        <main className="mx-auto w-full max-w-[1280px] flex-1 px-5 py-7 lg:px-8">
          <Routes>
            <Route
              index
              element={
                <Dashboard
                  showGuide={showGuide}
                  onDismissGuide={() => setShowGuide(false)}
                  onOpenGuide={() => setShowGuide(true)}
                />
              }
            />
            <Route path="agents" element={APP_ROUTES[1].element} />
            <Route path="personas" element={APP_ROUTES[2].element} />
            <Route path="simulation" element={APP_ROUTES[3].element} />
            <Route path="conversations" element={APP_ROUTES[4].element} />
            <Route path="evaluation" element={APP_ROUTES[5].element} />
            <Route path="analytics" element={APP_ROUTES[6].element} />
            <Route path="settings" element={APP_ROUTES[7].element} />
            <Route path="*" element={<Navigate to="/app" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/app/*"
        element={
          <RequireAuth>
            <WorkspaceShell />
          </RequireAuth>
        }
      />
      {/* Clean redirects for legacy direct paths */}
      <Route path="/dashboard" element={<Navigate to="/app" replace />} />
      <Route path="/agents" element={<Navigate to="/app/agents" replace />} />
      <Route path="/personas" element={<Navigate to="/app/personas" replace />} />
      <Route path="/simulation" element={<Navigate to="/app/simulation" replace />} />
      <Route path="/conversations" element={<Navigate to="/app/conversations" replace />} />
      <Route path="/evaluation" element={<Navigate to="/app/evaluation" replace />} />
      <Route path="/analytics" element={<Navigate to="/app/analytics" replace />} />
      <Route path="/settings" element={<Navigate to="/app/settings" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
