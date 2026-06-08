# FreloPro API - Quick Start Guide

## 🚀 Getting Started

### 1. Start the Server

```bash
npm run dev
```

### 2. Access Documentation

- **Interactive Docs**: http://localhost:5000/api-docs
- **OpenAPI JSON**: http://localhost:5000/api/swagger.json
- **Endpoints List**: See [ENDPOINTS.md](ENDPOINTS.md)

---

## 📚 API Documentation Files

| File                    | Purpose                                    |
| ----------------------- | ------------------------------------------ |
| `ENDPOINTS.md`          | Complete endpoint reference (86 endpoints) |
| `SWAGGER_SETUP.md`      | Detailed Swagger setup documentation       |
| `src/config/swagger.js` | Swagger/OpenAPI configuration              |
| Route files             | JSDoc comments with endpoint specs         |

---

## 🔑 Authentication

### Public Endpoints (No Auth Required)

```javascript
POST / api / auth / register; // Register user
POST / api / auth / login; // Login user
POST / api / auth / refresh; // Refresh token
POST / api / auth / accept - invite; // Accept invitation
GET / api / appointments / available - slots;
GET / api / availability / { freelancerId } / public;
```

### Protected Endpoints (Bearer Token Required)

```
Authorization: Bearer <jwt_token>
```

All other endpoints require authentication.

---

## 📊 Endpoint Categories (86 Total)

### 1. Auth (7 endpoints)

```
POST   /api/auth/register
POST   /api/auth/login
POST   /api/auth/refresh
GET    /api/auth/me
POST   /api/auth/invite-client
POST   /api/auth/accept-invite
POST   /api/auth/change-password
```

### 2. Users (11 endpoints)

```
GET    /api/users/profile
PATCH  /api/users/profile
PATCH  /api/users/preferences
PATCH  /api/users/email
PATCH  /api/users/theme
PATCH  /api/users/notifications
DELETE /api/users/account
GET    /api/users/availability
PUT    /api/users/availability
GET    /api/users/my-freelancers
GET    /api/users/client-availability/{profileId}
```

### 3. Clients (7 endpoints)

```
GET    /api/clients/portal/me
PATCH  /api/clients/portal/me
GET    /api/clients
GET    /api/clients/{id}
POST   /api/clients
PATCH  /api/clients/{id}
DELETE /api/clients/{id}
```

### 4. Projects (7 endpoints)

```
GET    /api/projects/client/me
GET    /api/projects/client/{id}
GET    /api/projects
GET    /api/projects/{id}
POST   /api/projects
PATCH  /api/projects/{id}
DELETE /api/projects/{id}
```

### 5. Tasks (8 endpoints)

```
GET    /api/tasks
GET    /api/tasks/project/{projectId}
POST   /api/tasks/project/{projectId}
PATCH  /api/tasks/project/{projectId}/reorder
PATCH  /api/tasks/project/{projectId}/bulk-status
PATCH  /api/tasks/project/{projectId}/{taskId}/status
PATCH  /api/tasks/project/{projectId}/{taskId}
DELETE /api/tasks/project/{projectId}/{taskId}
```

### 6. Invoices (11 endpoints)

```
GET    /api/invoices/client/me
GET    /api/invoices/client/me/{id}
PATCH  /api/invoices/client/me/{id}/mark-paid
PATCH  /api/invoices/client/me/{id}/dispute
GET    /api/invoices
GET    /api/invoices/{id}
POST   /api/invoices
PATCH  /api/invoices/{id}
PATCH  /api/invoices/{id}/status
PATCH  /api/invoices/{id}/resolve-review
DELETE /api/invoices/{id}
```

### 7. Appointments (12 endpoints)

```
GET    /api/appointments/available-slots           (public)
GET    /api/appointments/client/me
POST   /api/appointments/book
PATCH  /api/appointments/{id}/cancel
GET    /api/appointments
GET    /api/appointments/upcoming
GET    /api/appointments/client-slots
GET    /api/appointments/{id}
POST   /api/appointments
PATCH  /api/appointments/{id}
PATCH  /api/appointments/{id}/complete
DELETE /api/appointments/{id}
```

