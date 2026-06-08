import ClientProfile from "../models/ClientProfile.model.js";
import Project       from "../models/Project.model.js";
import Invoice       from "../models/Invoice.model.js";
import * as R        from "../utils/response.js";

// ── GET /api/clients ──────────────────────────────────────────────────────────
export async function listClients(req, res) {
  try {
    const { search, page = 1, limit = 50 } = req.query;
    const query = { freelancerId: req.user._id };
    if (search) {
      query.$or = [
        { name:  { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { phone: { $regex: search, $options: "i" } },
      ];
    }
    const [clients, total] = await Promise.all([
      ClientProfile.find(query)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(Number(limit)),
      ClientProfile.countDocuments(query),
    ]);
    R.ok(res, { clients, meta: { total, page: Number(page), limit: Number(limit) } }, "Clients fetched");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── GET /api/clients/:id ──────────────────────────────────────────────────────
export async function getClient(req, res) {
  try {
    const client = await ClientProfile.findOne({ _id: req.params.id, freelancerId: req.user._id });
    if (!client) return R.notFound(res, "Client not found");

    // Attach project & invoice summary
    const [projects, invoices] = await Promise.all([
      Project.find({ clientId: client._id }).select("name status budget deadline progress"),
      Invoice.find({ clientId: client._id }).select("invoiceNumber amount status dueDate"),
    ]);

    R.ok(res, { client, projects, invoices }, "Client fetched");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── POST /api/clients ─────────────────────────────────────────────────────────
export async function createClient(req, res) {
  try {
    const { name, email, phone, notes, color, tags } = req.body;
    const client = await ClientProfile.create({
      freelancerId: req.user._id,
      name, email, phone, notes, color, tags,
    });
    R.created(res, { client }, "Client created");
  } catch (err) {
    if (err.code === 11000) return R.conflict(res, "A client with this email already exists");
    R.serverError(res, err);
  }
}

// ── PATCH /api/clients/:id ────────────────────────────────────────────────────
export async function updateClient(req, res) {
  try {
    const allowed = ["name", "email", "phone", "notes", "color", "tags"];
    const updates = {};
    allowed.forEach(k => { if (req.body[k] !== undefined) updates[k] = req.body[k]; });

    const client = await ClientProfile.findOneAndUpdate(
      { _id: req.params.id, freelancerId: req.user._id },
      updates,
      { new: true, runValidators: true }
    );
    if (!client) return R.notFound(res, "Client not found");
    R.ok(res, { client }, "Client updated");
  } catch (err) {
    if (err.code === 11000) return R.conflict(res, "Email already used by another client");
    R.serverError(res, err);
  }
}

// ── DELETE /api/clients/:id ───────────────────────────────────────────────────
export async function deleteClient(req, res) {
  try {
    const client = await ClientProfile.findOneAndDelete({ _id: req.params.id, freelancerId: req.user._id });
    if (!client) return R.notFound(res, "Client not found");
    R.ok(res, {}, "Client deleted");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── GET /api/clients/portal/me ────────────────────────────────────────────────
// Client portal: get own profile
export async function getMyClientProfile(req, res) {
  try {
    const profile = await ClientProfile.findOne({ userId: req.user._id })
      .populate("freelancerId", "name businessName email avatarColor");
    if (!profile) return R.notFound(res, "Client profile not found");
    R.ok(res, { profile }, "Profile fetched");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── PATCH /api/clients/portal/me ──────────────────────────────────────────────
// Client portal: update own profile
export async function updateMyClientProfile(req, res) {
  try {
    const allowed = ["phone", "notes"];
    const updates = {};
    allowed.forEach(k => { if (req.body[k] !== undefined) updates[k] = req.body[k]; });

    const profile = await ClientProfile.findOneAndUpdate(
      { userId: req.user._id },
      updates,
      { new: true, runValidators: true }
    );
    if (!profile) return R.notFound(res, "Client profile not found");
    R.ok(res, { profile }, "Profile updated");
  } catch (err) {
    R.serverError(res, err);
  }
}
