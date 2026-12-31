import { HttpError } from "./errorHandler.js";

export function ensureJsonObject(req, _res, next) {
  if (req.body === undefined || req.body === null) return next();
  if (typeof req.body !== "object" || Array.isArray(req.body)) {
    return next(new HttpError(400, "Request body must be a JSON object."));
  }
  return next();
}

export function requireFields(fields) {
  return (req, _res, next) => {
    const body = req.body && typeof req.body === "object" && !Array.isArray(req.body) ? req.body : {};
    const missing = fields.filter((field) => {
      const value = body[field];
      return value === undefined || value === null || (typeof value === "string" && !value.trim());
    });
    if (missing.length > 0) {
      return next(new HttpError(400, `Missing required field(s): ${missing.join(", ")}`, { missing }));
    }
    return next();
  };
}

export function validateStringLength(field, { min = 0, max = 4000 } = {}) {
  return (req, _res, next) => {
    const value = req.body?.[field];
    if (value === undefined || value === null) return next();
    if (typeof value !== "string") {
      return next(new HttpError(400, `Field '${field}' must be a string.`));
    }
    if (value.trim().length < min) {
      return next(new HttpError(400, `Field '${field}' must be at least ${min} characters.`));
    }
    if (value.length > max) {
      return next(new HttpError(400, `Field '${field}' must be at most ${max} characters.`));
    }
    return next();
  };
}

export function validateNumericRange(field, { min, max, integer = false } = {}) {
  return (req, _res, next) => {
    const value = req.body?.[field];
    if (value === undefined || value === null || value === "") return next();
    const num = Number(value);
    if (Number.isNaN(num) || (integer && !Number.isInteger(num))) {
      return next(new HttpError(400, `Field '${field}' must be a valid ${integer ? "integer" : "number"}.`));
    }
    if (min !== undefined && num < min) {
      return next(new HttpError(400, `Field '${field}' must be >= ${min}.`));
    }
    if (max !== undefined && num > max) {
      return next(new HttpError(400, `Field '${field}' must be <= ${max}.`));
    }
    return next();
  };
}

export function validateEnum(field, allowedValues) {
  return (req, _res, next) => {
    const value = req.body?.[field];
    if (value === undefined || value === null || value === "") return next();
    if (!allowedValues.includes(value)) {
      return next(
        new HttpError(400, `Field '${field}' must be one of: ${allowedValues.join(", ")}.`)
      );
    }
    return next();
  };
}
