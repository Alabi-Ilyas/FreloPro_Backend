import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    type: {
      type: String,
      enum: ["invoice", "project", "appointment", "security", "system"],
      required: true,
    },

    title:   { type: String, required: true, maxlength: 200 },
    message: { type: String, required: true, maxlength: 1000 },

    // Optional deep-link reference
    refId:   { type: mongoose.Schema.Types.ObjectId, default: null },
    refModel:{ type: String, enum: ["Invoice", "Project", "Appointment", null], default: null },

    read: { type: Boolean, default: false },
    readAt:{ type: Date, default: null },
  },
  {
    timestamps: true,
    toJSON:  { virtuals: true },
    toObject:{ virtuals: true },
  }
);

notificationSchema.index({ userId: 1, read: 1, createdAt: -1 });

export default mongoose.model("Notification", notificationSchema);
