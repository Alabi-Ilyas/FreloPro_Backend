import User          from "../models/User.model.js";
import ClientProfile from "../models/ClientProfile.model.js";
import * as R        from "../utils/response.js";

// ── GET /api/users/profile ────────────────────────────────────────────────────
export async function getProfile(req, res) {
  try {
    const user = await User.findById(req.user._id);
    R.ok(res, { user }, "Profile fetched");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── PATCH /api/users/profile ──────────────────────────────────────────────────
export async function updateProfile(req, res) {
  try {
    const allowed = ["name", "businessName", "avatarColor"];
    const updates = {};
    allowed.forEach(k => { if (req.body[k] !== undefined) updates[k] = req.body[k]; });

    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true });
    R.ok(res, { user }, "Profile updated");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── PATCH /api/users/preferences ─────────────────────────────────────────────
export async function updatePreferences(req, res) {
  try {
    const allowed = ["currency", "language", "timezone"];
    const updates = {};
    allowed.forEach(k => { if (req.body[k] !== undefined) updates[k] = req.body[k]; });

    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true });
    R.ok(res, { currency: user.currency, language: user.language, timezone: user.timezone }, "Preferences updated");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── PATCH /api/users/theme ────────────────────────────────────────────────────
export async function updateTheme(req, res) {
  try {
    const { theme } = req.body;
    const allowed = ["dark", "light", "ocean", "ember", "forest"];
    if (!allowed.includes(theme)) return R.badRequest(res, "Invalid theme");

    const user = await User.findByIdAndUpdate(req.user._id, { theme }, { new: true });
    R.ok(res, { theme: user.theme }, "Theme updated");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── PATCH /api/users/notifications ───────────────────────────────────────────
export async function updateNotifications(req, res) {
  try {
    const { newBooking, invoicePaid, deadlineReminder, taskOverdue } = req.body;
    const update = {};
    if (newBooking       !== undefined) update["notifications.newBooking"]       = newBooking;
    if (invoicePaid      !== undefined) update["notifications.invoicePaid"]      = invoicePaid;
    if (deadlineReminder !== undefined) update["notifications.deadlineReminder"] = deadlineReminder;
    if (taskOverdue      !== undefined) update["notifications.taskOverdue"]      = taskOverdue;

    const user = await User.findByIdAndUpdate(req.user._id, update, { new: true });
    R.ok(res, { notifications: user.notifications }, "Notification preferences updated");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── PATCH /api/users/email ────────────────────────────────────────────────────
export async function updateEmail(req, res) {
  try {
    const { email, password } = req.body;

    const user = await User.findById(req.user._id).select("+password");
    if (!(await user.comparePassword(password))) {
      return R.badRequest(res, "Password confirmation is incorrect");
    }

    const exists = await User.findOne({ email, _id: { $ne: req.user._id } });
    if (exists) return R.conflict(res, "Email is already in use by another account");

    user.email = email;
    await user.save();
    R.ok(res, { email: user.email }, "Email updated successfully");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── DELETE /api/users/account ─────────────────────────────────────────────────
export async function deleteAccount(req, res) {
  try {
    await User.findByIdAndUpdate(req.user._id, { isActive: false });
    R.ok(res, {}, "Account deactivated");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── GET /api/users/availability ───────────────────────────────────────────────
export async function getClientAvailability(req, res) {
  try {
    const user = await User.findById(req.user._id).select("clientAvailability");
    R.ok(res, { availability: user.clientAvailability }, "Availability fetched");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── PUT /api/users/availability ───────────────────────────────────────────────
export async function updateClientAvailability(req, res) {
  try {
    const { slots } = req.body;
    if (!Array.isArray(slots)) return R.badRequest(res, "slots must be an array");

    const valid = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
    for (const s of slots) {
      if (!valid.includes(s.day)) return R.badRequest(res, `Invalid day: ${s.day}`);
      if (!/^\d{2}:\d{2}$/.test(s.start)) return R.badRequest(res, `Invalid start time for ${s.day}`);
      if (!/^\d{2}:\d{2}$/.test(s.end))   return R.badRequest(res, `Invalid end time for ${s.day}`);
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { clientAvailability: slots },
      { new: true, runValidators: true }
    ).select("clientAvailability");

    R.ok(res, { availability: user.clientAvailability }, "Availability updated");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── GET /api/users/my-freelancers ─────────────────────────────────────────────
// Returns freelancers the client is linked to.
// Priority: 1) ClientProfile.userId  2) User.freelancerId  3) all freelancers (fallback)
export async function getMyFreelancers(req, res) {
  try {
    const seenIds = new Set();
    const freelancers = [];

    // 1 — ClientProfile links
    const profiles = await ClientProfile.find({ userId: req.user._id })
      .populate("freelancerId", "name businessName email avatarColor");
    for (const p of profiles) {
      if (p.freelancerId && !seenIds.has(String(p.freelancerId._id))) {
        seenIds.add(String(p.freelancerId._id));
        freelancers.push(p.freelancerId);
      }
    }

    // 2 — Email match on ClientProfile (invite sent but userId not yet linked)
    if (freelancers.length === 0) {
      const byEmail = await ClientProfile.find({ email: req.user.email })
        .populate("freelancerId", "name businessName email avatarColor");
      for (const p of byEmail) {
        if (p.freelancerId && !seenIds.has(String(p.freelancerId._id))) {
          seenIds.add(String(p.freelancerId._id));
          freelancers.push(p.freelancerId);
          // Auto-link userId
          p.userId = req.user._id;
          await p.save();
        }
      }
    }

    // 3 — User.freelancerId fallback
    if (freelancers.length === 0 && req.user.freelancerId) {
      const fl = await User.findById(req.user.freelancerId).select("name businessName email avatarColor");
      if (fl) freelancers.push(fl);
    }

    // 4 — Last resort: return all freelancers so unlinked clients can still browse
    if (freelancers.length === 0) {
      const all = await User.find({ role: "freelancer", isActive: true })
        .select("name businessName email avatarColor");
      freelancers.push(...all);
    }

    R.ok(res, { freelancers }, "Freelancers fetched");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── GET /api/users/client-availability/:profileId ────────────────────────────
// Freelancer: fetch a client's self-reported availability by their ClientProfile ID
export async function getClientAvailabilityByProfile(req, res) {
  try {
    // Verify the profile belongs to this freelancer
    const profile = await ClientProfile.findOne({
      _id: req.params.profileId,
      freelancerId: req.user._id,
    }).select("userId email name");

    if (!profile) return R.notFound(res, "Client profile not found");

    // Find the linked User account (may not exist if client hasn't accepted invite)
    const clientUser = profile.userId
      ? await User.findById(profile.userId).select("clientAvailability name")
      : await User.findOne({ email: profile.email }).select("clientAvailability name");

    if (!clientUser || !clientUser.clientAvailability?.length) {
      return R.ok(res, { availability: [], clientName: profile.name }, "No availability set");
    }

    R.ok(res, {
      availability: clientUser.clientAvailability,
      clientName: clientUser.name || profile.name,
    }, "Client availability fetched");
  } catch (err) {
    R.serverError(res, err);
  }
}
