import { Router } from "express";
import { body } from "express-validator";
import * as C from "../controllers/invoice.controller.js";
import {
  protect,
  freelancerOnly,
  clientOnly,
} from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js";

/**
 * @swagger
 * tags:
 *   - name: Invoices
 *     description: Invoice management for freelancers and clients
 */

const r = Router();
r.use(protect);

/**
 * @swagger
 * /invoices/client/me:
 *   get:
 *     summary: Get client's invoices
 *     tags: [Invoices]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of client invoices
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
 *                     $ref: '#/components/schemas/Invoice'
 */
r.get("/client/me", clientOnly, C.getClientInvoices);

/**
 * @swagger
 * /invoices/client/me/{id}:
 *   get:
 *     summary: Get client invoice by ID
 *     tags: [Invoices]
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
 *         description: Invoice details
 */
r.get("/client/me/:id", clientOnly, C.getClientInvoiceById);

/**
 * @swagger
 * /invoices/client/me/{id}/mark-paid:
 *   patch:
 *     summary: Mark invoice as paid (client)
 *     tags: [Invoices]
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
 *               paidBy:
 *                 type: string
 *                 maxLength: 100
 *     responses:
 *       200:
 *         description: Invoice marked as paid
 */
r.patch(
  "/client/me/:id/mark-paid",
  clientOnly,
  body("paidBy").optional().trim().isLength({ max: 100 }),
  validate,
  C.clientMarkPaid,
);

/**
 * @swagger
 * /invoices/client/me/{id}/dispute:
 *   patch:
 *     summary: Dispute an invoice (client)
 *     tags: [Invoices]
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
 *               note:
 *                 type: string
 *                 maxLength: 1000
 *     responses:
 *       200:
 *         description: Invoice disputed
 */
r.patch(
  "/client/me/:id/dispute",
  clientOnly,
  body("note").optional().trim().isLength({ max: 1000 }),
  validate,
  C.clientDisputeInvoice,
);

/**
 * @swagger
 * /invoices:
 *   get:
 *     summary: List all invoices (freelancer only)
 *     tags: [Invoices]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of freelancer invoices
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
 *                     $ref: '#/components/schemas/Invoice'
 */
r.get("/", freelancerOnly, C.listInvoices);

/**
 * @swagger
 * /invoices/{id}:
 *   get:
 *     summary: Get invoice details
 *     tags: [Invoices]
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
 *         description: Invoice details
 */
r.get("/:id", freelancerOnly, C.getInvoice);

/**
 * @swagger
 * /invoices:
 *   post:
 *     summary: Create a new invoice
 *     tags: [Invoices]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [clientId, items, dueDate]
 *             properties:
 *               clientId:
 *                 type: string
 *               projectId:
 *                 type: string
 *               items:
 *                 type: array
 *                 minItems: 1
 *                 items:
 *                   type: object
 *                   required: [desc, qty, rate]
 *                   properties:
 *                     desc:
 *                       type: string
 *                     qty:
 *                       type: number
 *                       minimum: 0.01
 *                     rate:
 *                       type: number
 *                       minimum: 0
 *               tax:
 *                 type: number
 *                 minimum: 0
 *                 maximum: 100
 *               dueDate:
 *                 type: string
 *                 format: date-time
 *               notes:
 *                 type: string
 *                 maxLength: 2000
 *             example:
 *               clientId: "507f1f77bcf86cd799439011"
 *               items:
 *                 - desc: "Web Design"
 *                   qty: 40
 *                   rate: 50
 *               tax: 10
 *               dueDate: "2024-06-15T00:00:00Z"
 *               notes: "Payment due within 30 days"
 *     responses:
 *       201:
 *         description: Invoice created successfully
 */
r.post(
  "/",
  freelancerOnly,
  [
    body("clientId")
      .notEmpty()
      .isMongoId()
      .withMessage("Valid client ID required"),
    body("projectId").optional().isMongoId(),
    body("items")
      .isArray({ min: 1 })
      .withMessage("At least one line item required"),
    body("items.*.desc")
      .trim()
      .notEmpty()
      .withMessage("Item description required"),
    body("items.*.qty")
      .isFloat({ min: 0.01 })
      .withMessage("Quantity must be > 0"),
    body("items.*.rate").isFloat({ min: 0 }).withMessage("Rate must be >= 0"),
    body("tax").optional().isFloat({ min: 0, max: 100 }),
    body("dueDate").isISO8601().withMessage("Valid due date required"),
    body("notes").optional().trim().isLength({ max: 2000 }),
  ],
  validate,
  C.createInvoice,
);

/**
 * @swagger
 * /invoices/{id}:
 *   patch:
 *     summary: Update invoice details
 *     tags: [Invoices]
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
 *               items:
 *                 type: array
 *                 minItems: 1
 *               tax:
 *                 type: number
 *               dueDate:
 *                 type: string
 *               notes:
 *                 type: string
 *     responses:
 *       200:
 *         description: Invoice updated successfully
 */
r.patch(
  "/:id",
  freelancerOnly,
  [
    body("items").optional().isArray({ min: 1 }),
    body("items.*.desc").optional().trim().notEmpty(),
    body("items.*.qty").optional().isFloat({ min: 0.01 }),
    body("items.*.rate").optional().isFloat({ min: 0 }),
    body("tax").optional().isFloat({ min: 0, max: 100 }),
    body("dueDate").optional().isISO8601(),
    body("notes").optional().trim().isLength({ max: 2000 }),
  ],
  validate,
  C.updateInvoice,
);

/**
 * @swagger
 * /invoices/{id}/status:
 *   patch:
 *     summary: Update invoice status
 *     tags: [Invoices]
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
 *             required: [status]
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [Unpaid, Paid, Review, Cancelled]
 *               paidBy:
 *                 type: string
 *     responses:
 *       200:
 *         description: Invoice status updated
 */
r.patch(
  "/:id/status",
  freelancerOnly,
  [
    body("status")
      .isIn(["Unpaid", "Paid", "Review", "Cancelled"])
      .withMessage("Invalid status"),
    body("paidBy").optional().trim().isLength({ max: 100 }),
  ],
  validate,
  C.updateInvoiceStatus,
);

/**
 * @swagger
 * /invoices/{id}/resolve-review:
 *   patch:
 *     summary: Resolve invoice review (accept or reject)
 *     tags: [Invoices]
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
 *             required: [resolution]
 *             properties:
 *               resolution:
 *                 type: string
 *                 enum: [accept, reject]
 *     responses:
 *       200:
 *         description: Review resolved
 */
r.patch(
  "/:id/resolve-review",
  freelancerOnly,
  body("resolution")
    .isIn(["accept", "reject"])
    .withMessage("resolution must be accept or reject"),
  validate,
  C.resolveReview,
);

/**
 * @swagger
 * /invoices/{id}:
 *   delete:
 *     summary: Delete an invoice
 *     tags: [Invoices]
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
 *         description: Invoice deleted successfully
 */
r.delete("/:id", freelancerOnly, C.deleteInvoice);

export default r;
