import { Router } from "express";
import { body } from "express-validator";
import * as C from "../controllers/project.controller.js";
import {
  protect,
  freelancerOnly,
  clientOnly,
} from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js";

/**
 * @swagger
 * tags:
 *   - name: Projects
 *     description: Project management for freelancers and clients
 */

const r = Router();
r.use(protect);

/**
 * @swagger
 * /projects/client/me:
 *   get:
 *     summary: Get client's own projects
 *     tags: [Projects]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of client's projects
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
 *                     $ref: '#/components/schemas/Project'
 */
r.get("/client/me", clientOnly, C.getClientProjects);

/**
 * @swagger
 * /projects/client/{id}:
 *   get:
 *     summary: Get client's project by ID
 *     tags: [Projects]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Project details
 */
r.get("/client/:id", clientOnly, C.getClientProjectById);

/**
 * @swagger
 * /projects:
 *   get:
 *     summary: List all projects (freelancer only)
 *     tags: [Projects]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of freelancer's projects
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
 *                     $ref: '#/components/schemas/Project'
 */
r.get("/", freelancerOnly, C.listProjects);

/**
 * @swagger
 * /projects/{id}:
 *   get:
 *     summary: Get project details
 *     tags: [Projects]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Project details
 */
r.get("/:id", freelancerOnly, C.getProject);

/**
 * @swagger
 * /projects:
 *   post:
 *     summary: Create a new project
 *     tags: [Projects]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, clientId]
 *             properties:
 *               name:
 *                 type: string
 *                 maxLength: 200
 *               clientId:
 *                 type: string
 *               budget:
 *                 type: number
 *                 minimum: 0
 *               deadline:
 *                 type: string
 *                 format: date-time
 *               description:
 *                 type: string
 *                 maxLength: 2000
 *               currency:
 *                 type: string
 *                 minLength: 3
 *                 maxLength: 3
 *               tags:
 *                 type: array
 *                 items:
 *                   type: string
 *             example:
 *               name: Website Redesign
 *               clientId: "507f1f77bcf86cd799439011"
 *               budget: 5000
 *               deadline: "2024-06-30T00:00:00Z"
 *               description: Complete website redesign
 *               currency: USD
 *               tags: [web, design]
 *     responses:
 *       201:
 *         description: Project created successfully
 */
r.post(
  "/",
  freelancerOnly,
  [
    body("name")
      .trim()
      .notEmpty()
      .withMessage("Name required")
      .isLength({ max: 200 }),
    body("clientId").notEmpty().withMessage("Client ID required").isMongoId(),
    body("budget")
      .optional()
      .isFloat({ min: 0 })
      .withMessage("Budget must be a positive number"),
    body("deadline")
      .optional()
      .isISO8601()
      .withMessage("Invalid deadline date"),
    body("description").optional().trim().isLength({ max: 2000 }),
    body("currency").optional().isLength({ min: 3, max: 3 }),
    body("tags").optional().isArray(),
  ],
  validate,
  C.createProject,
);

/**
 * @swagger
 * /projects/{id}:
 *   patch:
 *     summary: Update project details
 *     tags: [Projects]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: id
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
 *               name:
 *                 type: string
 *                 maxLength: 200
 *               status:
 *                 type: string
 *                 enum: [Pending, In Progress, Done, Overdue, Cancelled]
 *               budget:
 *                 type: number
 *                 minimum: 0
 *               deadline:
 *                 type: string
 *                 format: date-time
 *               description:
 *                 type: string
 *               clientId:
 *                 type: string
 *               tags:
 *                 type: array
 *     responses:
 *       200:
 *         description: Project updated successfully
 */
r.patch(
  "/:id",
  freelancerOnly,
  [
    body("name").optional().trim().notEmpty().isLength({ max: 200 }),
    body("status")
      .optional()
      .isIn(["Pending", "In Progress", "Done", "Overdue", "Cancelled"]),
    body("budget").optional().isFloat({ min: 0 }),
    body("deadline").optional().isISO8601(),
    body("description").optional().trim().isLength({ max: 2000 }),
    body("clientId").optional().isMongoId(),
    body("tags").optional().isArray(),
  ],
  validate,
  C.updateProject,
);

/**
 * @swagger
 * /projects/{id}:
 *   delete:
 *     summary: Delete a project
 *     tags: [Projects]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Project deleted successfully
 */
r.delete("/:id", freelancerOnly, C.deleteProject);

export default r;
