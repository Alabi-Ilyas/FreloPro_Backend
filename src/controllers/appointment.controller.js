import Appointment   from "../models/Appointment.model.js";
import Availability  from "../models/Availability.model.js";
import ClientProfile from "../models/ClientProfile.model.js";
import User          from "../models/User.model.js";
import { createNotification } from "./notification.controller.js";
import * as R        from "../utils/response.js";

const DAY_NAMES = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];

// ── Helper: get ALL ClientProfile _ids for a client user ─────────────────────
// A client can be linked to multiple freelancers, each with their own ClientProfile.
// We match by userId AND by email (covers profiles not yet linked via userId).
async function getClientProfileIds(user) {
  const byUserId = await ClientProfile.find({ userId: user._id }).select("_id userId email freelancerId");
  const byEmail  = await ClientProfile.find({ email: user.email, userId: null }).select("_id userId email freelancerId");

  // Auto-link any unlinked profiles found by email
  const toLink = byEmail.filter(p => !p.userId);
  if (toLink.length) {
    await ClientProfile.updateMany({ _id: { $in: toLink.map(p => p._id) } }, { userId: user._id });
  }

  const all = [...byUserId, ...byEmail];
  const seen = new Set();
  return all.filter(p => {
    const key = String(p._id);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// ── Conflict check helper ─────────────────────────────────────────────────────
async function isSlotTaken(freelancerId, date, time, excludeId = null) {
  const query = { freelancerId, date, time, status: { $nin: ["Cancelled"] } };
  if (excludeId) query._id = { $ne: excludeId };
  return Appointment.exists(query);
}

// ── Available-slots helper ────────────────────────────────────────────────────
function generateSlots(start, end, duration, buffer) {
  const slots = [];
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  let cur = sh * 60 + sm;
  const endMin = eh * 60 + em;
  while (cur + duration <= endMin) {
    const h = String(Math.floor(cur / 60)).padStart(2, "0");
    const m = String(cur % 60).padStart(2, "0");
    slots.push(`${h}:${m}`);
    cur += duration + buffer;
  }
  return slots;
}

// ── GET /api/appointments ─────────────────────────────────────────────────────
export async function listAppointments(req, res) {
  try {
    const { from, to, clientId, status, page = 1, limit = 50 } = req.query;
    const query = { freelancerId: req.user._id };

    if (clientId) query.clientId = clientId;
    if (status)   query.status   = status;
    if (from || to) {
      query.date = {};
      if (from) query.date.$gte = new Date(from);
      if (to)   query.date.$lte = new Date(to);
    }

    const [appointments, total] = await Promise.all([
      Appointment.find(query)
        .populate("clientId", "name email avatar color")
        .sort({ date: 1, time: 1 })
        .skip((page - 1) * limit)
        .limit(Number(limit)),
      Appointment.countDocuments(query),
    ]);

    R.ok(res, { appointments, meta: { total, page: Number(page), limit: Number(limit) } }, "Appointments fetched");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── GET /api/appointments/upcoming ───────────────────────────────────────────
export async function getUpcoming(req, res) {
  try {
    const now    = new Date();
    const plus48 = new Date(now.getTime() + 48 * 3600 * 1000);

    const appointments = await Appointment.find({
      freelancerId: req.user._id,
      date: { $gte: now, $lte: plus48 },
      status: { $nin: ["Cancelled"] },
    })
      .populate("clientId", "name email avatar color")
      .sort({ date: 1, time: 1 });

    R.ok(res, { appointments }, "Upcoming appointments fetched");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── GET /api/appointments/:id ─────────────────────────────────────────────────
export async function getAppointment(req, res) {
  try {
    const appt = await Appointment.findOne({ _id: req.params.id, freelancerId: req.user._id })
      .populate("clientId", "name email phone avatar");
    if (!appt) return R.notFound(res, "Appointment not found");
    R.ok(res, { appointment: appt }, "Appointment fetched");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── GET /api/appointments/available-slots ─────────────────────────────────────
export async function getAvailableSlots(req, res) {
  try {
    const { freelancerId, date } = req.query;
    if (!freelancerId || !date) return R.badRequest(res, "freelancerId and date required");

    const avail = await Availability.findOne({ freelancerId });
    if (!avail) return R.notFound(res, "Availability not configured");

    const d       = new Date(date);
    const dayName = DAY_NAMES[d.getDay()];
    const slot    = avail.slots.find(s => s.day === dayName);

    if (!slot || !slot.on) {
      return R.ok(res, { slots: [], available: [], date, message: "Not available this day" }, "Slots fetched");
    }

    const today    = new Date(); today.setHours(0,0,0,0);
    const daysAway = Math.floor((d - today) / 86400000);
    if (daysAway > avail.maxAdvanceDays) {
      return R.ok(res, { slots: [], available: [], message: "Too far in advance" }, "Slots fetched");
    }

    const allSlots = generateSlots(slot.start, slot.end, avail.slotDuration, avail.bufferBetween);

    const isBlocked = avail.blockedDates.some(bd => {
      const bd2 = new Date(bd.date); bd2.setHours(0,0,0,0);
      return bd2.getTime() === d.getTime();
    });
    if (isBlocked) return R.ok(res, { slots: [], available: [], message: "Date is blocked" }, "Slots fetched");

    const booked = await Appointment.find({
      freelancerId,
      date: {
        $gte: new Date(date + "T00:00:00.000Z"),
        $lte: new Date(date + "T23:59:59.999Z"),
      },
      status: { $nin: ["Cancelled"] },
    }).select("time");

    const bookedTimes = new Set(booked.map(a => a.time));
    const available   = allSlots.filter(s => !bookedTimes.has(s));

    R.ok(res, {
      date,
      dayName,
      allSlots,
      available,
      booked: [...bookedTimes],
      slotDuration: avail.slotDuration,
    }, "Slots fetched");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── POST /api/appointments ────────────────────────────────────────────────────
export async function createAppointment(req, res) {
  try {
    const { clientId, title, date, time, duration, meetingLink, notes } = req.body;

    const client = await ClientProfile.findOne({ _id: clientId, freelancerId: req.user._id });
    if (!client) return R.notFound(res, "Client not found");

    if (await isSlotTaken(req.user._id, new Date(date), time)) {
      return R.conflict(res, "This time slot is already booked");
    }

    const appt = await Appointment.create({
      freelancerId: req.user._id,
      clientId,
      title,
      date: new Date(date),
      time,
      duration,
      meetingLink,
      notes,
    });

    await appt.populate("clientId", "name email avatar");

    // Notify client: freelancer scheduled an appointment
    if (appt.clientId?.userId) {
      await createNotification({
        userId:   appt.clientId.userId,
        type:     "appointment",
        title:    "New Appointment Scheduled",
        message:  `${appt.title} has been scheduled for ${new Date(appt.date).toDateString()} at ${appt.time}.`,
        refId:    appt._id,
        refModel: "Appointment",
      });
    }

    R.created(res, { appointment: appt }, "Appointment booked");
  } catch (err) {
    if (err.code === 11000) return R.conflict(res, "This time slot is already booked");
    R.serverError(res, err);
  }
}

// ── POST /api/appointments/book ───────────────────────────────────────────────
// Client books a slot (supports multiple freelancers)
export async function clientBookSlot(req, res) {
  try {
    const { freelancerId, title, date, time, duration, notes, meetingLink } = req.body;

    // Find the ClientProfile for this specific freelancer
    // Try userId match first, then email fallback (auto-links on match)
    let profile = await ClientProfile.findOne({ userId: req.user._id, freelancerId });
    if (!profile) {
      profile = await ClientProfile.findOne({ freelancerId, email: req.user.email });
      if (profile) {
        profile.userId = req.user._id;
        await profile.save();
      }
    }
    if (!profile) return R.forbidden(res, "You are not a client of this freelancer");

    const avail   = await Availability.findOne({ freelancerId });
    const d       = new Date(date);
    const dayName = DAY_NAMES[d.getDay()];
    const slot    = avail?.slots.find(s => s.day === dayName);
    if (!avail || !slot?.on) return R.badRequest(res, "Freelancer is not available on this day");

    const hoursUntil = (d.getTime() - Date.now()) / 3600000;
    if (hoursUntil < avail.minNoticeHours) {
      return R.badRequest(res, `Booking requires at least ${avail.minNoticeHours} hours notice`);
    }

    if (await isSlotTaken(freelancerId, d, time)) {
      return R.conflict(res, "This time slot is already booked");
    }

    const appt = await Appointment.create({
      freelancerId,
      clientId: profile._id,
      title,
      date: d,
      time,
      duration: duration || avail.slotDuration,
      notes,
      meetingLink: meetingLink || null,
      status: "Confirmed",
    });

    await appt.populate("clientId", "name email");

    // Notify freelancer: client booked a slot
    await createNotification({
      userId:   freelancerId,
      type:     "appointment",
      title:    "New Booking",
      message:  `${appt.clientId?.name || "A client"} booked ${appt.title} on ${new Date(appt.date).toDateString()} at ${appt.time}.`,
      refId:    appt._id,
      refModel: "Appointment",
    });

    R.created(res, { appointment: appt }, "Appointment booked");
  } catch (err) {
    if (err.code === 11000) return R.conflict(res, "This time slot is already booked");
    R.serverError(res, err);
  }
}

// ── PATCH /api/appointments/:id ───────────────────────────────────────────────
export async function updateAppointment(req, res) {
  try {
    const appt = await Appointment.findOne({ _id: req.params.id, freelancerId: req.user._id });
    if (!appt) return R.notFound(res, "Appointment not found");

    const allowed = ["title", "date", "time", "duration", "status", "meetingLink", "notes"];
    const updates = {};
    allowed.forEach(k => { if (req.body[k] !== undefined) updates[k] = req.body[k]; });

    const newDate = updates.date ? new Date(updates.date) : appt.date;
    const newTime = updates.time || appt.time;
    if ((updates.date || updates.time) && await isSlotTaken(req.user._id, newDate, newTime, appt._id)) {
      return R.conflict(res, "New time slot is already booked");
    }

    Object.assign(appt, updates);
    await appt.save();
    await appt.populate("clientId", "name email avatar");

    R.ok(res, { appointment: appt }, "Appointment updated");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── PATCH /api/appointments/:id/cancel ───────────────────────────────────────
export async function cancelAppointment(req, res) {
  try {
    const { reason } = req.body;
    const isClient   = req.user.role === "client";

    let appt;
    if (isClient) {
      // Client can cancel any appointment across all their profiles
      const profiles = await getClientProfileIds(req.user);
      const profileIds = profiles.map(p => p._id);
      appt = await Appointment.findOne({ _id: req.params.id, clientId: { $in: profileIds } });
    } else {
      appt = await Appointment.findOne({ _id: req.params.id, freelancerId: req.user._id });
    }

    if (!appt) return R.notFound(res, "Appointment not found");
    if (appt.status === "Cancelled") return R.badRequest(res, "Already cancelled");

    appt.status       = "Cancelled";
    appt.cancelReason = reason || null;
    appt.cancelledBy  = isClient ? "client" : "freelancer";
    appt.cancelledAt  = new Date();
    await appt.save();

    // Notify the other party
    if (isClient) {
      // Notify freelancer that client cancelled
      await createNotification({
        userId:   appt.freelancerId,
        type:     "appointment",
        title:    "Appointment Cancelled",
        message:  `${req.user.name || "A client"} cancelled the appointment: ${appt.title}.`,
        refId:    appt._id,
        refModel: "Appointment",
      });
    } else {
      // Notify client that freelancer cancelled
      const client = await ClientProfile.findById(appt.clientId).select("userId");
      if (client?.userId) {
        await createNotification({
          userId:   client.userId,
          type:     "appointment",
          title:    "Appointment Cancelled",
          message:  `Your appointment "${appt.title}" has been cancelled by your freelancer.`,
          refId:    appt._id,
          refModel: "Appointment",
        });
      }
    }

    R.ok(res, { appointment: appt }, "Appointment cancelled");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── PATCH /api/appointments/:id/complete ─────────────────────────────────────
export async function completeAppointment(req, res) {
  try {
    const { status } = req.body;
    if (!["Completed", "No-show"].includes(status)) {
      return R.badRequest(res, "status must be Completed or No-show");
    }

    const appt = await Appointment.findOne({ _id: req.params.id, freelancerId: req.user._id });
    if (!appt) return R.notFound(res, "Appointment not found");
    if (appt.status === "Cancelled") return R.badRequest(res, "Cannot complete a cancelled appointment");

    appt.status = status;
    await appt.save();
    await appt.populate("clientId", "name email avatar");

    // Notify client of completion
    if (appt.clientId?.userId) {
      await createNotification({
        userId:   appt.clientId.userId,
        type:     "appointment",
        title:    status === "Completed" ? "Appointment Completed" : "Appointment No-show",
        message:  status === "Completed"
          ? `Your appointment "${appt.title}" has been marked as completed.`
          : `Your appointment "${appt.title}" was marked as no-show.`,
        refId:    appt._id,
        refModel: "Appointment",
      });
    }

    R.ok(res, { appointment: appt }, `Appointment marked as ${status}`);
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── DELETE /api/appointments/:id ──────────────────────────────────────────────
export async function deleteAppointment(req, res) {
  try {
    const appt = await Appointment.findOneAndDelete({ _id: req.params.id, freelancerId: req.user._id });
    if (!appt) return R.notFound(res, "Appointment not found");
    R.ok(res, {}, "Appointment deleted");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── GET /api/appointments/client/me ──────────────────────────────────────────
// Returns ALL appointments across ALL of the client's freelancer relationships
export async function getClientAppointments(req, res) {
  try {
    const profiles = await getClientProfileIds(req.user);

    // No profiles at all — return empty gracefully
    if (!profiles.length) return R.ok(res, { appointments: [] }, "No appointments");

    const profileIds = profiles.map(p => p._id);

    const { from, to, status } = req.query;
    const query = { clientId: { $in: profileIds } };
    if (status) query.status = status;
    if (from || to) {
      query.date = {};
      if (from) query.date.$gte = new Date(from);
      if (to)   query.date.$lte = new Date(to);
    }

    const appointments = await Appointment.find(query)
      .populate("freelancerId", "name businessName avatarColor")
      .sort({ date: 1, time: 1 });

    R.ok(res, { appointments }, "Appointments fetched");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── GET /api/appointments/client-slots ───────────────────────────────────────── (Freelancer: check client's availability)
export async function getClientAvailableSlots(req, res) {
  try {
    const { profileId, date } = req.query;
    if (!profileId || !date) return R.badRequest(res, "profileId and date required");

    // Verify the profile belongs to this freelancer
    const profile = await ClientProfile.findOne({
      _id: profileId,
      freelancerId: req.user._id,
    }).select("userId email name");

    if (!profile) return R.notFound(res, "Client profile not found");

    // Find the linked User account
    const clientUser = profile.userId
      ? await User.findById(profile.userId).select("clientAvailability name")
      : await User.findOne({ email: profile.email }).select("clientAvailability name");

    if (!clientUser || !clientUser.clientAvailability?.length) {
      return R.ok(res, { slots: [], available: [], date, message: "No availability set by client" }, "Slots fetched");
    }

    const d       = new Date(date);
    const dayName = DAY_NAMES[d.getDay()];
    const slot    = clientUser.clientAvailability.find(s => s.day === dayName);

    if (!slot || !slot.on) {
      return R.ok(res, { slots: [], available: [], date, message: "Not available this day" }, "Slots fetched");
    }

    // Default duration and buffer for client booking (since clients don't have Availability models)
    const slotDuration = 30;
    const bufferBetween = 0;

    const allSlots = generateSlots(slot.start, slot.end, slotDuration, bufferBetween);

    // Filter by existing appointments for this client (for any of their freelancers)
    // Actually, maybe we only care about their appointments with THIS freelancer? 
    // Or across all? Usually, if a client is busy with another pro, they are busy.
    const profiles = await getClientProfileIds(clientUser);
    const profileIds = profiles.map(p => p._id);

    const booked = await Appointment.find({
      clientId: { $in: profileIds },
      date: {
        $gte: new Date(date + "T00:00:00.000Z"),
        $lte: new Date(date + "T23:59:59.999Z"),
      },
      status: { $nin: ["Cancelled"] },
    }).select("time");

    const bookedTimes = new Set(booked.map(a => a.time));
    const available   = allSlots.filter(s => !bookedTimes.has(s));

    R.ok(res, {
      date,
      dayName,
      allSlots,
      available,
      booked: [...bookedTimes],
      slotDuration,
    }, "Slots fetched");
  } catch (err) {
    R.serverError(res, err);
  }
}
