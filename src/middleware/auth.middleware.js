import jwt  from "jsonwebtoken";
import User from "../models/User.model.js";
import { unauthorized, forbidden, serverError } from "../utils/response.js";

// ── Verify JWT and attach req.user ────────────────────────────────────────────
export async function protect(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) {
      return unauthorized(res, "No token provided");
    }
    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.id).select("-password");
    if (!user || !user.isActive) {
      return unauthorized(res, "User not found or inactive");
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === "TokenExpiredError") return unauthorized(res, "Token expired");
    if (err.name === "JsonWebTokenError") return unauthorized(res, "Invalid token");
    return serverError(res, err);
  }
}

// ── Role guard factory ────────────────────────────────────────────────────────
export const requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return forbidden(res, `Access restricted to: ${roles.join(", ")}`);
  }
  next();
};

// ── Freelancer only ───────────────────────────────────────────────────────────
export const freelancerOnly = requireRole("freelancer");

// ── Client only ───────────────────────────────────────────────────────────────
export const clientOnly = requireRole("client");

// ── Either role ───────────────────────────────────────────────────────────────
export const anyAuth = requireRole("freelancer", "client");
