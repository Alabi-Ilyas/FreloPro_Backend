import { Router } from "express";
import { body } from "express-validator";
import * as C from "../controllers/availability.controller.js";
import { protect, freelancerOnly } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js";

/**
 * @swagger
 * tags:
 *   - name: Availability
 *     description: Freelancer availability management
 */

const r = Router();

/**
 * @swagger
 * /availability/{freelancerId}/public:
 *   get:
 *     summary: Get freelancer's public availability
 *     tags: [Availability]
 *     parameters:
 *       - name: freelancerId
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Freelancer availability
 */
r.get("/:freelancerId/public", C.getPublicAvailability);

r.use(protect);

/**
 * @swagger
 * /availability:
 *   get:
 *     summary: Get freelancer's availability
 *     tags: [Availability]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Availability details
 */
r.get("/", freelancerOnly, C.getAvailability);

/**
 * @swagger
 * /availability:
 *   put:
 *     summary: Update freelancer's availability
 *     tags: [Availability]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               slots:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     day:
 *                       type: string
 *                       enum: [Mon, Tue, Wed, Thu, Fri, Sat, Sun]
 *                     on:
 *                       type: boolean
 *                     start:
 *                       type: string
 *                       pattern: '^\d{2}:\d{2}$'
 *                     end:
 *                       type: string
 *                       pattern: '^\d{2}:\d{2}$'
 *               slotDuration:
 *                 type: integer
 *                 minimum: 15
 *               bufferBetween:
 *                 type: integer
 *                 minimum: 0
 *                 maximum: 60
 *               timezone:
 *                 type: string
 *                 maxLength: 60
 *               maxAdvanceDays:
 *                 type: integer
 *                 minimum: 1
 *                 maximum: 365
 *               minNoticeHours:
 *                 type: integer
 *                 minimum: 0
 *                 maximum: 72
 *     responses:
 *       200:
 *         description: Availability updated
 */
r.put(
  "/",
  freelancerOnly,
  [
    body("slots").optional().isArray(),
    body("slots.*.day")
      .optional()
      .isIn(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]),
    body("slots.*.on").optional().isBoolean(),
    body("slots.*.start")
      .optional()
      .matches(/^\d{2}:\d{2}$/),
    body("slots.*.end")
      .optional()
      .matches(/^\d{2}:\d{2}$/),
    body("slotDuration").optional().isInt({ min: 15 }),
    body("bufferBetween").optional().isInt({ min: 0, max: 60 }),
    body("timezone").optional().trim().isLength({ max: 60 }),
    body("maxAdvanceDays").optional().isInt({ min: 1, max: 365 }),
    body("minNoticeHours").optional().isInt({ min: 0, max: 72 }),
  ],
  validate,
  C.updateAvailability,
);

/**
 * @swagger
 * /availability/day:
 *   patch:
 *     summary: Update availability for a specific day
 *     tags: [Availability]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [day]
 *             properties:
 *               day:
 *                 type: string
 *                 enum: [Mon, Tue, Wed, Thu, Fri, Sat, Sun]
 *               on:
 *                 type: boolean
 *               start:
 *                 type: string
 *                 pattern: '^\d{2}:\d{2}$'
 *               end:
 *                 type: string
 *                 pattern: '^\d{2}:\d{2}$'
 *     responses:
 *       200:
 *         description: Day availability updated
 */
r.patch(
  "/day",
  freelancerOnly,
  [
    body("day")
      .isIn(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"])
      .withMessage("Invalid day"),
    body("on").optional().isBoolean(),
    body("start")
      .optional()
      .matches(/^\d{2}:\d{2}$/)
      .withMessage("Time must be HH:MM"),
    body("end")
      .optional()
      .matches(/^\d{2}:\d{2}$/)
      .withMessage("Time must be HH:MM"),
  ],
  validate,
  C.updateDaySlot,
);

/**
 * @swagger
 * /availability/blocked-dates:
 *   post:
 *     summary: Add a blocked date
 *     tags: [Availability]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [date]
 *             properties:
 *               date:
 *                 type: string
 *                 format: date-time
 *               reason:
 *                 type: string
 *                 maxLength: 200
 *             example:
 *               date: "2024-05-25T00:00:00Z"
 *               reason: "Vacation"
 *     responses:
 *       201:
 *         description: Blocked date added
 */
r.post(
  "/blocked-dates",
  freelancerOnly,
  [
    body("date").isISO8601().withMessage("Valid date required"),
    body("reason").optional().trim().isLength({ max: 200 }),
  ],
  validate,
  C.addBlockedDate,
);

/**
 * @swagger
 * /availability/blocked-dates/{dateId}:
 *   delete:
 *     summary: Remove a blocked date
 *     tags: [Availability]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: dateId
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Blocked date removed
 */
r.delete("/blocked-dates/:dateId", freelancerOnly, C.removeBlockedDate);

export default r;
