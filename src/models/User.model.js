import mongoose from "mongoose";
import bcrypt    from "bcryptjs";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String, required: [true, "Name is required"], trim: true, maxlength: 100,
    },
    email: {
      type: String, required: [true, "Email is required"],
      unique: true, lowercase: true, trim: true,
      match: [/^\S+@\S+\.\S+$/, "Please provide a valid email"],
    },
    password: {
      type: String, required: [true, "Password is required"], minlength: 6, select: false,
    },
    role: {
      type: String, enum: ["freelancer", "client"], required: true,
    },

    // Freelancer-specific
    businessName: { type: String, trim: true, maxlength: 150 },
    avatar:       { type: String },          // initials or URL
    avatarColor:  { type: String, default: "#7C6EF8" },
    theme:        { type: String, default: "dark" },

    // Regional preferences
    currency: { type: String, default: "USD", maxlength: 10 },
    language: { type: String, default: "en-US", maxlength: 20 },
    timezone: { type: String, default: "America/New_York", maxlength: 60 },

    // Client availability (when the client is reachable for meetings)
    clientAvailability: {
      type: [
        {
          day:   { type: String, enum: ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"], required: true },
          on:    { type: Boolean, default: true },
          start: { type: String, default: "09:00" },
          end:   { type: String, default: "17:00" },
          _id:   false,
        }
      ],
      default: [
        { day: "Mon", on: true,  start: "09:00", end: "17:00" },
        { day: "Tue", on: true,  start: "09:00", end: "17:00" },
        { day: "Wed", on: true,  start: "09:00", end: "17:00" },
        { day: "Thu", on: true,  start: "09:00", end: "17:00" },
        { day: "Fri", on: true,  start: "09:00", end: "17:00" },
        { day: "Sat", on: false, start: "09:00", end: "17:00" },
        { day: "Sun", on: false, start: "09:00", end: "17:00" },
      ],
    },

    // Client-specific: which freelancer this client belongs to
    freelancerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    // Notification preferences
    notifications: {
      newBooking:       { type: Boolean, default: true },
      invoicePaid:      { type: Boolean, default: true },
      deadlineReminder: { type: Boolean, default: true },
      taskOverdue:      { type: Boolean, default: true },
    },

    isActive:  { type: Boolean, default: true },
    lastLogin: { type: Date },

    // For invite flow (client signup via invite token)
    inviteToken:   { type: String, select: false },
    inviteExpires: { type: Date,   select: false },
    isVerified:    { type: Boolean, default: false },
  },
  {
    timestamps: true,
    toJSON:     { virtuals: true },
    toObject:   { virtuals: true },
  }
);

// ── Virtual: initials ─────────────────────────────────────────────────────────
userSchema.virtual("initials").get(function () {
  return this.name.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase();
});

// ── Pre-save: hash password ───────────────────────────────────────────────────
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// ── Method: compare password ──────────────────────────────────────────────────
userSchema.methods.comparePassword = async function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

// ── Index ─────────────────────────────────────────────────────────────────────
userSchema.index({ email: 1 });
userSchema.index({ role: 1, freelancerId: 1 });

export default mongoose.model("User", userSchema);
