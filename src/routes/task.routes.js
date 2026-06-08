import { Router } from "express";
import { body } from "express-validator";
import * as C from "../controllers/task.controller.js";
import {
  protect,
  freelancerOnly,
  anyAuth,
} from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js";

/**
 * @swagger
 * tags:
 *   - name: Tasks
 *     description: Project task management
 */

const r = Router();
r.use(protect);

/**
 * @swagger
 * /tasks:
 *   get:
 *     summary: List all tasks (freelancer board view)
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of all tasks
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Task'
 */
r.get("/", freelancerOnly, C.listAllTasks);

/**
 * @swagger
 * /tasks/project/{projectId}:
 *   get:
 *     summary: List tasks for a specific project
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: projectId
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of project tasks
 */
r.get("/project/:projectId", anyAuth, C.listProjectTasks);

/**
 * @swagger
 * /tasks/project/{projectId}:
 *   post:
 *     summary: Add a task to a project
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: projectId
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [text]
 *             properties:
 *               text:
 *                 type: string
 *                 maxLength: 500
 *               due:
 *                 type: string
 *                 format: date-time
 *               order:
 *                 type: integer
 *                 minimum: 0
 *               assignedTo:
 *                 type: string
 *                 maxLength: 100
 *             example:
 *               text: Design homepage mockup
 *               due: "2024-05-15T00:00:00Z"
 *               order: 1
 *               assignedTo: John Doe
 *     responses:
 *       201:
 *         description: Task created successfully
 */
r.post(
  "/project/:projectId",
  freelancerOnly,
  [
    body("text")
      .trim()
      .notEmpty()
      .withMessage("Task text required")
      .isLength({ max: 500 }),
    body("due").optional().isISO8601().withMessage("Invalid due date"),
    body("order").optional().isInt({ min: 0 }),
    body("assignedTo").optional().trim().isLength({ max: 100 }),
  ],
  validate,
  C.addTask,
);

/**
 * @swagger
 * /tasks/project/{projectId}/reorder:
 *   patch:
 *     summary: Reorder tasks in a project
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: projectId
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [tasks]
 *             properties:
 *               tasks:
 *                 type: array
 *                 minItems: 1
 *                 items:
 *                   type: object
 *     responses:
 *       200:
 *         description: Tasks reordered successfully
 */
r.patch(
  "/project/:projectId/reorder",
  freelancerOnly,
  body("tasks").isArray({ min: 1 }).withMessage("tasks array required"),
  validate,
  C.reorderTasks,
);

/**
 * @swagger
 * /tasks/project/{projectId}/bulk-status:
 *   patch:
 *     summary: Update status for multiple tasks
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: projectId
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [taskIds, status]
 *             properties:
 *               taskIds:
 *                 type: array
 *                 minItems: 1
 *                 items:
 *                   type: string
 *               status:
 *                 type: string
 *                 enum: [Pending, In Progress, Done, Overdue]
 *     responses:
 *       200:
 *         description: Tasks updated successfully
 */
r.patch(
  "/project/:projectId/bulk-status",
  freelancerOnly,
  [
    body("taskIds").isArray({ min: 1 }).withMessage("taskIds array required"),
    body("status")
      .isIn(["Pending", "In Progress", "Done", "Overdue"])
      .withMessage("Invalid status"),
  ],
  validate,
  C.bulkUpdateStatus,
);

/**
 * @swagger
 * /tasks/project/{projectId}/{taskId}/status:
 *   patch:
 *     summary: Update task status
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: projectId
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *       - name: taskId
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [status]
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [Pending, In Progress, Done, Overdue]
 *     responses:
 *       200:
 *         description: Task status updated
 */
r.patch(
  "/project/:projectId/:taskId/status",
  freelancerOnly,
  body("status")
    .isIn(["Pending", "In Progress", "Done", "Overdue"])
    .withMessage("Invalid status"),
  validate,
  C.updateTaskStatus,
);

/**
 * @swagger
 * /tasks/project/{projectId}/{taskId}:
 *   patch:
 *     summary: Update task details
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: projectId
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *       - name: taskId
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               text:
 *                 type: string
 *                 maxLength: 500
 *               status:
 *                 type: string
 *                 enum: [Pending, In Progress, Done, Overdue]
 *               due:
 *                 type: string
 *                 format: date-time
 *               order:
 *                 type: integer
 *               assignedTo:
 *                 type: string
 *     responses:
 *       200:
 *         description: Task updated successfully
 */
r.patch(
  "/project/:projectId/:taskId",
  freelancerOnly,
  [
    body("text").optional().trim().notEmpty().isLength({ max: 500 }),
    body("status")
      .optional()
      .isIn(["Pending", "In Progress", "Done", "Overdue"]),
    body("due").optional().isISO8601(),
    body("order").optional().isInt({ min: 0 }),
    body("assignedTo").optional().trim().isLength({ max: 100 }),
  ],
  validate,
  C.updateTask,
);

/**
 * @swagger
 * /tasks/project/{projectId}/{taskId}:
 *   delete:
 *     summary: Delete a task
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: projectId
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *       - name: taskId
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Task deleted successfully
 */
r.delete("/project/:projectId/:taskId", freelancerOnly, C.deleteTask);

export default r;
