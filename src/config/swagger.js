import swaggerJsdoc from "swagger-jsdoc";

const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "FreloPro API",
      version: "1.0.0",
      description:
        "Complete REST API for FreloPro - Freelancer & Client Management Platform",
      contact: {
        name: "FreloPro Team",
        email: "support@frelopro.com",
      },
    },
    servers: [
      {
        url: process.env.API_URL || "http://localhost:5000/api",
        description: "API Base URL",
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
          description: "JWT Authorization header using the Bearer scheme",
        },
      },
      schemas: {
        // ── Common Response Schemas ───────────────────────────────────────
        Error: {
          type: "object",
          properties: {
            success: { type: "boolean", example: false },
            message: { type: "string", example: "Error message" },
          },
        },
        SuccessResponse: {
          type: "object",
          properties: {
            success: { type: "boolean", example: true },
            message: { type: "string" },
            data: { type: "object" },
          },
        },
        // ── User Schemas ──────────────────────────────────────────────────
        User: {
          type: "object",
          properties: {
            _id: { type: "string", description: "User ID (MongoDB ObjectId)" },
            name: { type: "string" },
            email: { type: "string", format: "email" },
            role: { type: "string", enum: ["freelancer", "client"] },
            businessName: { type: "string" },
            avatarColor: { type: "string" },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" },
          },
        },
        // ── Auth Schemas ──────────────────────────────────────────────────
        AuthResponse: {
          type: "object",
          properties: {
            success: { type: "boolean" },
            message: { type: "string" },
            data: {
              type: "object",
              properties: {
                token: { type: "string", description: "JWT Access Token" },
                refreshToken: { type: "string", description: "Refresh Token" },
                user: { $ref: "#/components/schemas/User" },
              },
            },
          },
        },
        // ── Client Schemas ───────────────────────────────────────────────
        Client: {
          type: "object",
          properties: {
            _id: { type: "string" },
            freelancerId: { type: "string" },
            name: { type: "string" },
            email: { type: "string", format: "email" },
            phone: { type: "string" },
            notes: { type: "string" },
            color: { type: "string" },
            tags: { type: "array", items: { type: "string" } },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" },
          },
        },
        // ── Project Schemas ──────────────────────────────────────────────
        Project: {
          type: "object",
          properties: {
            _id: { type: "string" },
            freelancerId: { type: "string" },
            clientId: { type: "string" },
            name: { type: "string" },
            status: {
              type: "string",
              enum: ["Pending", "In Progress", "Done", "Overdue", "Cancelled"],
            },
            budget: { type: "number" },
            deadline: { type: "string", format: "date-time" },
            description: { type: "string" },
            currency: { type: "string" },
            tags: { type: "array", items: { type: "string" } },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" },
          },
        },
        // ── Task Schemas ─────────────────────────────────────────────────
        Task: {
          type: "object",
          properties: {
            _id: { type: "string" },
            projectId: { type: "string" },
            freelancerId: { type: "string" },
            text: { type: "string" },
            status: {
              type: "string",
              enum: ["Pending", "In Progress", "Done", "Overdue"],
            },
            due: { type: "string", format: "date-time" },
            order: { type: "number" },
            assignedTo: { type: "string" },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" },
          },
        },
        // ── Invoice Schemas ──────────────────────────────────────────────
        Invoice: {
          type: "object",
          properties: {
            _id: { type: "string" },
            freelancerId: { type: "string" },
            clientId: { type: "string" },
            projectId: { type: "string" },
            items: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  desc: { type: "string" },
                  qty: { type: "number" },
                  rate: { type: "number" },
                  total: { type: "number" },
                },
              },
            },
            subtotal: { type: "number" },
            tax: { type: "number" },
            total: { type: "number" },
            status: {
              type: "string",
              enum: ["Unpaid", "Paid", "Review", "Cancelled"],
            },
            dueDate: { type: "string", format: "date-time" },
            paidDate: { type: "string", format: "date-time" },
            paidBy: { type: "string" },
            notes: { type: "string" },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" },
          },
        },
        // ── Appointment Schemas ──────────────────────────────────────────
        Appointment: {
          type: "object",
          properties: {
            _id: { type: "string" },
            freelancerId: { type: "string" },
            clientId: { type: "string" },
            title: { type: "string" },
            date: { type: "string", format: "date" },
            time: { type: "string", pattern: "^\\d{2}:\\d{2}$" },
            duration: { type: "number", description: "Duration in minutes" },
            status: {
              type: "string",
              enum: [
                "Confirmed",
                "Pending",
                "Cancelled",
                "Completed",
                "No-show",
              ],
            },
            meetingLink: { type: "string" },
            notes: { type: "string" },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" },
          },
        },
        // ── Notification Schemas ─────────────────────────────────────────
        Notification: {
          type: "object",
          properties: {
            _id: { type: "string" },
            userId: { type: "string" },
            title: { type: "string" },
            message: { type: "string" },
            type: { type: "string" },
            read: { type: "boolean" },
            relatedId: { type: "string" },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" },
          },
        },
      },
    },
    security: [{ bearerAuth: [] }],
  },
  apis: [
    "./src/routes/auth.routes.js",
    "./src/routes/user.routes.js",
    "./src/routes/client.routes.js",
    "./src/routes/project.routes.js",
    "./src/routes/task.routes.js",
    "./src/routes/invoice.routes.js",
    "./src/routes/appointment.routes.js",
    "./src/routes/availability.routes.js",
    "./src/routes/dashboard.routes.js",
    "./src/routes/notification.routes.js",
  ],
};

export const swaggerSpecs = swaggerJsdoc(options);
