import Invoice       from "../models/Invoice.model.js";
import ClientProfile from "../models/ClientProfile.model.js";
import Project       from "../models/Project.model.js";
import User          from "../models/User.model.js";
import { createNotification } from "./notification.controller.js";
import * as R        from "../utils/response.js";

// ── GET /api/invoices ─────────────────────────────────────────────────────────
export async function listInvoices(req, res) {
  try {
    const { status, clientId, projectId, page = 1, limit = 50, sort = "-createdAt" } = req.query;
    const query = { freelancerId: req.user._id };

    if (status)    query.status    = status;
    if (clientId)  query.clientId  = clientId;
    if (projectId) query.projectId = projectId;

    const [invoices, total] = await Promise.all([
      Invoice.find(query)
        .populate("clientId",  "name email avatar color")
        .populate("projectId", "name")
        .sort(sort)
        .skip((page - 1) * limit)
        .limit(Number(limit)),
      Invoice.countDocuments(query),
    ]);

    // Aggregated financial summary
    const summary = await Invoice.aggregate([
      { $match: { freelancerId: req.user._id } },
      { $group: { _id: "$status", total: { $sum: "$amount" }, count: { $sum: 1 } } },
    ]);

    R.ok(res, {
      invoices,
      summary: summary.reduce((acc, s) => { acc[s._id] = { total: s.total, count: s.count }; return acc; }, {}),
      meta: { total, page: Number(page), limit: Number(limit) },
    }, "Invoices fetched");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── GET /api/invoices/:id ─────────────────────────────────────────────────────
export async function getInvoice(req, res) {
  try {
    const invoice = await Invoice.findOne({ _id: req.params.id, freelancerId: req.user._id })
      .populate("clientId",  "name email phone avatar")
      .populate("projectId", "name");
    if (!invoice) return R.notFound(res, "Invoice not found");
    R.ok(res, { invoice }, "Invoice fetched");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── GET /api/invoices/client/me ───────────────────────────────────────────────
// Client portal: get own invoices across all freelancer relationships
export async function getClientInvoices(req, res) {
  try {
    const profiles = await ClientProfile.find({
      $or: [{ userId: req.user._id }, { email: req.user.email }]
    });
    if (!profiles.length) return R.ok(res, { invoices: [], summary: { paid: 0, unpaid: 0 }, meta: { total: 0 } }, "No invoices");

    const profileIds = profiles.map(p => p._id);
    const { status, page = 1, limit = 50 } = req.query;
    const query = { clientId: { $in: profileIds } };
    if (status) query.status = status;

    const [invoices, total] = await Promise.all([
      Invoice.find(query)
        .populate("projectId", "name")
        .populate("freelancerId", "name businessName avatarColor")
        .sort("-issueDate")
        .skip((page - 1) * limit)
        .limit(Number(limit)),
      Invoice.countDocuments(query),
    ]);

    const all = await Invoice.find({ clientId: { $in: profileIds } }).select("amount status");
    const summary = {
      paid:   all.filter(i => i.status === "Paid").reduce((s, i) => s + i.amount, 0),
      unpaid: all.filter(i => i.status === "Unpaid").reduce((s, i) => s + i.amount, 0),
      review: all.filter(i => i.status === "Review").reduce((s, i) => s + i.amount, 0),
    };

    R.ok(res, { invoices, summary, meta: { total, page: Number(page), limit: Number(limit) } }, "Invoices fetched");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── GET /api/invoices/client/me/:id ──────────────────────────────────────────
export async function getClientInvoiceById(req, res) {
  try {
    const profiles = await ClientProfile.find({ $or: [{ userId: req.user._id }, { email: req.user.email }] });
    const profileIds = profiles.map(p => p._id);
    const invoice = await Invoice.findOne({ _id: req.params.id, clientId: { $in: profileIds } })
      .populate("projectId", "name")
      .populate("freelancerId", "name businessName avatarColor");
    if (!invoice) return R.notFound(res, "Invoice not found");
    R.ok(res, { invoice }, "Invoice fetched");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── POST /api/invoices ────────────────────────────────────────────────────────
export async function createInvoice(req, res) {
  try {
    const { clientId, projectId, items, tax = 0, dueDate, notes } = req.body;

    // Verify client belongs to freelancer
    const client = await ClientProfile.findOne({ _id: clientId, freelancerId: req.user._id });
    if (!client) return R.notFound(res, "Client not found");

    // Optionally verify project
    if (projectId) {
      const project = await Project.findOne({ _id: projectId, freelancerId: req.user._id });
      if (!project) return R.notFound(res, "Project not found");
    }

    const invoiceNumber = await Invoice.nextNumber(req.user._id);

    const invoice = await Invoice.create({
      freelancerId: req.user._id,
      clientId,
      projectId: projectId || null,
      invoiceNumber,
      items,
      tax,
      dueDate,
      notes,
    });

    await invoice.populate([
      { path: "clientId",  select: "name email avatar userId" },
      { path: "projectId", select: "name" },
    ]);

    // Notify client: new invoice issued
    if (invoice.clientId?.userId) {
      await createNotification({
        userId:   invoice.clientId.userId,
        type:     "invoice",
        title:    "New Invoice",
        message:  `Invoice ${invoice.invoiceNumber} for ₦${invoice.amount.toLocaleString()} has been issued to you.`,
        refId:    invoice._id,
        refModel: "Invoice",
      });
    }

    R.created(res, { invoice }, "Invoice created");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── PATCH /api/invoices/:id ───────────────────────────────────────────────────
export async function updateInvoice(req, res) {
  try {
    const invoice = await Invoice.findOne({ _id: req.params.id, freelancerId: req.user._id });
    if (!invoice) return R.notFound(res, "Invoice not found");

    if (invoice.status === "Paid") return R.badRequest(res, "Cannot edit a paid invoice");

    const allowed = ["items", "tax", "dueDate", "notes", "clientId", "projectId"];
    allowed.forEach(k => { if (req.body[k] !== undefined) invoice[k] = req.body[k]; });

    await invoice.save();
    R.ok(res, { invoice }, "Invoice updated");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── PATCH /api/invoices/:id/status ───────────────────────────────────────────
// Freelancer: mark Paid, Cancelled; or toggle to Unpaid
export async function updateInvoiceStatus(req, res) {
  try {
    const { status, paidBy } = req.body;
    const validStatuses = ["Unpaid", "Paid", "Review", "Cancelled"];
    if (!validStatuses.includes(status)) return R.badRequest(res, "Invalid status");

    const invoice = await Invoice.findOne({ _id: req.params.id, freelancerId: req.user._id });
    if (!invoice) return R.notFound(res, "Invoice not found");

    invoice.status = status;
    if (status === "Paid") {
      invoice.paidAt = new Date();
      if (paidBy) invoice.paidBy = paidBy;
    }
    await invoice.save();

    // Notify client when freelancer marks paid
    if (status === "Paid") {
      const client = await ClientProfile.findById(invoice.clientId).select("userId");
      if (client?.userId) {
        await createNotification({
          userId:   client.userId,
          type:     "invoice",
          title:    "Invoice Marked as Paid",
          message:  `Invoice ${invoice.invoiceNumber} has been marked as paid.`,
          refId:    invoice._id,
          refModel: "Invoice",
        });
      }
    }

    R.ok(res, { invoice }, `Invoice marked as ${status}`);
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── PATCH /api/invoices/:id/mark-paid ────────────────────────────────────────
// Client: mark their own invoice as paid
export async function clientMarkPaid(req, res) {
  try {
    const profiles = await ClientProfile.find({ $or: [{ userId: req.user._id }, { email: req.user.email }] });
    const profileIds = profiles.map(p => p._id);
    const invoice = await Invoice.findOne({ _id: req.params.id, clientId: { $in: profileIds } });
    if (!invoice) return R.notFound(res, "Invoice not found");

    if (invoice.status === "Paid") return R.badRequest(res, "Invoice is already paid");
    if (invoice.status === "Cancelled") return R.badRequest(res, "Cannot pay a cancelled invoice");

    invoice.status = "Paid";
    invoice.paidAt = new Date();
    invoice.paidBy = req.body.paidBy || "Client portal";
    await invoice.save();

    // Notify freelancer that client paid
    await createNotification({
      userId:   invoice.freelancerId,
      type:     "invoice",
      title:    "Invoice Paid",
      message:  `Invoice ${invoice.invoiceNumber} has been marked as paid by the client.`,
      refId:    invoice._id,
      refModel: "Invoice",
    });

    R.ok(res, { invoice }, "Invoice marked as paid");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── PATCH /api/invoices/:id/dispute ──────────────────────────────────────────
// Client: request review / dispute
export async function clientDisputeInvoice(req, res) {
  try {
    const profiles = await ClientProfile.find({ $or: [{ userId: req.user._id }, { email: req.user.email }] });
    const profileIds = profiles.map(p => p._id);
    const invoice = await Invoice.findOne({ _id: req.params.id, clientId: { $in: profileIds } });
    if (!invoice) return R.notFound(res, "Invoice not found");

    if (invoice.status === "Paid") return R.badRequest(res, "Cannot dispute a paid invoice");

    invoice.status             = "Review";
    invoice.reviewNote         = req.body.note || null;
    invoice.reviewRequestedAt  = new Date();
    await invoice.save();

    // Notify freelancer of dispute
    await createNotification({
      userId:   invoice.freelancerId,
      type:     "invoice",
      title:    "Invoice Disputed",
      message:  `Invoice ${invoice.invoiceNumber} has been disputed by the client and is under review.`,
      refId:    invoice._id,
      refModel: "Invoice",
    });

    R.ok(res, { invoice }, "Review requested");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── PATCH /api/invoices/:id/resolve-review ───────────────────────────────────
// Freelancer: resolve a disputed invoice (set back to Unpaid or Paid)
export async function resolveReview(req, res) {
  try {
    const { resolution } = req.body; // "accept" | "reject"
    const invoice = await Invoice.findOne({ _id: req.params.id, freelancerId: req.user._id });
    if (!invoice) return R.notFound(res, "Invoice not found");
    if (invoice.status !== "Review") return R.badRequest(res, "Invoice is not under review");

    invoice.status    = resolution === "accept" ? "Paid" : "Unpaid";
    if (resolution === "accept") invoice.paidAt = new Date();
    invoice.reviewNote = null;
    await invoice.save();

    // Notify client of resolution
    const client = await ClientProfile.findById(invoice.clientId).select("userId");
    if (client?.userId) {
      await createNotification({
        userId:   client.userId,
        type:     "invoice",
        title:    resolution === "accept" ? "Invoice Dispute Accepted" : "Invoice Dispute Rejected",
        message:  resolution === "accept"
          ? `Your dispute for invoice ${invoice.invoiceNumber} was accepted and marked as paid.`
          : `Your dispute for invoice ${invoice.invoiceNumber} was rejected. It remains unpaid.`,
        refId:    invoice._id,
        refModel: "Invoice",
      });
    }

    R.ok(res, { invoice }, `Review resolved — invoice ${invoice.status}`);
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── DELETE /api/invoices/:id ──────────────────────────────────────────────────
export async function deleteInvoice(req, res) {
  try {
    const invoice = await Invoice.findOne({ _id: req.params.id, freelancerId: req.user._id });
    if (!invoice) return R.notFound(res, "Invoice not found");
    if (invoice.status === "Paid") return R.badRequest(res, "Cannot delete a paid invoice");

    await invoice.deleteOne();
    R.ok(res, {}, "Invoice deleted");
  } catch (err) {
    R.serverError(res, err);
  }
}
