# FreloPro API - Endpoints Documentation

**API Documentation UI**: `GET /api-docs`  
**Swagger JSON**: `GET /api/swagger.json`

---

## Authentication Endpoints

### Auth Routes (`/api/auth`)

| Method | Endpoint                | Description               | Auth | Role       |
| ------ | ----------------------- | ------------------------- | ---- | ---------- |
| `POST` | `/auth/register`        | Register a new user       | ❌   | Public     |
| `POST` | `/auth/login`           | Login user                | ❌   | Public     |
| `POST` | `/auth/refresh`         | Refresh access token      | ❌   | Public     |
| `GET`  | `/auth/me`              | Get current user profile  | ✅   | Any        |
| `POST` | `/auth/invite-client`   | Invite client to platform | ✅   | Freelancer |
| `POST` | `/auth/accept-invite`   | Accept client invitation  | ❌   | Public     |
| `POST` | `/auth/change-password` | Change password           | ✅   | Any        |

---

## User Management Endpoints

### User Routes (`/api/users`)

| Method   | Endpoint                                 | Description                  | Auth | Role       |
| -------- | ---------------------------------------- | ---------------------------- | ---- | ---------- |
| `GET`    | `/users/profile`                         | Get user profile             | ✅   | Any        |
| `PATCH`  | `/users/profile`                         | Update user profile          | ✅   | Any        |
| `PATCH`  | `/users/preferences`                     | Update preferences           | ✅   | Any        |
| `PATCH`  | `/users/email`                           | Update email address         | ✅   | Any        |
| `PATCH`  | `/users/theme`                           | Update theme preference      | ✅   | Any        |
| `PATCH`  | `/users/notifications`                   | Update notification settings | ✅   | Any        |
| `DELETE` | `/users/account`                         | Delete user account          | ✅   | Any        |
| `GET`    | `/users/availability`                    | Get availability slots       | ✅   | Any        |
| `PUT`    | `/users/availability`                    | Update availability slots    | ✅   | Any        |
| `GET`    | `/users/my-freelancers`                  | Get freelancer list          | ✅   | Client     |
| `GET`    | `/users/client-availability/{profileId}` | Get client availability      | ✅   | Freelancer |

---

## Client Management Endpoints

### Client Routes (`/api/clients`)

| Method   | Endpoint             | Description           | Auth | Role       |
| -------- | -------------------- | --------------------- | ---- | ---------- |
| `GET`    | `/clients/portal/me` | Get client profile    | ✅   | Client     |
| `PATCH`  | `/clients/portal/me` | Update client profile | ✅   | Client     |
| `GET`    | `/clients`           | List all clients      | ✅   | Freelancer |
| `GET`    | `/clients/{id}`      | Get client details    | ✅   | Freelancer |
| `POST`   | `/clients`           | Create client         | ✅   | Freelancer |
| `PATCH`  | `/clients/{id}`      | Update client         | ✅   | Freelancer |
| `DELETE` | `/clients/{id}`      | Delete client         | ✅   | Freelancer |

---

## Project Management Endpoints

### Project Routes (`/api/projects`)

| Method   | Endpoint                | Description              | Auth | Role       |
| -------- | ----------------------- | ------------------------ | ---- | ---------- |
| `GET`    | `/projects/client/me`   | Get client's projects    | ✅   | Client     |
| `GET`    | `/projects/client/{id}` | Get client project by ID | ✅   | Client     |
| `GET`    | `/projects`             | List all projects        | ✅   | Freelancer |
| `GET`    | `/projects/{id}`        | Get project details      | ✅   | Freelancer |
| `POST`   | `/projects`             | Create project           | ✅   | Freelancer |
| `PATCH`  | `/projects/{id}`        | Update project           | ✅   | Freelancer |
| `DELETE` | `/projects/{id}`        | Delete project           | ✅   | Freelancer |

---

## Task Management Endpoints

### Task Routes (`/api/tasks`)

| Method   | Endpoint                                     | Description        | Auth | Role       |
| -------- | -------------------------------------------- | ------------------ | ---- | ---------- |
| `GET`    | `/tasks`                                     | List all tasks     | ✅   | Freelancer |
| `GET`    | `/tasks/project/{projectId}`                 | List project tasks | ✅   | Any        |
| `POST`   | `/tasks/project/{projectId}`                 | Add task           | ✅   | Freelancer |
| `PATCH`  | `/tasks/project/{projectId}/reorder`         | Reorder tasks      | ✅   | Freelancer |
| `PATCH`  | `/tasks/project/{projectId}/bulk-status`     | Bulk update status | ✅   | Freelancer |
| `PATCH`  | `/tasks/project/{projectId}/{taskId}/status` | Update task status | ✅   | Freelancer |
| `PATCH`  | `/tasks/project/{projectId}/{taskId}`        | Update task        | ✅   | Freelancer |
| `DELETE` | `/tasks/project/{projectId}/{taskId}`        | Delete task        | ✅   | Freelancer |

---

## Invoice Management Endpoints

### Invoice Routes (`/api/invoices`)

