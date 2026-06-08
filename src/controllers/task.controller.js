import Project       from "../models/Project.model.js";
import ClientProfile from "../models/ClientProfile.model.js";
import * as R        from "../utils/response.js";

// ── Helper: find project owned by requester ───────────────────────────────────
async function getOwnedProject(projectId, userId, role) {
  if (role === "freelancer") {
    return Project.findOne({ _id: projectId, freelancerId: userId });
  }
  // Client: find their profile first, then check project belongs to them
  const profile = await ClientProfile.findOne({ userId });
  if (!profile) return null;
  return Project.findOne({ _id: projectId, clientId: profile._id });
}

// ── GET /api/tasks  (all tasks across all projects for the freelancer) ─────────
export async function listAllTasks(req, res) {
  try {
    // Auto-mark overdue: any Pending/In-Progress task past its due date
    const now = new Date();
    await Project.updateMany(
      { freelancerId: req.user._id, "tasks.due": { $lt: now }, "tasks.status": { $in: ["Pending", "In Progress"] } },
      { $set: { "tasks.$[t].status": "Overdue" } },
      { arrayFilters: [{ "t.due": { $lt: now }, "t.status": { $in: ["Pending", "In Progress"] } }] }
    );
    const { status, projectId, search, page = 1, limit = 100 } = req.query;

    const projectQuery = { freelancerId: req.user._id };
    if (projectId) projectQuery._id = projectId;

    const projects = await Project.find(projectQuery)
      .populate("clientId", "name avatar color")
      .select("name clientId tasks");

    let tasks = projects.flatMap(p =>
      p.tasks.map(t => ({
        ...t.toObject(),
        projectId:   p._id,
        projectName: p.name,
        client:      p.clientId,
      }))
    );

    if (status)  tasks = tasks.filter(t => t.status === status);
    if (search)  tasks = tasks.filter(t => t.text.toLowerCase().includes(search.toLowerCase()));

    // Sort: overdue first, then by due date
    tasks.sort((a, b) => {
      const order = { Overdue: 0, "In Progress": 1, Pending: 2, Done: 3 };
      if (order[a.status] !== order[b.status]) return order[a.status] - order[b.status];
      if (a.due && b.due) return new Date(a.due) - new Date(b.due);
      return 0;
    });

    const total  = tasks.length;
    const paged  = tasks.slice((page - 1) * limit, page * limit);

    R.ok(res, { tasks: paged, meta: { total, page: Number(page), limit: Number(limit) } }, "Tasks fetched");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── GET /api/tasks/project/:projectId ─────────────────────────────────────────
export async function listProjectTasks(req, res) {
  try {
    const project = await getOwnedProject(req.params.projectId, req.user._id, req.user.role);
    if (!project) return R.notFound(res, "Project not found");

    const { status } = req.query;
    const tasks = status
      ? project.tasks.filter(t => t.status === status)
      : project.tasks;

    R.ok(res, { tasks, projectId: project._id, projectName: project.name }, "Tasks fetched");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── POST /api/tasks/project/:projectId ───────────────────────────────────────
export async function addTask(req, res) {
  try {
    const project = await Project.findOne({ _id: req.params.projectId, freelancerId: req.user._id });
    if (!project) return R.notFound(res, "Project not found");

    const { text, due, order, assignedTo } = req.body;
    project.tasks.push({ text, due: due || null, order: order ?? project.tasks.length, assignedTo });
    await project.save();

    const task = project.tasks[project.tasks.length - 1];
    R.created(res, { task, projectId: project._id }, "Task created");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── PATCH /api/tasks/project/:projectId/:taskId ───────────────────────────────
export async function updateTask(req, res) {
  try {
    const project = await Project.findOne({ _id: req.params.projectId, freelancerId: req.user._id });
    if (!project) return R.notFound(res, "Project not found");

    const task = project.tasks.id(req.params.taskId);
    if (!task) return R.notFound(res, "Task not found");

    const allowed = ["text", "status", "due", "order", "assignedTo"];
    allowed.forEach(k => { if (req.body[k] !== undefined) task[k] = req.body[k]; });

    await project.save();
    R.ok(res, { task, projectId: project._id }, "Task updated");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── PATCH /api/tasks/project/:projectId/:taskId/status ───────────────────────
// Quick status-only update — used by kanban drag-and-drop
export async function updateTaskStatus(req, res) {
  try {
    const project = await Project.findOne({ _id: req.params.projectId, freelancerId: req.user._id });
    if (!project) return R.notFound(res, "Project not found");

    const task = project.tasks.id(req.params.taskId);
    if (!task) return R.notFound(res, "Task not found");

    const { status } = req.body;
    const validStatuses = ["Pending", "In Progress", "Done", "Overdue"];
    if (!validStatuses.includes(status)) return R.badRequest(res, "Invalid status");

    task.status = status;
    await project.save();
    R.ok(res, { task, progress: project.progress, taskSummary: project.taskSummary }, "Task status updated");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── DELETE /api/tasks/project/:projectId/:taskId ──────────────────────────────
export async function deleteTask(req, res) {
  try {
    const project = await Project.findOne({ _id: req.params.projectId, freelancerId: req.user._id });
    if (!project) return R.notFound(res, "Project not found");

    const task = project.tasks.id(req.params.taskId);
    if (!task) return R.notFound(res, "Task not found");

    task.deleteOne();
    await project.save();
    R.ok(res, { projectId: project._id }, "Task deleted");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── PATCH /api/tasks/project/:projectId/reorder ───────────────────────────────
// Body: { tasks: [{ id, order }] } — saves new order for all tasks in one call
export async function reorderTasks(req, res) {
  try {
    const project = await Project.findOne({ _id: req.params.projectId, freelancerId: req.user._id });
    if (!project) return R.notFound(res, "Project not found");

    const { tasks } = req.body; // [{ id: "...", order: 0 }, ...]
    if (!Array.isArray(tasks)) return R.badRequest(res, "tasks array required");

    tasks.forEach(({ id, order, status }) => {
      const t = project.tasks.id(id);
      if (t) {
        if (order  !== undefined) t.order  = order;
        if (status !== undefined) t.status = status;
      }
    });

    await project.save();
    R.ok(res, { tasks: project.tasks }, "Tasks reordered");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── PATCH /api/tasks/project/:projectId/bulk-status ──────────────────────────
// Body: { taskIds: [...], status: "Done" }
export async function bulkUpdateStatus(req, res) {
  try {
    const project = await Project.findOne({ _id: req.params.projectId, freelancerId: req.user._id });
    if (!project) return R.notFound(res, "Project not found");

    const { taskIds, status } = req.body;
    if (!Array.isArray(taskIds) || !status) return R.badRequest(res, "taskIds array and status required");

    taskIds.forEach(id => {
      const t = project.tasks.id(id);
      if (t) t.status = status;
    });

    await project.save();
    R.ok(res, { tasks: project.tasks, progress: project.progress }, "Bulk status updated");
  } catch (err) {
    R.serverError(res, err);
  }
}
