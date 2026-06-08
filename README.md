# FreloPro API

> Express + Node.js + MongoDB REST API for the FreloPro freelance management platform.

---

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Set up environment
cp .env.example .env
# Edit .env — set MONGO_URI, JWT_SECRET, etc.

# 3. Seed the database with demo data
npm run seed

# 4. Start the dev server
npm run dev
# → http://localhost:5000
```

---

## Project Structure

```
src/
├── server.js                   ← Express app + middleware setup
├── models/
│   ├── User.model.js           ← Freelancers & clients (auth users)
│   ├── ClientProfile.model.js  ← Freelancer's client rolodex
│   ├── Project.model.js        ← Projects + embedded Task sub-docs
│   ├── Invoice.model.js        ← Invoices + line items
│   ├── Appointment.model.js    ← Bookings / meetings
│   └── Availability.model.js  ← Weekly slots + blocked dates
├── controllers/
│   ├── auth.controller.js
│   ├── user.controller.js
│   ├── client.controller.js
│   ├── project.controller.js
│   ├── task.controller.js
│   ├── invoice.controller.js
│   ├── appointment.controller.js
│   ├── availability.controller.js
│   └── dashboard.controller.js
├── routes/
│   ├── auth.routes.js
│   ├── user.routes.js
│   ├── client.routes.js
│   ├── project.routes.js
│   ├── task.routes.js
│   ├── invoice.routes.js
│   ├── appointment.routes.js
│   ├── availability.routes.js
│   └── dashboard.routes.js
├── middleware/
│   ├── auth.middleware.js      ← JWT protect + role guards
│   └── validate.middleware.js  ← express-validator error formatter
└── utils/
    ├── db.js                   ← Mongoose connection
    ├── response.js             ← Standardised response helpers
    └── seed.js                 ← Demo data seeder
