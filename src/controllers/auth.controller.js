import jwt            from "jsonwebtoken";
import crypto         from "crypto";
import User           from "../models/User.model.js";
import ClientProfile  from "../models/ClientProfile.model.js";
import Availability   from "../models/Availability.model.js";
import * as R         from "../utils/response.js";

// ── Generate tokens ───────────────────────────────────────────────────────────
function signAccess(id) {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || "7d" });
}
function signRefresh(id) {
  return jwt.sign({ id }, process.env.JWT_REFRESH_SECRET, { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "30d" });
}

function tokenResponse(res, user, statusCode = 200) {
  const accessToken  = signAccess(user._id);
  const refreshToken = signRefresh(user._id);
  const safe = user.toObject();
  delete safe.password;
  res.status(statusCode).json({
    success: true,
    message: statusCode === 201 ? "Account created" : "Login successful",
    accessToken,
    refreshToken,
    user: safe,
  });
}

// ── POST /api/auth/register ───────────────────────────────────────────────────
export async function register(req, res) {
  try {
    const { name, email, password, role, businessName } = req.body;

    const exists = await User.findOne({ email });
    if (exists) return R.conflict(res, "Email already registered");

    const user = await User.create({ name, email, password, role, businessName });

    // Freelancers get a default availability config
    if (role === "freelancer") {
      await Availability.create({ freelancerId: user._id });
    }

    tokenResponse(res, user, 201);
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── POST /api/auth/login ──────────────────────────────────────────────────────
export async function login(req, res) {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select("+password");
    if (!user || !(await user.comparePassword(password))) {
      return R.unauthorized(res, "Invalid email or password");
    }
    if (!user.isActive) return R.forbidden(res, "Account is deactivated");

    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    tokenResponse(res, user);
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── POST /api/auth/refresh ────────────────────────────────────────────────────
export async function refreshToken(req, res) {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return R.badRequest(res, "Refresh token required");

    let decoded;
    try {
      decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    } catch {
      return R.unauthorized(res, "Invalid or expired refresh token");
    }

    const user = await User.findById(decoded.id);
    if (!user || !user.isActive) return R.unauthorized(res, "User not found");

    const accessToken = signAccess(user._id);
    R.ok(res, { accessToken }, "Token refreshed");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── GET /api/auth/me ──────────────────────────────────────────────────────────
export async function getMe(req, res) {
  try {
    const user = await User.findById(req.user._id);
    R.ok(res, { user }, "Profile fetched");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── POST /api/auth/invite-client ──────────────────────────────────────────────
// Freelancer invites a client to create a portal account
export async function inviteClient(req, res) {
  try {
    const { clientProfileId } = req.body;
    const profile = await ClientProfile.findOne({ _id: clientProfileId, freelancerId: req.user._id });
    if (!profile) return R.notFound(res, "Client profile not found");

    const token   = crypto.randomBytes(32).toString("hex");
    const expires = new Date(Date.now() + 72 * 60 * 60 * 1000); // 72 h

    // Store invite on the matching User (or create a placeholder)
    let clientUser = await User.findOne({ email: profile.email });
    if (!clientUser) {
      clientUser = await User.create({
        name:          profile.name,
        email:         profile.email,
        password:      crypto.randomBytes(16).toString("hex"), // random, must reset
        role:          "client",
        freelancerId:  req.user._id,
        isVerified:    false,
        inviteToken:   token,
        inviteExpires: expires,
      });
    } else {
      clientUser.inviteToken   = token;
      clientUser.inviteExpires = expires;
      // Always update freelancerId so the connection is established
      if (!clientUser.freelancerId) {
        clientUser.freelancerId = req.user._id;
      }
      await clientUser.save({ validateBeforeSave: false });
    }

    profile.portalInviteSent = true;
    profile.portalInviteAt   = new Date();
    profile.userId           = clientUser._id;
    await profile.save();

    // In production, send email here.
    // We return the token for dev/demo purposes only.
    R.ok(res, {
      inviteToken: process.env.NODE_ENV === "development" ? token : undefined,
      message:     "Invite sent to " + profile.email,
    }, "Client invited");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── POST /api/auth/accept-invite ──────────────────────────────────────────────
export async function acceptInvite(req, res) {
  try {
    const { token, password } = req.body;

    const user = await User.findOne({
      inviteToken:   token,
      inviteExpires: { $gt: new Date() },
      role:          "client",
    }).select("+inviteToken +inviteExpires");

    if (!user) return R.badRequest(res, "Invalid or expired invite token");

    user.password      = password;
    user.isVerified    = true;
    user.inviteToken   = undefined;
    user.inviteExpires = undefined;
    await user.save();

    // Mark portal access on profile
    await ClientProfile.findOneAndUpdate(
      { userId: user._id },
      { hasPortalAccess: true }
    );

    tokenResponse(res, user, 200);
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── POST /api/auth/change-password ────────────────────────────────────────────
export async function changePassword(req, res) {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select("+password");

    if (!(await user.comparePassword(currentPassword))) {
      return R.badRequest(res, "Current password is incorrect");
    }
    user.password = newPassword;
    await user.save();
    R.ok(res, {}, "Password changed successfully");
  } catch (err) {
    R.serverError(res, err);
  }
}
