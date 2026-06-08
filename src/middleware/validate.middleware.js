import { validationResult } from "express-validator";
import { badRequest } from "../utils/response.js";

/**
 * Run after express-validator chains.
 * If any error exists, returns 400 with structured errors array.
 */
export function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return badRequest(res, "Validation failed", errors.array().map(e => ({
      field:   e.path,
      message: e.msg,
      value:   e.value,
    })));
  }
  next();
}
