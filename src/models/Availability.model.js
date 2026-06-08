import mongoose from "mongoose";

// ── Day-slot sub-document ─────────────────────────────────────────────────────
const daySlotSchema = new mongoose.Schema(
  {
    day:   { type: String, enum: ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"], required: true },
    on:    { type: Boolean, default: true },
    start: { type: String, match: [/^\d{2}:\d{2}$/, "Format HH:MM"], default: "09:00" },
    end:   { type: String, match: [/^\d{2}:\d{2}$/, "Format HH:MM"], default: "17:00" },
  },
  { _id: false }
);

// ── Blocked-date sub-document (vacations, holidays) ───────────────────────────
const blockedDateSchema = new mongoose.Schema(
  {
    date:   { type: Date, required: true },
    reason: { type: String, maxlength: 200 },
  },
  { _id: true, timestamps: true }
);

// ── Availability model (one doc per freelancer) ───────────────────────────────
const availabilitySchema = new mongoose.Schema(
  {
    freelancerId: {
      type:     mongoose.Schema.Types.ObjectId,
      ref:      "User",
      required: true,
      unique:   true,   // one availability config per freelancer
    },
    slots: {
      type: [daySlotSchema],
      default: [
        { day: "Mon", on: true,  start: "09:00", end: "17:00" },
        { day: "Tue", on: true,  start: "09:00", end: "17:00" },
        { day: "Wed", on: true,  start: "09:00", end: "17:00" },
        { day: "Thu", on: true,  start: "10:00", end: "16:00" },
        { day: "Fri", on: true,  start: "09:00", end: "14:00" },
        { day: "Sat", on: false, start: "10:00", end: "13:00" },
        { day: "Sun", on: false, start: "10:00", end: "13:00" },
      ],
    },
    blockedDates:     [blockedDateSchema],
    slotDuration:     { type: Number, default: 30, enum: [15, 30, 45, 60] }, // minutes per bookable slot
    bufferBetween:    { type: Number, default: 0,  min: 0, max: 60 },        // buffer in minutes
    timezone:         { type: String, default: "Europe/London" },
    maxAdvanceDays:   { type: Number, default: 60, min: 1, max: 365 },
    minNoticeHours:   { type: Number, default: 2,  min: 0, max: 72 },
  },
  { timestamps: true }
);

export default mongoose.model("Availability", availabilitySchema);
