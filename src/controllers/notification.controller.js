import Notification from "../models/Notification.model.js";
import * as R        from "../utils/response.js";

// ── GET /api/notifications ────────────────────────────────────────────────────
export async function listNotifications(req, res) {
  try {
    const { filter = "all", page = 1, limit = 20 } = req.query;
    const query = { userId: req.user._id };

    if (filter === "unread") query.read = false;
    if (["invoice", "project", "appointment", "security", "system"].includes(filter)) {
      query.type = filter;
    }

    const [notifications, total, unreadCount] = await Promise.all([
      Notification.find(query)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(Number(limit)),
      Notification.countDocuments(query),
      Notification.countDocuments({ userId: req.user._id, read: false }),
    ]);

    R.ok(res, { notifications, meta: { total, page: Number(page), limit: Number(limit), unreadCount } }, "Notifications fetched");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── PATCH /api/notifications/:id/read ────────────────────────────────────────
export async function markOneRead(req, res) {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { read: true, readAt: new Date() },
      { new: true }
    );
    if (!notification) return R.notFound(res, "Notification not found");
    R.ok(res, { notification }, "Marked as read");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── PATCH /api/notifications/read-all ────────────────────────────────────────
export async function markAllRead(req, res) {
  try {
    await Notification.updateMany(
      { userId: req.user._id, read: false },
      { read: true, readAt: new Date() }
    );
    R.ok(res, {}, "All notifications marked as read");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── DELETE /api/notifications/:id ─────────────────────────────────────────────
export async function deleteNotification(req, res) {
  try {
    const notification = await Notification.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!notification) return R.notFound(res, "Notification not found");
    R.ok(res, {}, "Notification deleted");
  } catch (err) {
    R.serverError(res, err);
  }
}

// ── Utility: create a notification (used internally by other controllers) ─────
export async function createNotification({ userId, type, title, message, refId = null, refModel = null }) {
  return Notification.create({ userId, type, title, message, refId, refModel });
}
