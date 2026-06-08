import Project       from "../models/Project.model.js";
import Invoice       from "../models/Invoice.model.js";
import ClientProfile from "../models/ClientProfile.model.js";
import { createNotification } from "./notification.controller.js";
import * as R        from "../utils/response.js";

// ── helpers ───────────────────────────────────────────────────────────────────
async function ownsProject(freelancerId, projectId) {
  return Project.findOne({ _id: projectId, freelancerId });
}

// ── GET /api/projects ─────────────────────────────────────────────────────────
export async function listProjects(req, res) {
  try {
    const { status, clientId, search, page = 1, limit = 50 } = req.query;
    const query = { freelancerId: req.user._id };

    if (status)   query.status   = status;
    if (clientId) query.clientId = clientId;
    if (search)   query.name     = { $regex: search, $options: "i" };

    const [projects, total] = await Promise.all([
      Project.find(query)
        .populate("clientId", "name email avatar color")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(Number(limit)),
      Project.countDocuments(query),
    ]);

    R.ok(res, { projects, meta: { total, page: Number(page), limit: Number(limit) } }, "Projects fetched");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── GET /api/projects/:id ─────────────────────────────────────────────────────
export async function getProject(req, res) {
  try {
    const project = await Project.findOne({ _id: req.params.id, freelancerId: req.user._id })
      .populate("clientId", "name email avatar color phone");
    if (!project) return R.notFound(res, "Project not found");
    R.ok(res, { project }, "Project fetched");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── GET /api/projects/client/me ───────────────────────────────────────────────
// Client portal: get their own projects across all freelancer relationships
export async function getClientProjects(req, res) {
  try {
    const profiles = await ClientProfile.find({
      $or: [{ userId: req.user._id }, { email: req.user.email }]
    });
    if (!profiles.length) return R.ok(res, { projects: [] }, "No projects");

    const profileIds = profiles.map(p => p._id);
    const { status } = req.query;
    const query = { clientId: { $in: profileIds } };
    if (status) query.status = status;

    const projects = await Project.find(query)
      .populate("freelancerId", "name businessName avatarColor")
      .sort({ createdAt: -1 });

    R.ok(res, { projects }, "Projects fetched");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── GET /api/projects/client/:id ──────────────────────────────────────────────
// Client portal: get a single project by ID
export async function getClientProjectById(req, res) {
  try {
    const profiles = await ClientProfile.find({
      $or: [{ userId: req.user._id }, { email: req.user.email }]
    });
    const profileIds = profiles.map(p => p._id);

    const project = await Project.findOne({ _id: req.params.id, clientId: { $in: profileIds } })
      .populate("freelancerId", "name businessName email avatarColor");
    if (!project) return R.notFound(res, "Project not found");

    // Attach linked invoices
    const invoices = await Invoice.find({ projectId: project._id })
      .select("invoiceNumber amount status issueDate dueDate paidAt");

    R.ok(res, { project, invoices }, "Project fetched");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── POST /api/projects ────────────────────────────────────────────────────────
export async function createProject(req, res) {
  try {
    const { name, clientId, budget, deadline, description, currency, tags } = req.body;

    // Verify client belongs to this freelancer
    const client = await ClientProfile.findOne({ _id: clientId, freelancerId: req.user._id });
    if (!client) return R.notFound(res, "Client not found");

    const project = await Project.create({
      freelancerId: req.user._id,
      clientId, name, budget, deadline, description, currency, tags,
    });

    const populated = await project.populate("clientId", "name email avatar color");

    // Notify client: new project created
    if (populated.clientId?.userId) {
      await createNotification({
        userId:   populated.clientId.userId,
        type:     "project",
        title:    "New Project Created",
        message:  `A new project "${project.name}" has been created for you.`,
        refId:    project._id,
        refModel: "Project",
      });
    }

    R.created(res, { project: populated }, "Project created");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── PATCH /api/projects/:id ───────────────────────────────────────────────────
export async function updateProject(req, res) {
  try {
    const allowed = ["name", "description", "status", "budget", "deadline", "currency", "tags", "clientId"];
    const updates = {};
    allowed.forEach(k => { if (req.body[k] !== undefined) updates[k] = req.body[k]; });

    const project = await Project.findOneAndUpdate(
      { _id: req.params.id, freelancerId: req.user._id },
      updates,
      { new: true, runValidators: true }
    ).populate("clientId", "name email avatar color");

    if (!project) return R.notFound(res, "Project not found");

    // Notify client if status changed
    if (updates.status && project.clientId?.userId) {
      await createNotification({
        userId:   project.clientId.userId,
        type:     "project",
        title:    "Project Status Updated",
        message:  `Project "${project.name}" status changed to ${updates.status}.`,
        refId:    project._id,
        refModel: "Project",
      });
    }

    R.ok(res, { project }, "Project updated");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── DELETE /api/projects/:id ──────────────────────────────────────────────────
export async function deleteProject(req, res) {
  try {
    const project = await Project.findOneAndDelete({ _id: req.params.id, freelancerId: req.user._id });
    if (!project) return R.notFound(res, "Project not found");
    R.ok(res, {}, "Project deleted");
  } catch (err) {
    R.serverError(res, err);
  }
}
