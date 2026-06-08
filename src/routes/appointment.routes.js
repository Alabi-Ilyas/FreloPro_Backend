import { Router } from "express";
import { body, query } from "express-validator";
import * as C from "../controllers/appointment.controller.js";
import {
  protect,
  freelancerOnly,
  clientOnly,
  anyAuth,
} from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js";

/**
 * @swagger
 * tags:
 *   - name: Appointments
 *     description: Appointment scheduling and management
 */

const r = Router();

/**
 * @swagger
 * /appointments/available-slots:
 *   get:
 *     summary: Get available appointment slots (public)
 *     tags: [Appointments]
 *     parameters:
 *       - name: freelancerId
 *         in: query
 *         required: true
 *         schema:
 *           type: string
 *         description: Freelancer ID
 *       - name: date
 *         in: query
 *         required: true
 *         schema:
 *           type: string
 *           format: date
 *         description: Date in YYYY-MM-DD format
 *     responses:
 *       200:
 *         description: List of available slots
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
 *                     type: string
 */
r.get(
  "/available-slots",
  [
    query("freelancerId")
      .notEmpty()
      .isMongoId()
      .withMessage("Valid freelancerId required"),
    query("date").isISO8601().withMessage("Valid date required (YYYY-MM-DD)"),
  ],
  validate,
  C.getAvailableSlots,
);

r.use(protect);

/**
 * @swagger
 * /appointments/client/me:
 *   get:
 *     summary: Get client's appointments
 *     tags: [Appointments]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of client appointments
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
 *                     $ref: '#/components/schemas/Appointment'
 */
r.get("/client/me", clientOnly, C.getClientAppointments);

/**
 * @swagger
 * /appointments/book:
 *   post:
 *     summary: Book an appointment (client)
 *     tags: [Appointments]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [freelancerId, title, date, time]
 *             properties:
 *               freelancerId:
 *                 type: string
 *               title:
 *                 type: string
 *                 maxLength: 200
 *               date:
 *                 type: string
 *                 format: date-time
 *               time:
 *                 type: string
 *                 pattern: '^\d{2}:\d{2}$'
 *               duration:
 *                 type: integer
 *                 minimum: 15
 *                 maximum: 120
 *               meetingLink:
 *                 type: string
 *                 maxLength: 500
 *               notes:
 *                 type: string
 *                 maxLength: 1000
 *             example:
 *               freelancerId: "507f1f77bcf86cd799439011"
 *               title: "Consultation Call"
 *               date: "2024-05-20T00:00:00Z"
 *               time: "14:00"
 *               duration: 30
 *               meetingLink: "https://zoom.us/meeting/123"
 *               notes: "Discuss project requirements"
 *     responses:
 *       201:
 *         description: Appointment booked successfully
 */
r.post(
  "/book",
  clientOnly,
  [
    body("freelancerId")
      .notEmpty()
      .isMongoId()
      .withMessage("Valid freelancerId required"),
    body("title")
      .trim()
      .notEmpty()
      .withMessage("Title required")
      .isLength({ max: 200 }),
    body("date").isISO8601().withMessage("Valid date required"),
    body("time")
      .matches(/^\d{2}:\d{2}$/)
      .withMessage("Time must be HH:MM"),
    body("duration").optional().isInt({ min: 15, max: 120 }),
    body("meetingLink").optional().trim().isLength({ max: 500 }),
    body("notes").optional().trim().isLength({ max: 1000 }),
  ],
  validate,
  C.clientBookSlot,
);

/**
 * @swagger
 * /appointments/{id}/cancel:
 *   patch:
 *     summary: Cancel an appointment
 *     tags: [Appointments]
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
 *               reason:
 *                 type: string
 *                 maxLength: 500
 *     responses:
 *       200:
 *         description: Appointment cancelled
 */
r.patch(
  "/:id/cancel",
  anyAuth,
  body("reason").optional().trim().isLength({ max: 500 }),
  validate,
  C.cancelAppointment,
);

/**
 * @swagger
 * /appointments:
 *   get:
 *     summary: List all appointments (freelancer only)
 *     tags: [Appointments]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of all appointments
 */
r.get("/", freelancerOnly, C.listAppointments);

/**
 * @swagger
 * /appointments/upcoming:
 *   get:
 *     summary: Get upcoming appointments
 *     tags: [Appointments]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of upcoming appointments
 */
