import { useState } from "react";
import { ArrowLeft, Eye, EyeOff, KeyRound } from "lucide-react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";

import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const {
    isAuthenticated,
    authStatus,
    authError,
    setAuthError,
    submitting,
    login,
    setupAccount,
    enterDemo,
  } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || "/app";

  const [mode, setMode] = useState("login"); // "login" | "setup"
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  const effectiveMode = authStatus.setupRequired && mode === "setup" ? "setup" : "login";

  const validate = () => {
    const errs = {};
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      errs.email = "Email address is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errs.email = "Enter a valid email address.";
    }
    if (!password) {
      errs.password = "Password is required.";
    } else if (effectiveMode === "setup" && password.length < 8) {
      errs.password = "Choose a password of at least 8 characters.";
    }
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAuthError(null);
    const errs = validate();
    if (Object.keys(errs).length) {
      setFieldErrors(errs);
      return;
    }
    setFieldErrors({});
    try {
      if (effectiveMode === "setup") {
        await setupAccount({ email: email.trim(), password, displayName: displayName.trim() });
      } else {
        await login(email.trim(), password);
      }
      navigate(redirectTo, { replace: true });
    } catch {
      // Error surfaced via authError state
    }
  };

  const handleDemo = async () => {
    setAuthError(null);
    try {
      await enterDemo();
      navigate(redirectTo, { replace: true });
    } catch {
      // Error surfaced via authError state
    }
  };

  return (
    <div className="grid min-h-screen bg-canvas lg:grid-cols-12">
      {/* Form Column */}
      <div className="flex flex-col justify-between px-6 py-8 sm:px-12 lg:col-span-6 lg:px-16">
        <div className="flex items-center justify-between gap-4">
          <Link
            to="/"
            className="font-display text-lg font-bold tracking-tight text-ink whitespace-nowrap shrink-0"
          >
            SDialog Studio
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-accent whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to homepage
          </Link>
        </div>

        <div className="mx-auto my-12 w-full max-w-md">
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            {effectiveMode === "setup" ? "Create workspace account." : "Welcome back."}
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
            {effectiveMode === "setup"
              ? "Set up the local administrator password for your persistent SDialog Studio workspace. This locks automatically once configured."
              : "Enter your workspace and continue building intelligent conversations."}
          </p>

          {authStatus.setupRequired ? (
            <div className="mt-5 flex items-center gap-1 rounded-xl bg-sidebar p-1">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setAuthError(null);
                  setFieldErrors({});
                }}
                className={`flex-1 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                  effectiveMode === "login" ? "bg-white text-ink shadow-sm" : "text-ink-muted hover:text-ink"
                }`}
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("setup");
                  setAuthError(null);
                  setFieldErrors({});
                }}
                className={`flex-1 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                  effectiveMode === "setup" ? "bg-white text-ink shadow-sm" : "text-ink-muted hover:text-ink"
                }`}
              >
                First-run setup
              </button>
            </div>
          ) : null}

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            {effectiveMode === "setup" ? (
              <div>
                <label htmlFor="auth-name" className="mb-1.5 block text-xs font-medium text-ink">
                  Display name (optional)
                </label>
                <input
                  id="auth-name"
                  type="text"
                  autoComplete="name"
                  className="studio-input"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Alex Researcher"
                />
              </div>
            ) : null}

            <div>
              <label htmlFor="auth-email" className="mb-1.5 block text-xs font-medium text-ink">
                Email
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                className="studio-input"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, email: undefined }));
                }}
                placeholder="you@organization.org"
              />
              {fieldErrors.email ? (
                <p className="mt-1 text-xs text-red-700">{fieldErrors.email}</p>
              ) : null}
            </div>

            <div>
              <label htmlFor="auth-password" className="mb-1.5 block text-xs font-medium text-ink">
                Password
              </label>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={effectiveMode === "setup" ? "new-password" : "current-password"}
                  className="studio-input pr-10"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, password: undefined }));
                  }}
                  placeholder={effectiveMode === "setup" ? "At least 8 characters" : "Enter your password"}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-ink-subtle hover:text-ink"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {fieldErrors.password ? (
                <p className="mt-1 text-xs text-red-700">{fieldErrors.password}</p>
              ) : null}
            </div>

            {authError ? (
              <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-800">
                {authError}
              </div>
            ) : null}

            <button type="submit" disabled={submitting} className="btn-primary w-full py-2.5">
              <KeyRound className="h-4 w-4" />
              {submitting
                ? "Please wait…"
                : effectiveMode === "setup"
                ? "Create Workspace Account"
                : "Sign In"}
            </button>
          </form>

          {authStatus.demoEnabled ? (
            <div className="mt-7 border-t border-hairline pt-6">
              <button
                type="button"
                onClick={handleDemo}
                disabled={submitting}
                className="btn-secondary w-full py-2.5 font-semibold text-accent hover:border-accent/40 hover:bg-accent-soft"
              >
                Continue with Demo Account
              </button>
              <p className="mt-3 text-center text-xs leading-relaxed text-ink-subtle">
                Demo Account uses built-in sample data so you can explore every page without
                an AI API key. Sample chats are not generated by a live AI model.
              </p>
            </div>
          ) : null}
        </div>

        <div className="text-xs text-ink-subtle">
          Your password is protected on the server, and sign-in tokens stay only in memory while this tab is open.
        </div>
      </div>

      {/* Visual Column */}
      <div className="hidden items-center justify-center border-l border-hairline bg-gradient-to-br from-[#F3EFFE] via-[#FAF9FC] to-[#ECFEFF] p-12 lg:col-span-6 lg:flex">
        <div className="max-w-lg">
          <div className="studio-card-soft overflow-hidden bg-white p-3">
            <img
              src="/assets/login_workspace_visual.jpg"
              alt="Abstract layered dialogue cards and workspace access key illustration"
              referrerPolicy="no-referrer"
              className="aspect-[4/3] w-full rounded-xl object-cover"
            />
          </div>
          <div className="mt-8">
            <h2 className="font-display text-xl font-semibold text-ink">
              Try safely or save your own work
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              The Demo Account starts with example characters and chats so you can learn fast.
              A personal workspace account keeps your own agents, personas, and chats saved separately.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
