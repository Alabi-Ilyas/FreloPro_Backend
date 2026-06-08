import mongoose from "mongoose";

// ── Line-item sub-document ────────────────────────────────────────────────────
const lineItemSchema = new mongoose.Schema(
  {
    desc: { type: String, required: [true, "Item description is required"], trim: true, maxlength: 500 },
    qty:  { type: Number, required: true, min: 0.01 },
    rate: { type: Number, required: true, min: 0 },
  },
  { _id: true }
);

lineItemSchema.virtual("total").get(function () {
  return parseFloat((this.qty * this.rate).toFixed(2));
});

// ── Invoice model ─────────────────────────────────────────────────────────────
const invoiceSchema = new mongoose.Schema(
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
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref:      "Project",
      default:  null,
    },

    // Human-readable invoice number: INV-001, INV-002 …
    invoiceNumber: {
      type: String, required: true, unique: true, uppercase: true, trim: true,
    },

    items: {
      type: [lineItemSchema],
      validate: [a => a.length > 0, "At least one line item is required"],
    },

    // Computed on save from items
    subtotal: { type: Number, default: 0 },
    tax:      { type: Number, default: 0, min: 0 },   // percentage e.g. 20
    taxAmount:{ type: Number, default: 0 },
    amount:   { type: Number, default: 0 },            // grand total

    currency: { type: String, default: "USD", maxlength: 3 },
    status: {
      type:    String,
      enum:    ["Unpaid", "Paid", "Review", "Cancelled"],
      default: "Unpaid",
    },

    issueDate:   { type: Date, default: Date.now },
    dueDate:     { type: Date, required: [true, "Due date is required"] },
    paidAt:      { type: Date, default: null },
    paidBy:      { type: String, maxlength: 100 },   // e.g. "Bank transfer"

    // Client review / dispute notes
    reviewNote:      { type: String, maxlength: 1000 },
    reviewRequestedAt: { type: Date, default: null },

    notes: { type: String, maxlength: 2000 },   // invoice footer notes
  },
  {
    timestamps: true,
    toJSON:  { virtuals: true },
    toObject:{ virtuals: true },
  }
);

// ── Compute totals before save ────────────────────────────────────────────────
invoiceSchema.pre("save", function (next) {
  this.subtotal  = parseFloat(this.items.reduce((s, i) => s + i.qty * i.rate, 0).toFixed(2));
  this.taxAmount = parseFloat(((this.subtotal * this.tax) / 100).toFixed(2));
  this.amount    = parseFloat((this.subtotal + this.taxAmount).toFixed(2));
  if (this.isModified("status") && this.status === "Paid" && !this.paidAt) {
    this.paidAt = new Date();
  }
  next();
});

// ── Auto-generate invoice number ──────────────────────────────────────────────
invoiceSchema.statics.nextNumber = async function (freelancerId) {
  const last = await this.findOne({ freelancerId })
    .sort({ createdAt: -1 })
    .select("invoiceNumber")
    .lean();
  if (!last) return "INV-001";
  const n = parseInt(last.invoiceNumber.replace(/\D/g, ""), 10) + 1;
  return "INV-" + String(n).padStart(3, "0");
};

// ── Indexes ───────────────────────────────────────────────────────────────────
invoiceSchema.index({ freelancerId: 1, status: 1 });
invoiceSchema.index({ clientId: 1 });
invoiceSchema.index({ dueDate: 1 });

export default mongoose.model("Invoice", invoiceSchema);
