import { Router } from "express";
import { body } from "express-validator";
import * as C from "../controllers/user.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js";

/**
 * @swagger
 * tags:
 *   - name: Users
 *     description: User profile and preferences management
 */

const r = Router();

r.use(protect); // all user routes require auth

/**
 * @swagger
 * /users/profile:
 *   get:
 *     summary: Get user profile
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User profile retrieved
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/User'
 */
r.get("/profile", C.getProfile);

/**
 * @swagger
 * /users/profile:
 *   patch:
 *     summary: Update user profile
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 maxLength: 100
 *               businessName:
 *                 type: string
 *                 maxLength: 150
 *               avatarColor:
 *                 type: string
 *                 pattern: '^#[0-9A-Fa-f]{6}$'
 *             example:
 *               name: John Doe
 *               businessName: Acme Corp
 *               avatarColor: "#FF5733"
 *     responses:
 *       200:
 *         description: Profile updated successfully
 */
r.patch(
  "/profile",
  [
    body("name").optional().trim().notEmpty().isLength({ max: 100 }),
    body("businessName").optional().trim().isLength({ max: 150 }),
    body("avatarColor")
      .optional()
      .matches(/^#[0-9A-Fa-f]{6}$/)
      .withMessage("Invalid hex color"),
  ],
  validate,
  C.updateProfile,
);

/**
 * @swagger
 * /users/preferences:
 *   patch:
 *     summary: Update user preferences (currency, language, timezone)
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               currency:
 *                 type: string
 *                 maxLength: 10
 *               language:
 *                 type: string
 *                 maxLength: 20
 *               timezone:
 *                 type: string
 *                 maxLength: 60
 *             example:
 *               currency: USD
 *               language: en
 *               timezone: America/New_York
 *     responses:
 *       200:
 *         description: Preferences updated successfully
 */
r.patch(
  "/preferences",
  [
    body("currency").optional().trim().isLength({ max: 10 }),
    body("language").optional().trim().isLength({ max: 20 }),
    body("timezone").optional().trim().isLength({ max: 60 }),
  ],
  validate,
  C.updatePreferences,
);

/**
 * @swagger
 * /users/email:
 *   patch:
 *     summary: Update user email address
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *             example:
 *               email: newemail@example.com
 *               password: password123
 *     responses:
 *       200:
 *         description: Email updated successfully
 */
r.patch(
  "/email",
  [
    body("email")
      .isEmail()
      .normalizeEmail()
      .withMessage("Valid email required"),
    body("password").notEmpty().withMessage("Password confirmation required"),
  ],
  validate,
  C.updateEmail,
);

/**
 * @swagger
 * /users/theme:
 *   patch:
 *     summary: Update user theme preference
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [theme]
 *             properties:
 *               theme:
 *                 type: string
 *                 enum: [dark, light, ocean, ember, forest]
 *             example:
 *               theme: dark
 *     responses:
 *       200:
 *         description: Theme updated successfully
 */
r.patch(
  "/theme",
  body("theme")
    .isIn(["dark", "light", "ocean", "ember", "forest"])
    .withMessage("Invalid theme"),
  validate,
  C.updateTheme,
);

/**
 * @swagger
 * /users/notifications:
 *   patch:
 *     summary: Update notification preferences
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               newBooking:
 *                 type: boolean
 *               invoicePaid:
 *                 type: boolean
 *               deadlineReminder:
 *                 type: boolean
 *               taskOverdue:
 *                 type: boolean
 *             example:
 *               newBooking: true
 *               invoicePaid: true
 *               deadlineReminder: true
 *               taskOverdue: false
 *     responses:
 *       200:
 *         description: Notification preferences updated
 */
r.patch(
  "/notifications",
  [
    body("newBooking").optional().isBoolean(),
    body("invoicePaid").optional().isBoolean(),
    body("deadlineReminder").optional().isBoolean(),
    body("taskOverdue").optional().isBoolean(),
  ],
  validate,
  C.updateNotifications,
);

/**
 * @swagger
 * /users/account:
 *   delete:
 *     summary: Delete user account
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Account deleted successfully
 *       401:
 *         description: Unauthorized
 */
r.delete("/account", C.deleteAccount);

/**
 * @swagger
 * /users/availability:
 *   get:
 *     summary: Get client availability slots
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Availability slots retrieved
 */
r.get("/availability", C.getClientAvailability);

/**
 * @swagger
 * /users/availability:
 *   put:
 *     summary: Update client availability slots
 *     tags: [Users]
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
 *     responses:
 *       200:
 *         description: Availability slots updated
 */
r.put(
  "/availability",
  [
    body("slots").isArray().withMessage("slots must be an array"),
    body("slots.*.day").isIn(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]),
    body("slots.*.on").isBoolean(),
    body("slots.*.start").matches(/^\d{2}:\d{2}$/),
    body("slots.*.end").matches(/^\d{2}:\d{2}$/),
  ],
  validate,
  C.updateClientAvailability,
);

/**
 * @swagger
 * /users/my-freelancers:
 *   get:
 *     summary: Get list of freelancers (for clients)
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of freelancers retrieved
 */
r.get("/my-freelancers", C.getMyFreelancers);

/**
 * @swagger
 * /users/client-availability/{profileId}:
 *   get:
 *     summary: Get client's availability by profile ID
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: profileId
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *         description: Client profile ID
 *     responses:
 *       200:
 *         description: Client availability retrieved
 */
r.get("/client-availability/:profileId", C.getClientAvailabilityByProfile);

export default r;
