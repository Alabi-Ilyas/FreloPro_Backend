import mongoose from "mongoose";

// ── Task sub-document ─────────────────────────────────────────────────────────
const taskSchema = new mongoose.Schema(
  {
    text: {
      type: String, required: [true, "Task text is required"], trim: true, maxlength: 500,
    },
    status: {
      type:    String,
      enum:    ["Pending", "In Progress", "Done", "Overdue"],
      default: "Pending",
    },
    due:         { type: Date, default: null },
    order:       { type: Number, default: 0 },   // for kanban drag ordering
    assignedTo:  { type: String, maxlength: 100 }, // optional note
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// Auto-set completedAt when status flips to Done
taskSchema.pre("save", function (next) {
  if (this.isModified("status")) {
    this.completedAt = this.status === "Done" ? new Date() : null;
  }
  next();
});

// ── Project model ─────────────────────────────────────────────────────────────
const projectSchema = new mongoose.Schema(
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

    name:        { type: String, required: [true, "Project name is required"], trim: true, maxlength: 200 },
    description: { type: String, maxlength: 2000 },
    status: {
      type:    String,
      enum:    ["Pending", "In Progress", "Done", "Overdue", "Cancelled"],
      default: "Pending",
    },
    budget:   { type: Number, default: 0, min: 0 },
    currency: { type: String, default: "USD", maxlength: 3 },
    deadline: { type: Date },

    tasks: [taskSchema],

    // Tags / labels
    tags: [{ type: String, maxlength: 50 }],
  },
  {
    timestamps: true,
    toJSON:  { virtuals: true },
    toObject:{ virtuals: true },
  }
);

// ── Virtual: progress percentage ──────────────────────────────────────────────
projectSchema.virtual("progress").get(function () {
  const tasks = this.tasks ?? [];
  if (!tasks.length) return 0;
  const done = tasks.filter(t => t.status === "Done").length;
  return Math.round((done / tasks.length) * 100);
});

// ── Virtual: task counts per status ──────────────────────────────────────────
projectSchema.virtual("taskSummary").get(function () {
  const tasks  = this.tasks ?? [];
  const counts = { total: tasks.length, Done: 0, "In Progress": 0, Pending: 0, Overdue: 0 };
  tasks.forEach(t => { if (counts[t.status] !== undefined) counts[t.status]++; });
  return counts;
});


// ── Auto-update project status from task states ───────────────────────────────
projectSchema.pre("save", function (next) {
  const tasks = this.tasks ?? [];
  if (!this.isModified("tasks") || tasks.length === 0) return next();
  if (this.status === "Cancelled") return next();

  const total   = tasks.length;
  const done    = tasks.filter(t => t.status === "Done").length;
  const overdue = tasks.filter(t => t.status === "Overdue").length;
  const inProg  = tasks.filter(t => t.status === "In Progress").length;

  if (done === total)   this.status = "Done";
  else if (overdue > 0) this.status = "Overdue";
  else if (inProg > 0)  this.status = "In Progress";
  else                  this.status = "Pending";

  next();
});

// ── Indexes ───────────────────────────────────────────────────────────────────
projectSchema.index({ freelancerId: 1, status: 1 });
projectSchema.index({ clientId: 1 });

export default mongoose.model("Project", projectSchema);
