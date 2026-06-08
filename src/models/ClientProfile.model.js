import mongoose from "mongoose";

/**
 * ClientProfile — the freelancer's rolodex entry for a client.
 * Separate from the User auth record; a client may or may not have
 * a portal User account yet.
 */
const clientProfileSchema = new mongoose.Schema(
  {
    freelancerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref:      "User",
      required: true,
      index:    true,
    },
    // Linked portal user account (optional — set when client accepts invite)
    userId: {
      type:    mongoose.Schema.Types.ObjectId,
      ref:     "User",
      default: null,
    },

    name:  { type: String, required: [true, "Client name is required"], trim: true, maxlength: 150 },
    email: {
      type:  String,
      required: [true, "Client email is required"],
      lowercase: true,
      trim:  true,
      match: [/^\S+@\S+\.\S+$/, "Please provide a valid email"],
    },
    phone:  { type: String, trim: true, maxlength: 30 },
    notes:  { type: String, maxlength: 2000 },
    avatar: { type: String },           // initials auto-set on save
    color:  { type: String, default: "#7C6EF8" },

    // Portal access
    portalInviteSent: { type: Boolean, default: false },
    portalInviteAt:   { type: Date },
    hasPortalAccess:  { type: Boolean, default: false },

    // Internal tags / labels
    tags: [{ type: String, maxlength: 50 }],
  },
  {
    timestamps: true,
    toJSON:  { virtuals: true },
    toObject:{ virtuals: true },
  }
);

// ── Auto-generate initials on save ────────────────────────────────────────────
clientProfileSchema.pre("save", function (next) {
  if (this.isModified("name") || !this.avatar) {
    this.avatar = this.name.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase();
  }
  next();
});

// ── Compound unique: same freelancer can't have two clients with same email ───
clientProfileSchema.index({ freelancerId: 1, email: 1 }, { unique: true });

export default mongoose.model("ClientProfile", clientProfileSchema);
