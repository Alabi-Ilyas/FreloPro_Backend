import mongoose from "mongoose";

const appointmentSchema = new mongoose.Schema(
  {
    freelancerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref:      "User",
      required: true,
      index:    true,
    },
    clientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref:      "ClientProfile",
      required: [true, "Client is required"],
    },

    title:    { type: String, required: [true, "Title is required"], trim: true, maxlength: 200 },
    date:     { type: Date,   required: [true, "Date is required"] },
    time:     {
      type:  String,
      required: [true, "Time is required"],
      match: [/^([01]\d|2[0-3]):([0-5]\d)$/, "Time must be in HH:MM format"],
    },
    duration: {
      type:    Number,
      enum:    [15, 30, 45, 60, 90, 120],
      default: 30,
    },

    status: {
      type:    String,
      enum:    ["Confirmed", "Pending", "Cancelled", "Completed", "No-show"],
      default: "Confirmed",
    },

    meetingLink: { type: String, maxlength: 500 },   // Zoom / Meet URL
    notes:       { type: String, maxlength: 1000 },
    cancelReason:{ type: String, maxlength: 500 },
    cancelledBy: { type: String, enum: ["freelancer", "client", null], default: null },
    cancelledAt: { type: Date,   default: null },
  },
  {
    timestamps: true,
    toJSON:  { virtuals: true },
    toObject:{ virtuals: true },
  }
);

// ── Virtual: ISO datetime string ──────────────────────────────────────────────
appointmentSchema.virtual("datetime").get(function () {
  const d = new Date(this.date);
  const [h, m] = this.time.split(":").map(Number);
  d.setHours(h, m, 0, 0);
  return d.toISOString();
});

// ── Prevent double-booking: same freelancer, same date+time ──────────────────
appointmentSchema.index(
  { freelancerId: 1, date: 1, time: 1 },
  { unique: true, partialFilterExpression: { status: { $nin: ["Cancelled"] } } }
);
appointmentSchema.index({ clientId: 1 });
appointmentSchema.index({ date: 1 });

export default mongoose.model("Appointment", appointmentSchema);