r.get("/upcoming", freelancerOnly, C.getUpcoming);

/**
 * @swagger
 * /appointments/client-slots:
 *   get:
 *     summary: Get client's available slots
 *     tags: [Appointments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: profileId
 *         in: query
 *         required: true
 *         schema:
 *           type: string
 *       - name: date
 *         in: query
 *         required: true
 *         schema:
 *           type: string
 *           format: date
 *     responses:
 *       200:
 *         description: List of available slots
 */
r.get(
  "/client-slots",
  freelancerOnly,
  [
    query("profileId")
      .notEmpty()
      .isMongoId()
      .withMessage("Valid profileId required"),
    query("date").isISO8601().withMessage("Valid date required (YYYY-MM-DD)"),
  ],
  validate,
  C.getClientAvailableSlots,
);

/**
 * @swagger
 * /appointments/{id}:
 *   get:
 *     summary: Get appointment details
 *     tags: [Appointments]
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
 *         description: Appointment details
 */
r.get("/:id", freelancerOnly, C.getAppointment);

/**
 * @swagger
 * /appointments:
 *   post:
 *     summary: Create an appointment (freelancer)
 *     tags: [Appointments]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [clientId, title, date, time]
 *             properties:
 *               clientId:
 *                 type: string
 *               title:
 *                 type: string
 *                 maxLength: 200
 *               date:
 *                 type: string
 *                 format: date-time
 *               time:
 *                 type: string
 *                 pattern: '^\d{2}:\d{2}$'
 *               duration:
 *                 type: integer
 *               meetingLink:
 *                 type: string
 *               notes:
 *                 type: string
 *     responses:
 *       201:
 *         description: Appointment created
 */
r.post(
  "/",
  freelancerOnly,
  [
    body("clientId")
      .notEmpty()
      .isMongoId()
      .withMessage("Valid client ID required"),
    body("title").trim().notEmpty().isLength({ max: 200 }),
    body("date").isISO8601().withMessage("Valid date required"),
    body("time")
      .matches(/^\d{2}:\d{2}$/)
      .withMessage("Time must be HH:MM"),
    body("duration").optional().isInt({ min: 15, max: 120 }),
    body("meetingLink").optional().trim().isURL().isLength({ max: 500 }),
    body("notes").optional().trim().isLength({ max: 1000 }),
  ],
  validate,
  C.createAppointment,
);

/**
 * @swagger
 * /appointments/{id}:
 *   patch:
 *     summary: Update appointment details
 *     tags: [Appointments]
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
 *               title:
 *                 type: string
 *               date:
 *                 type: string
 *               time:
 *                 type: string
 *               duration:
 *                 type: integer
 *               status:
 *                 type: string
 *                 enum: [Confirmed, Pending, Cancelled, Completed, No-show]
 *               meetingLink:
 *                 type: string
 *               notes:
 *                 type: string
 *     responses:
 *       200:
 *         description: Appointment updated
 */
r.patch(
  "/:id",
  freelancerOnly,
  [
    body("title").optional().trim().notEmpty().isLength({ max: 200 }),
    body("date").optional().isISO8601(),
    body("time")
      .optional()
      .matches(/^\d{2}:\d{2}$/),
    body("duration").optional().isInt({ min: 15, max: 120 }),
    body("status")
      .optional()
      .isIn(["Confirmed", "Pending", "Cancelled", "Completed", "No-show"]),
    body("meetingLink").optional().trim().isLength({ max: 500 }),
    body("notes").optional().trim().isLength({ max: 1000 }),
  ],
  validate,
  C.updateAppointment,
);

/**
 * @swagger
 * /appointments/{id}/complete:
 *   patch:
 *     summary: Mark appointment as completed or no-show
 *     tags: [Appointments]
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
 *                 enum: [Completed, No-show]
 *     responses:
 *       200:
 *         description: Appointment status updated
 */
r.patch(
  "/:id/complete",
  freelancerOnly,
  body("status")
    .isIn(["Completed", "No-show"])
    .withMessage("status must be Completed or No-show"),
  validate,
  C.completeAppointment,
);

/**
 * @swagger
 * /appointments/{id}:
 *   delete:
 *     summary: Delete an appointment
 *     tags: [Appointments]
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
 *         description: Appointment deleted
 */
r.delete("/:id", freelancerOnly, C.deleteAppointment);

export default r;