| Method   | Endpoint                             | Description         | Auth | Role       |
| -------- | ------------------------------------ | ------------------- | ---- | ---------- |
| `GET`    | `/invoices/client/me`                | Get client invoices | ✅   | Client     |
| `GET`    | `/invoices/client/me/{id}`           | Get client invoice  | ✅   | Client     |
| `PATCH`  | `/invoices/client/me/{id}/mark-paid` | Mark as paid        | ✅   | Client     |
| `PATCH`  | `/invoices/client/me/{id}/dispute`   | Dispute invoice     | ✅   | Client     |
| `GET`    | `/invoices`                          | List invoices       | ✅   | Freelancer |
| `GET`    | `/invoices/{id}`                     | Get invoice details | ✅   | Freelancer |
| `POST`   | `/invoices`                          | Create invoice      | ✅   | Freelancer |
| `PATCH`  | `/invoices/{id}`                     | Update invoice      | ✅   | Freelancer |
| `PATCH`  | `/invoices/{id}/status`              | Update status       | ✅   | Freelancer |
| `PATCH`  | `/invoices/{id}/resolve-review`      | Resolve review      | ✅   | Freelancer |
| `DELETE` | `/invoices/{id}`                     | Delete invoice      | ✅   | Freelancer |

---

## Appointment Management Endpoints

### Appointment Routes (`/api/appointments`)

| Method   | Endpoint                        | Description             | Auth | Role       |
| -------- | ------------------------------- | ----------------------- | ---- | ---------- |
| `GET`    | `/appointments/available-slots` | Get available slots     | ❌   | Public     |
| `GET`    | `/appointments/client/me`       | Get client appointments | ✅   | Client     |
| `POST`   | `/appointments/book`            | Book appointment        | ✅   | Client     |
| `PATCH`  | `/appointments/{id}/cancel`     | Cancel appointment      | ✅   | Any        |
| `GET`    | `/appointments`                 | List appointments       | ✅   | Freelancer |
| `GET`    | `/appointments/upcoming`        | Get upcoming            | ✅   | Freelancer |
| `GET`    | `/appointments/client-slots`    | Get client slots        | ✅   | Freelancer |
| `GET`    | `/appointments/{id}`            | Get appointment         | ✅   | Freelancer |
| `POST`   | `/appointments`                 | Create appointment      | ✅   | Freelancer |
| `PATCH`  | `/appointments/{id}`            | Update appointment      | ✅   | Freelancer |
| `PATCH`  | `/appointments/{id}/complete`   | Mark complete/no-show   | ✅   | Freelancer |
| `DELETE` | `/appointments/{id}`            | Delete appointment      | ✅   | Freelancer |

---

## Availability Management Endpoints

### Availability Routes (`/api/availability`)

| Method   | Endpoint                               | Description             | Auth | Role       |
| -------- | -------------------------------------- | ----------------------- | ---- | ---------- |
| `GET`    | `/availability/{freelancerId}/public`  | Get public availability | ❌   | Public     |
| `GET`    | `/availability`                        | Get availability        | ✅   | Freelancer |
| `PUT`    | `/availability`                        | Update availability     | ✅   | Freelancer |
| `PATCH`  | `/availability/day`                    | Update day availability | ✅   | Freelancer |
| `POST`   | `/availability/blocked-dates`          | Add blocked date        | ✅   | Freelancer |
| `DELETE` | `/availability/blocked-dates/{dateId}` | Remove blocked date     | ✅   | Freelancer |

---

## Dashboard Endpoints

### Dashboard Routes (`/api/dashboard`)

| Method | Endpoint                | Description          | Auth | Role       |
| ------ | ----------------------- | -------------------- | ---- | ---------- |
| `GET`  | `/dashboard/freelancer` | Freelancer dashboard | ✅   | Freelancer |
| `GET`  | `/dashboard/client`     | Client dashboard     | ✅   | Client     |

---

## Notification Endpoints

### Notification Routes (`/api/notifications`)

| Method   | Endpoint                   | Description         | Auth | Role |
| -------- | -------------------------- | ------------------- | ---- | ---- |
| `GET`    | `/notifications`           | List notifications  | ✅   | Any  |
| `PATCH`  | `/notifications/read-all`  | Mark all as read    | ✅   | Any  |
| `PATCH`  | `/notifications/{id}/read` | Mark as read        | ✅   | Any  |
| `DELETE` | `/notifications/{id}`      | Delete notification | ✅   | Any  |

---

## Health Check

| Method | Endpoint      | Description      |
| ------ | ------------- | ---------------- |
| `GET`  | `/api/health` | API health check |

---

## Legend

- **Auth**: ✅ = Requires authentication, ❌ = Public
- **Role**: Any = Works for both roles, Freelancer/Client = Specific role required

## Total Endpoints: 86

### Breakdown:

- **Auth**: 7 endpoints
- **Users**: 11 endpoints
- **Clients**: 7 endpoints
- **Projects**: 7 endpoints
- **Tasks**: 8 endpoints
- **Invoices**: 11 endpoints
- **Appointments**: 12 endpoints
- **Availability**: 6 endpoints
- **Dashboard**: 2 endpoints
- **Notifications**: 4 endpoints
- **Health Check**: 1 endpoint
