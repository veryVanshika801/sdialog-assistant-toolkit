import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(__dirname, "..");

function parseBool(value, fallback = false) {
  if (value === undefined || value === "") return fallback;
  return ["1", "true", "yes", "on"].includes(String(value).toLowerCase());
}

export const config = {
  env: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT || 3000),
  host: process.env.HOST || "0.0.0.0",
  demoMode: parseBool(process.env.DEMO_MODE, true),
  demoAccountEnabled: parseBool(process.env.STUDIO_DEMO_ENABLED, true),
  pythonServiceUrl: (process.env.PYTHON_SERVICE_URL || "http://127.0.0.1:8000").replace(/\/+$/, ""),
  pythonTimeoutMs: Number(process.env.PYTHON_SERVICE_TIMEOUT_MS || 4000),
  modelProvider: process.env.MODEL_PROVIDER || "openai",
  modelName: process.env.MODEL_NAME || "openai:gpt-4.1",
  modelTemperature: Number(process.env.MODEL_TEMPERATURE || 0.7),
  modelMaxTokens: Number(process.env.MODEL_MAX_TOKENS || 512),
  dataFile: process.env.STUDIO_DATA_FILE
    ? path.resolve(REPO_ROOT, process.env.STUDIO_DATA_FILE)
    : path.join(REPO_ROOT, "data", "studio_state.json"),
  sessionTtlMs: Math.max(1, Number(process.env.STUDIO_SESSION_TTL_HOURS || 24)) * 3600 * 1000,
  adminEmail: (process.env.STUDIO_ADMIN_EMAIL || "").trim().toLowerCase(),
  adminPassword: process.env.STUDIO_ADMIN_PASSWORD || "",
  allowedOrigins: (process.env.ALLOWED_ORIGINS || "http://localhost:3000,http://localhost:5173,http://127.0.0.1:3000,http://127.0.0.1:5173")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean),
  frontendDistDir: path.join(REPO_ROOT, "frontend", "dist"),
  credentials: {
    openai: Boolean(process.env.OPENAI_API_KEY),
    anthropic: Boolean(process.env.ANTHROPIC_API_KEY),
    google: Boolean(process.env.GOOGLE_API_KEY),
    azure: Boolean(process.env.AZURE_OPENAI_API_KEY),
    aws: Boolean(process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY),
    ollama: Boolean(process.env.OLLAMA_HOST),
    huggingface: Boolean(process.env.HUGGINGFACEHUB_API_TOKEN || process.env.HF_TOKEN),
  },
};

export function getPublicConfig(settingsOverrides = null) {
  return {
    env: config.env,
    demoMode: settingsOverrides?.demoModeFallback ?? config.demoMode,
    demoAccountEnabled: config.demoAccountEnabled,
    pythonServiceUrl: config.pythonServiceUrl,
    modelProvider: settingsOverrides?.defaultProvider || config.modelProvider,
    modelName: settingsOverrides?.defaultModel || config.modelName,
    modelTemperature: settingsOverrides?.defaultTemperature ?? config.modelTemperature,
    modelMaxTokens: settingsOverrides?.defaultMaxTokens ?? config.modelMaxTokens,
    credentialsConfigured: config.credentials,
    storageEngine: "json-file-persistent",
    authMode: config.adminPassword ? "env-admin+demo" : "local-claim-or-demo",
  };
}