```

---

## Authentication

All protected routes require a Bearer token in the `Authorization` header:

```
Authorization: Bearer <accessToken>
```

Tokens expire after **7 days** (configurable via `JWT_EXPIRES_IN`). Use the refresh endpoint to obtain a new access token.

---

## API Reference

All responses follow:
```json
{
  "success": true | false,
  "message": "...",
  "data": { ... }
}
```

---

### Auth  `/api/auth`

| Method | Endpoint               | Auth | Description |
|--------|------------------------|------|-------------|
| POST   | `/register`            | ✗    | Register freelancer or client |
| POST   | `/login`               | ✗    | Login, returns `accessToken` + `refreshToken` |
| POST   | `/refresh`             | ✗    | Exchange refresh token for new access token |
| GET    | `/me`                  | ✓    | Get current user |
| POST   | `/invite-client`       | Freelancer | Send portal invite to a client |
| POST   | `/accept-invite`       | ✗    | Client accepts invite, sets password |
| POST   | `/change-password`     | ✓    | Change own password |

**Register body:**
```json
{
  "name": "Alex Jordan",
  "email": "alex@example.com",
  "password": "secret123",
  "role": "freelancer",
  "businessName": "AJ Studio"
}
```

---

### Users  `/api/users`

| Method | Endpoint            | Auth | Description |
|--------|---------------------|------|-------------|
| GET    | `/profile`          | ✓    | Get own profile |
| PATCH  | `/profile`          | ✓    | Update name, businessName, avatarColor |
| PATCH  | `/theme`            | ✓    | Update UI theme (dark/light/ocean/ember/forest) |
| PATCH  | `/email`            | ✓    | Update email (requires password confirmation) |
| PATCH  | `/notifications`    | ✓    | Update notification preferences |
| DELETE | `/account`          | ✓    | Deactivate account |

---

### Clients  `/api/clients`

| Method | Endpoint         | Auth        | Description |
|--------|------------------|-------------|-------------|
| GET    | `/`              | Freelancer  | List all clients (supports `?search=`) |
| GET    | `/:id`           | Freelancer  | Get client detail + their projects & invoices |
| POST   | `/`              | Freelancer  | Create client profile |
| PATCH  | `/:id`           | Freelancer  | Update client profile |
| DELETE | `/:id`           | Freelancer  | Delete client profile |
| GET    | `/portal/me`     | Client      | Get own client profile |

---

### Projects  `/api/projects`

| Method | Endpoint         | Auth        | Description |
|--------|------------------|-------------|-------------|
| GET    | `/`              | Freelancer  | List all projects (`?status=`, `?clientId=`, `?search=`) |
| GET    | `/:id`           | Freelancer  | Get project detail with populated client |
| POST   | `/`              | Freelancer  | Create project |
| PATCH  | `/:id`           | Freelancer  | Update project (name, status, budget, deadline…) |
| DELETE | `/:id`           | Freelancer  | Delete project |
| GET    | `/client/me`     | Client      | Get own projects with full task lists |

---

### Tasks  `/api/tasks`

Tasks are sub-documents inside Projects. The task board uses these endpoints for all kanban operations.

| Method | Endpoint                                        | Auth       | Description |
|--------|-------------------------------------------------|------------|-------------|
| GET    | `/`                                             | Freelancer | All tasks across all projects (flattened, for kanban board). `?status=`, `?projectId=`, `?search=` |
| GET    | `/project/:projectId`                           | Any auth   | Tasks for one project. `?status=` |
| POST   | `/project/:projectId`                           | Freelancer | Add task to project |
| PATCH  | `/project/:projectId/:taskId`                   | Freelancer | Update task (text, status, due, order) |
| PATCH  | `/project/:projectId/:taskId/status`            | Freelancer | Quick status update — used by kanban drag-and-drop |
| PATCH  | `/project/:projectId/reorder`                   | Freelancer | Bulk reorder after drag (body: `{ tasks: [{id, order, status}] }`) |
| PATCH  | `/project/:projectId/bulk-status`               | Freelancer | Set same status on multiple tasks (`{ taskIds: [], status }`) |
| DELETE | `/project/:projectId/:taskId`                   | Freelancer | Delete task |

**Kanban drag-and-drop flow:**
1. User drags card to new column → call `PATCH /tasks/project/:id/:taskId/status` with `{ status: "Done" }`
2. User reorders cards within column → call `PATCH /tasks/project/:id/reorder` with new order array

---

### Invoices  `/api/invoices`

| Method | Endpoint                          | Auth       | Description |
|--------|-----------------------------------|------------|-------------|
| GET    | `/`                               | Freelancer | List invoices with financial summary. `?status=`, `?clientId=`, `?projectId=` |
| GET    | `/:id`                            | Freelancer | Get invoice detail |
| POST   | `/`                               | Freelancer | Create invoice with line items |
| PATCH  | `/:id`                            | Freelancer | Edit invoice (only if not Paid) |
| PATCH  | `/:id/status`                     | Freelancer | Set status: Unpaid / Paid / Review / Cancelled |
| PATCH  | `/:id/resolve-review`             | Freelancer | Resolve dispute (`{ resolution: "accept" | "reject" }`) |
| DELETE | `/:id`                            | Freelancer | Delete invoice (only if not Paid) |
| GET    | `/client/me`                      | Client     | Get own invoices |
| GET    | `/client/me/:id`                  | Client     | Get own invoice detail |
| PATCH  | `/client/me/:id/mark-paid`        | Client     | Client marks invoice as paid |
| PATCH  | `/client/me/:id/dispute`          | Client     | Client requests review / dispute |

---

### Appointments  `/api/appointments`

| Method | Endpoint                    | Auth       | Description |
|--------|-----------------------------|------------|-------------|
| GET    | `/available-slots`          | Public     | Get open slots for a freelancer on a date. `?freelancerId=&date=YYYY-MM-DD` |
| GET    | `/`                         | Freelancer | List all appointments. `?from=&to=&clientId=&status=` |
| GET    | `/upcoming`                 | Freelancer | Appointments in next 48 hours |
| GET    | `/:id`                      | Freelancer | Get appointment detail |
| POST   | `/`                         | Freelancer | Book appointment on behalf of client |
| PATCH  | `/:id`                      | Freelancer | Update appointment |
| PATCH  | `/:id/cancel`               | Any auth   | Cancel appointment (both roles can cancel) |
| PATCH  | `/:id/complete`             | Freelancer | Mark as Completed or No-show (`{ status: "Completed" \| "No-show" }`) |
| DELETE | `/:id`                      | Freelancer | Delete appointment |
| GET    | `/client/me`                | Client     | Get own appointments. `?from=&to=&status=` |
| POST   | `/book`                     | Client     | Client self-books a slot |

**Conflict logic:** A unique partial index on `(freelancerId, date, time)` where `status != Cancelled` prevents double-booking at the database level.

---

### Availability  `/api/availability`

| Method | Endpoint                             | Auth       | Description |
|--------|--------------------------------------|------------|-------------|
| GET    | `/:freelancerId/public`              | Public     | Get a freelancer's availability config |
| GET    | `/`                                  | Freelancer | Get own availability config |
| PUT    | `/`                                  | Freelancer | Replace full availability config |
| PATCH  | `/day`                               | Freelancer | Update a single day slot (`{ day, on, start, end }`) |
| POST   | `/blocked-dates`                     | Freelancer | Add a blocked date (vacation/holiday) |
| DELETE | `/blocked-dates/:dateId`             | Freelancer | Remove a blocked date |

---

### Dashboard  `/api/dashboard`

| Method | Endpoint        | Auth       | Description |
|--------|-----------------|------------|-------------|
| GET    | `/freelancer`   | Freelancer | Full dashboard: stats, upcoming48h, pending tasks, project health, recent invoices |
| GET    | `/client`       | Client     | Client dashboard: project progress, invoices, upcoming appointments |

**Freelancer dashboard response includes:**
- `stats.activeProjects`, `overdueProjects`, `totalClients`
- `stats.upcoming48Count`, `unpaidTotal`, `overdueTaskCount`, `monthlyRevenue`
- `upcoming48` — appointment array
- `pendingTasks` — top 8 non-Done tasks with project context
- `projectHealth` — each project with `progress %` and `taskSummary`
- `recentInvoices` — last 5 invoices

**Client dashboard response includes:**
- `stats.activeProjects`, `paidTotal`, `unpaidTotal`, `nextAppointment`
- `projectProgress` — each project with progress %, taskSummary, and **full task list**
- `upcomingAppointments`, `recentInvoices`

---

## Role Permission Matrix

| Resource              | Freelancer | Client |
|-----------------------|:----------:|:------:|
| Manage client rolodex | ✅         | ✗      |
| Create/edit projects  | ✅         | ✗      |
| View own projects     | ✅         | ✅     |
| View own tasks        | ✅         | ✅     |
| Manage tasks (CRUD)   | ✅         | ✗      |
| Kanban drag-and-drop  | ✅         | ✗      |
| Create invoices       | ✅         | ✗      |
| Mark invoice paid     | ✅         | ✅     |
| Dispute invoice       | ✅         | ✅     |
| Resolve review        | ✅         | ✗      |
| Book appointments     | ✅         | ✅     |
| Cancel appointments   | ✅         | ✅     |
| Manage availability   | ✅         | ✗      |
| View availability     | ✅         | ✅ (public) |
| Dashboard             | ✅         | ✅     |
| Theme / preferences   | ✅         | ✅     |
| Invite clients        | ✅         | ✗      |

---

## Data Models

### User
```
_id, name, email, password (hashed), role (freelancer|client),
businessName, avatarColor, theme, freelancerId (client only),
notifications { newBooking, invoicePaid, deadlineReminder, taskOverdue },
isActive, isVerified, lastLogin, inviteToken, inviteExpires
```

### ClientProfile
```
_id, freelancerId, userId (linked portal account),
name, email, phone, notes, avatar (initials), color,
portalInviteSent, hasPortalAccess, tags[]
```

### Project
```
_id, freelancerId, clientId, name, description,
status (Pending|In Progress|Done|Overdue|Cancelled),
budget, currency, deadline, tags[],
tasks[] { text, status, due, order, assignedTo, completedAt }
virtuals: progress (%), taskSummary { total, Done, In Progress, Pending, Overdue }
```

### Invoice
```
_id, freelancerId, clientId, projectId, invoiceNumber,
items[] { desc, qty, rate }, subtotal, tax, taxAmount, amount,
currency, status (Unpaid|Paid|Review|Cancelled),
issueDate, dueDate, paidAt, paidBy,
reviewNote, reviewRequestedAt, notes
```

### Appointment
```
_id, freelancerId, clientId,
title, date, time (HH:MM), duration (minutes),
status (Confirmed|Pending|Cancelled|Completed|No-show),
meetingLink, notes, cancelReason, cancelledBy, cancelledAt
virtual: datetime (ISO string)
```

### Availability
```
_id, freelancerId,
slots[] { day (Mon-Sun), on, start (HH:MM), end (HH:MM) },
blockedDates[] { date, reason },
slotDuration (15|30|45|60 min), bufferBetween,
timezone, maxAdvanceDays, minNoticeHours
```

---

## Security

- **JWT** access tokens (7d) + refresh tokens (30d)
- **bcrypt** password hashing (12 rounds)
- **Helmet** HTTP security headers
- **CORS** restricted to `CLIENT_URL`
- **Rate limiting**: 200 req/15min global, 20 req/15min on auth routes
- **express-validator** input validation on all mutating endpoints
- **Role guards** on every route — clients can never access other clients' data
- **Ownership checks** — every query scopes to `freelancerId` or `clientId`

---

## Environment Variables

| Variable              | Default               | Description |
|-----------------------|-----------------------|-------------|
| `PORT`                | `5000`                | Server port |
| `NODE_ENV`            | `development`         | Environment |
| `MONGO_URI`           | —                     | MongoDB connection string |
| `JWT_SECRET`          | —                     | Access token secret |
| `JWT_EXPIRES_IN`      | `7d`                  | Access token TTL |
| `JWT_REFRESH_SECRET`  | —                     | Refresh token secret |
| `JWT_REFRESH_EXPIRES_IN` | `30d`             | Refresh token TTL |
| `CLIENT_URL`          | `http://localhost:5173` | CORS allowed origin |

---

## Changelog

### v1.1 — Bug fixes & gap closures

| # | Fix | Detail |
|---|-----|--------|
| 1 | `PATCH /invoices/:id/status` missing `Review` | Freelancer "Flag" button in UI now works; `Review` added to accepted statuses |
| 2 | Dashboard `pendingTasks.projectName` was `undefined` | Rebuilt with `flatMap` attaching project context at source; `tasks.id()` was wrong approach |
| 3 | Email update missing | Added `PATCH /api/users/email` with mandatory password confirmation |
| 4 | No appointment completion endpoint | Added `PATCH /api/appointments/:id/complete` for `Completed` / `No-show` statuses |
| 5 | Project status never auto-updated from tasks | Added `pre("save")` hook on `Project` model — all tasks Done → project Done, any Overdue → project Overdue, etc. |
# Final_Year_Project_Backend
