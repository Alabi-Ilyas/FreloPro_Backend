import { Router } from "express";
import * as C from "../controllers/dashboard.controller.js";
import {
  protect,
  freelancerOnly,
  clientOnly,
} from "../middleware/auth.middleware.js";

/**
 * @swagger
 * tags:
 *   - name: Dashboard
 *     description: Dashboard statistics and overview
 */

const r = Router();
r.use(protect);

/**
 * @swagger
 * /dashboard/freelancer:
 *   get:
 *     summary: Get freelancer dashboard data
 *     tags: [Dashboard]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Freelancer dashboard statistics
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     totalProjects:
 *                       type: integer
 *                     activeProjects:
 *                       type: integer
 *                     totalClients:
 *                       type: integer
 *                     upcomingAppointments:
 *                       type: integer
 */
r.get("/freelancer", freelancerOnly, C.freelancerDashboard);

/**
 * @swagger
 * /dashboard/client:
 *   get:
 *     summary: Get client dashboard data
 *     tags: [Dashboard]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Client dashboard statistics
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     totalProjects:
 *                       type: integer
 *                     totalInvoices:
 *                       type: integer
 *                     upcomingAppointments:
 *                       type: integer
 */
r.get("/client", clientOnly, C.clientDashboard);

export default r;