### 8. Availability (6 endpoints)

```
GET    /api/availability/{freelancerId}/public    (public)
GET    /api/availability
PUT    /api/availability
PATCH  /api/availability/day
POST   /api/availability/blocked-dates
DELETE /api/availability/blocked-dates/{dateId}
```

### 9. Dashboard (2 endpoints)

```
GET    /api/dashboard/freelancer
GET    /api/dashboard/client
```

### 10. Notifications (4 endpoints)

```
GET    /api/notifications
PATCH  /api/notifications/read-all
PATCH  /api/notifications/{id}/read
DELETE /api/notifications/{id}
```

### 11. Health (1 endpoint)

```
GET    /api/health
```

---

## 🛠️ Using with Postman

### Import Swagger Spec

1. Open Postman
2. Click "Import"
3. Select "Link" tab
4. Paste: `http://localhost:5000/api/swagger.json`
5. Click "Continue"

### Or Import from File

1. Export OpenAPI: `curl http://localhost:5000/api/swagger.json > openapi.json`
2. In Postman: Import → Select file

---

## 🔄 Common Workflows

### User Registration & Login

```bash
# 1. Register
POST /api/auth/register
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "secure123",
  "role": "freelancer"
}

# 2. Login
POST /api/auth/login
{
  "email": "john@example.com",
  "password": "secure123"
}

# Response contains token
```

### Create Project & Add Tasks

```bash
# 1. Create client (if new)
POST /api/clients
{
  "name": "Acme Corp",
  "email": "contact@acme.com"
}

# 2. Create project
POST /api/projects
{
  "name": "Website Redesign",
  "clientId": "<client_id>",
  "budget": 5000,
  "deadline": "2024-06-30"
}

# 3. Add tasks
POST /api/tasks/project/<project_id>
{
  "text": "Design homepage",
  "due": "2024-05-20"
}
```

### Create & Send Invoice

```bash
# 1. Create invoice
POST /api/invoices
{
  "clientId": "<client_id>",
  "items": [
    {
      "desc": "Design Work",
      "qty": 40,
      "rate": 50
    }
  ],
  "dueDate": "2024-06-15"
}

# 2. Update status
PATCH /api/invoices/<invoice_id>/status
{
  "status": "Paid",
  "paidBy": "John Doe"
}
```

### Schedule Appointment

```bash
# 1. Get available slots
GET /api/appointments/available-slots?freelancerId=<id>&date=2024-05-20

# 2. Book appointment (as client)
POST /api/appointments/book
{
  "freelancerId": "<id>",
  "title": "Consultation",
  "date": "2024-05-20T00:00:00Z",
  "time": "14:00",
  "duration": 30
}
```

---

## 📝 Notes

- All timestamps are in ISO 8601 format
- Monetary values are floats (not cents)
- IDs are MongoDB ObjectIds (24-char hex strings)
- Roles: `freelancer` or `client`
- Times use HH:MM format (24-hour)

---

## 🐛 Troubleshooting

**Q: Swagger UI shows 404**

- A: Ensure server is running on port 5000
- Check: http://localhost:5000/api/health

**Q: Endpoints not appearing in Swagger**

- A: Restart server after adding JSDoc comments
- Check file is listed in `swagger.js` `apis` array

**Q: Authorization not working**

- A: Ensure Bearer token is valid (from login)
- Use: `Authorization: Bearer <token>`

**Q: CORS errors**

- A: Check allowed origins in `server.js`
- Default: `localhost:3000`, `localhost:5173`

---

## 📖 Resources

- [API Docs](http://localhost:5000/api-docs)
- [All Endpoints](ENDPOINTS.md)
- [Swagger Setup Guide](SWAGGER_SETUP.md)
- [OpenAPI Spec](http://localhost:5000/api/swagger.json)

---

**API Version**: 1.0.0  
**Total Endpoints**: 86  
**Documentation**: 100% Complete
