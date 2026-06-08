import Project        from "../models/Project.model.js";
import Invoice        from "../models/Invoice.model.js";
import Appointment    from "../models/Appointment.model.js";
import ClientProfile  from "../models/ClientProfile.model.js";
import * as R         from "../utils/response.js";

// ── GET /api/dashboard/freelancer ─────────────────────────────────────────────
export async function freelancerDashboard(req, res) {
  try {
    const fid = req.user._id;
    const now  = new Date();
    const plus48 = new Date(now.getTime() + 48 * 3600 * 1000);
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [
      projects,
      invoices,
      upcoming48,
      allClients,
      monthRevenue,
    ] = await Promise.all([
      Project.find({ freelancerId: fid })
        .populate("clientId", "name avatar color")
        .select("name status budget deadline tasks clientId"),
      Invoice.find({ freelancerId: fid })
        .populate("clientId", "name avatar")
        .select("invoiceNumber amount status dueDate clientId issueDate"),
      Appointment.find({
        freelancerId: fid,
        date: { $gte: now, $lte: plus48 },
        status: { $nin: ["Cancelled"] },
      })
        .populate("clientId", "name avatar")
        .sort({ date: 1, time: 1 }),
      ClientProfile.countDocuments({ freelancerId: fid }),
      Invoice.aggregate([
        {
          $match: {
            freelancerId: fid,
            status:       "Paid",
            paidAt:       { $gte: startOfMonth },
          },
        },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ]),
    ]);

    // ── Derived stats ────────────────────────────────────────────────────────
    const activeProjects  = projects.filter(p => p.status === "In Progress").length;
    const overdueProjects = projects.filter(p => p.status === "Overdue").length;

    // Flatten tasks with project context attached (fixes projectName lookup)
    const allTasksWithCtx = projects.flatMap(p =>
      p.tasks.map(t => ({
        ...t.toObject(),
        projectName: p.name,
        projectId:   p._id,
        clientName:  p.clientId?.name || "",
      }))
    );
    const overdueTasks = allTasksWithCtx.filter(t => t.status === "Overdue");
    const pendingTasks = allTasksWithCtx.filter(t => t.status === "Pending" || t.status === "In Progress");

    const unpaidInvoices  = invoices.filter(i => i.status === "Unpaid");
    const reviewInvoices  = invoices.filter(i => i.status === "Review");
    const unpaidTotal     = unpaidInvoices.reduce((s, i) => s + i.amount, 0);
    const monthlyRevenue  = monthRevenue[0]?.total || 0;

    // Project health (progress %s)
    const projectHealth = projects.map(p => ({
      _id:      p._id,
      name:     p.name,
      status:   p.status,
      client:   p.clientId,
      deadline: p.deadline,
      budget:   p.budget,
      progress: p.tasks.length
        ? Math.round(p.tasks.filter(t => t.status === "Done").length / p.tasks.length * 100)
        : 0,
      taskSummary: {
        total:       p.tasks.length,
        Done:        p.tasks.filter(t => t.status === "Done").length,
        "In Progress": p.tasks.filter(t => t.status === "In Progress").length,
        Pending:     p.tasks.filter(t => t.status === "Pending").length,
        Overdue:     p.tasks.filter(t => t.status === "Overdue").length,
      },
    }));

    R.ok(res, {
      stats: {
        activeProjects,
        overdueProjects,
        totalProjects:    projects.length,
        totalClients:     allClients,
        upcoming48Count:  upcoming48.length,
        unpaidTotal,
        unpaidCount:      unpaidInvoices.length,
        reviewCount:      reviewInvoices.length,
        overdueTaskCount: overdueTasks.length,
        pendingTaskCount: pendingTasks.length,
        monthlyRevenue,
      },
      upcoming48,
      pendingTasks: pendingTasks.slice(0, 8),
      recentInvoices: invoices
        .sort((a, b) => new Date(b.issueDate) - new Date(a.issueDate))
        .slice(0, 5),
      projectHealth,
    }, "Dashboard data fetched");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── GET /api/dashboard/client ─────────────────────────────────────────────────
// ── GET /api/dashboard/client ─────────────────────────────────────────────────
export async function clientDashboard(req, res) {
  try {
    // Collect ALL ClientProfile docs for this user (multi-freelancer support)
    const byUserId = await ClientProfile.find({ userId: req.user._id })
      .populate("freelancerId", "name businessName email avatarColor");

    // Also match by email for unlinked profiles and auto-link them
    const byEmail = await ClientProfile.find({ email: req.user.email, userId: null });
    if (byEmail.length) {
      await ClientProfile.updateMany(
        { _id: { $in: byEmail.map(p => p._id) } },
        { userId: req.user._id }
      );
    }

    const allProfiles = [...byUserId, ...byEmail];
    const profileIds  = [...new Set(allProfiles.map(p => String(p._id)))];
    const profile     = byUserId[0] ?? null;

    if (!profileIds.length) {
      return R.ok(res, {
        profile: null,
        stats: { activeProjects: 0, totalProjects: 0, paidTotal: 0, unpaidTotal: 0, unpaidCount: 0, nextAppointment: null },
        projectProgress: [], upcomingAppointments: [], recentInvoices: [],
      }, "No active client profile found");
    }

    const now = new Date();

    const [projects, invoices, appointments] = await Promise.all([
      Project.find({ clientId: { $in: profileIds } })
        .select("name status budget deadline description tasks"),
      Invoice.find({ clientId: { $in: profileIds } })
        .select("invoiceNumber amount status issueDate dueDate paidAt items"),
      Appointment.find({
        clientId: { $in: profileIds },
        date: { $gte: now },
        status: { $nin: ["Cancelled"] },
      })
        .populate("freelancerId", "name businessName avatarColor")
        .sort({ date: 1, time: 1 })
        .limit(5),
    ]);

    const activeProjects = projects.filter(p => p.status === "In Progress").length;
    const paidTotal      = invoices.filter(i => i.status === "Paid").reduce((s, i) => s + i.amount, 0);
    const unpaidTotal    = invoices.filter(i => i.status === "Unpaid").reduce((s, i) => s + i.amount, 0);

    const projectProgress = projects.map(p => ({
      _id: p._id, name: p.name, status: p.status,
      description: p.description, budget: p.budget, deadline: p.deadline,
      progress: p.tasks.length
        ? Math.round(p.tasks.filter(t => t.status === "Done").length / p.tasks.length * 100)
        : 0,
      taskSummary: {
        total:   p.tasks.length,
        done:    p.tasks.filter(t => t.status === "Done").length,
        pending: p.tasks.filter(t => t.status !== "Done").length,
      },
      tasks: p.tasks.map(t => ({ _id: t._id, text: t.text, status: t.status, due: t.due })),
    }));

    R.ok(res, {
      profile,
      stats: {
        activeProjects,
        totalProjects:   projects.length,
        paidTotal,
        unpaidTotal,
        unpaidCount:     invoices.filter(i => i.status === "Unpaid").length,
        nextAppointment: appointments[0] || null,
      },
      projectProgress,
      upcomingAppointments: appointments,
      recentInvoices: invoices
        .sort((a, b) => new Date(b.issueDate) - new Date(a.issueDate))
        .slice(0, 5),
    }, "Client dashboard fetched");
  } catch (err) {
    R.serverError(res, err);
  }
}
