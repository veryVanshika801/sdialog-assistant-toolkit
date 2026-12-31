export class HttpError extends Error {
  constructor(status, message, details = null) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export function errorHandler(err, req, res, _next) {
  const status = Number.isInteger(err?.status) ? err.status : 500;
  const payload = {
    error: err?.message || "Internal server error",
    status,
  };
  if (err?.details) {
    payload.details = err.details;
  }
  if (status >= 500) {
    console.error(`[SDialog Studio] ${req.method} ${req.originalUrl}:`, err?.message || err);
  }
  res.status(status).json(payload);
}

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: `Route not found: ${req.method} ${req.originalUrl}`,
    status: 404,
  });
}
