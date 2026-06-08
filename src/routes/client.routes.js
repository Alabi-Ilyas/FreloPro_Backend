import { Router } from "express";
import { body } from "express-validator";
import * as C from "../controllers/client.controller.js";
import {
  protect,
  freelancerOnly,
  clientOnly,
} from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js";

/**
 * @swagger
 * tags:
 *   - name: Clients
 *     description: Client management (freelancer manages clients, client manages own profile)
 */

const r = Router();
r.use(protect);

/**
 * @swagger
 * /clients/portal/me:
 *   get:
 *     summary: Get client's own profile
 *     tags: [Clients]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Client profile retrieved
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Client'
 */
r.get("/portal/me", clientOnly, C.getMyClientProfile);

/**
 * @swagger
 * /clients/portal/me:
 *   patch:
 *     summary: Update client's own profile
 *     tags: [Clients]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               phone:
 *                 type: string
 *                 maxLength: 30
 *               notes:
 *                 type: string
 *                 maxLength: 2000
 *     responses:
 *       200:
 *         description: Profile updated successfully
 */
r.patch(
  "/portal/me",
  clientOnly,
  [
    body("phone").optional().trim().isLength({ max: 30 }),
    body("notes").optional().trim().isLength({ max: 2000 }),
  ],
  validate,
  C.updateMyClientProfile,
);

/**
 * @swagger
 * /clients:
 *   get:
 *     summary: List all clients (freelancer only)
 *     tags: [Clients]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of clients retrieved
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
 *                     $ref: '#/components/schemas/Client'
 */
r.get("/", freelancerOnly, C.listClients);

/**
 * @swagger
 * /clients/{id}:
 *   get:
 *     summary: Get client details
 *     tags: [Clients]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *         description: Client ID
 *     responses:
 *       200:
 *         description: Client details retrieved
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Client'
 */
r.get("/:id", freelancerOnly, C.getClient);

/**
 * @swagger
 * /clients:
 *   post:
 *     summary: Create a new client
 *     tags: [Clients]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email]
 *             properties:
 *               name:
 *                 type: string
 *                 maxLength: 150
 *               email:
 *                 type: string
 *                 format: email
 *               phone:
 *                 type: string
 *                 maxLength: 30
 *               notes:
 *                 type: string
 *                 maxLength: 2000
 *               color:
 *                 type: string
 *                 pattern: '^#[0-9A-Fa-f]{6}$'
 *               tags:
 *                 type: array
 *                 items:
 *                   type: string
 *             example:
 *               name: Acme Corp
 *               email: contact@acme.com
 *               phone: "+1234567890"
 *               notes: Important client
 *               color: "#FF5733"
 *               tags: [important, recurring]
 *     responses:
 *       201:
 *         description: Client created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Client'
 */
r.post(
  "/",
  freelancerOnly,
  [
    body("name")
      .trim()
      .notEmpty()
      .withMessage("Name required")
      .isLength({ max: 150 }),
    body("email")
      .isEmail()
      .normalizeEmail()
      .withMessage("Valid email required"),
    body("phone").optional().trim().isLength({ max: 30 }),
    body("notes").optional().trim().isLength({ max: 2000 }),
    body("color")
      .optional()
      .matches(/^#[0-9A-Fa-f]{6}$/),
    body("tags").optional().isArray(),
  ],
  validate,
  C.createClient,
);

/**
 * @swagger
 * /clients/{id}:
 *   patch:
 *     summary: Update client details
 *     tags: [Clients]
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
 *                 maxLength: 150
 *               email:
 *                 type: string
 *                 format: email
 *               phone:
 *                 type: string
 *                 maxLength: 30
 *               notes:
 *                 type: string
 *                 maxLength: 2000
 *               color:
 *                 type: string
 *                 pattern: '^#[0-9A-Fa-f]{6}$'
 *               tags:
 *                 type: array
 *     responses:
 *       200:
 *         description: Client updated successfully
 */
r.patch(
  "/:id",
  freelancerOnly,
  [
    body("name").optional().trim().notEmpty().isLength({ max: 150 }),
    body("email").optional().isEmail().normalizeEmail(),
    body("phone").optional().trim().isLength({ max: 30 }),
    body("notes").optional().isLength({ max: 2000 }),
    body("color")
      .optional()
      .matches(/^#[0-9A-Fa-f]{6}$/),
    body("tags").optional().isArray(),
  ],
  validate,
  C.updateClient,
);

/**
 * @swagger
 * /clients/{id}:
 *   delete:
 *     summary: Delete a client
 *     tags: [Clients]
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
 *         description: Client deleted successfully
 */
r.delete("/:id", freelancerOnly, C.deleteClient);

export default r;
