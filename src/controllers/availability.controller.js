import Availability from "../models/Availability.model.js";
import * as R        from "../utils/response.js";

// ── GET /api/availability ─────────────────────────────────────────────────────
// Freelancer gets own config
export async function getAvailability(req, res) {
  try {
    let avail = await Availability.findOne({ freelancerId: req.user._id });
    if (!avail) {
      // Auto-create with defaults if missing
      avail = await Availability.create({ freelancerId: req.user._id });
    }
    R.ok(res, { availability: avail }, "Availability fetched");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── GET /api/availability/:freelancerId/public ────────────────────────────────
// Public: clients can fetch a freelancer's availability config
export async function getPublicAvailability(req, res) {
  try {
    const avail = await Availability.findOne({ freelancerId: req.params.freelancerId })
      .select("slots slotDuration timezone maxAdvanceDays minNoticeHours");
    if (!avail) return R.notFound(res, "Availability not found");
    R.ok(res, { availability: avail }, "Availability fetched");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── PUT /api/availability ─────────────────────────────────────────────────────
// Full replace of slots array
export async function updateAvailability(req, res) {
  try {
    const {
      slots,
      slotDuration,
      bufferBetween,
      timezone,
      maxAdvanceDays,
      minNoticeHours,
    } = req.body;

    const update = {};
    if (slots)           update.slots           = slots;
    if (slotDuration)    update.slotDuration     = slotDuration;
    if (bufferBetween !== undefined) update.bufferBetween = bufferBetween;
    if (timezone)        update.timezone         = timezone;
    if (maxAdvanceDays)  update.maxAdvanceDays   = maxAdvanceDays;
    if (minNoticeHours !== undefined) update.minNoticeHours = minNoticeHours;

    const avail = await Availability.findOneAndUpdate(
      { freelancerId: req.user._id },
      update,
      { new: true, runValidators: true, upsert: true }
    );
    R.ok(res, { availability: avail }, "Availability updated");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── PATCH /api/availability/day ───────────────────────────────────────────────
// Update a single day slot
export async function updateDaySlot(req, res) {
  try {
    const { day, on, start, end } = req.body;
    const validDays = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
    if (!validDays.includes(day)) return R.badRequest(res, "Invalid day");

    const avail = await Availability.findOne({ freelancerId: req.user._id });
    if (!avail) return R.notFound(res, "Availability not configured");

    const slot = avail.slots.find(s => s.day === day);
    if (!slot) return R.notFound(res, "Day slot not found");

    if (on    !== undefined) slot.on    = on;
    if (start !== undefined) slot.start = start;
    if (end   !== undefined) slot.end   = end;

    await avail.save();
    R.ok(res, { availability: avail }, "Day slot updated");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── POST /api/availability/blocked-dates ─────────────────────────────────────
export async function addBlockedDate(req, res) {
  try {
    const { date, reason } = req.body;
    if (!date) return R.badRequest(res, "date required");

    const avail = await Availability.findOne({ freelancerId: req.user._id });
    if (!avail) return R.notFound(res, "Availability not configured");

    // Prevent duplicate blocked dates
    const d = new Date(date); d.setHours(0,0,0,0);
    const exists = avail.blockedDates.some(bd => {
      const e = new Date(bd.date); e.setHours(0,0,0,0);
      return e.getTime() === d.getTime();
    });
    if (exists) return R.conflict(res, "Date is already blocked");

    avail.blockedDates.push({ date: d, reason: reason || null });
    await avail.save();
    R.ok(res, { blockedDates: avail.blockedDates }, "Date blocked");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── DELETE /api/availability/blocked-dates/:dateId ───────────────────────────
export async function removeBlockedDate(req, res) {
  try {
    const avail = await Availability.findOne({ freelancerId: req.user._id });
    if (!avail) return R.notFound(res, "Availability not configured");

    const entry = avail.blockedDates.id(req.params.dateId);
    if (!entry) return R.notFound(res, "Blocked date not found");

    entry.deleteOne();
    await avail.save();
    R.ok(res, { blockedDates: avail.blockedDates }, "Blocked date removed");
  } catch (err) {
    R.serverError(res, err);
  }
}
