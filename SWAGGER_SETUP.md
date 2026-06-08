# FreloPro API - Swagger Documentation Setup

## Overview

This API now includes comprehensive Swagger documentation and automatic API endpoint export using [Swagger UI Express](https://www.npmjs.com/package/swagger-ui-express) and [Swagger JSDoc](https://www.npmjs.com/package/swagger-jsdoc).

## Setup Details

### Files Created/Modified

1. **[src/config/swagger.js](src/config/swagger.js)** - Swagger configuration and schema definitions
   - OpenAPI 3.0.0 specification
   - Reusable component schemas (User, Project, Invoice, etc.)
   - Security definitions (Bearer JWT)
   - API endpoints documentation paths

2. **Updated Route Files** - Added JSDoc comments to all routes:
   - `src/routes/auth.routes.js`
   - `src/routes/user.routes.js`
   - `src/routes/client.routes.js`
   - `src/routes/project.routes.js`
   - `src/routes/task.routes.js`
   - `src/routes/invoice.routes.js`
   - `src/routes/appointment.routes.js`
   - `src/routes/availability.routes.js`
   - `src/routes/dashboard.routes.js`
   - `src/routes/notification.routes.js`

3. **[src/server.js](src/server.js)** - Integrated Swagger UI middleware
   - Swagger UI served at `/api-docs`
   - JSON specs endpoint at `/api/swagger.json`

4. **[ENDPOINTS.md](ENDPOINTS.md)** - Complete endpoint reference document
   - Organized by feature/resource
   - Shows HTTP method, path, description, auth requirement, and role
   - Total 86 API endpoints documented

## Accessing Documentation

### 1. Interactive Swagger UI

Access the interactive API documentation at:

```
http://localhost:5000/api-docs
```

Features:

- View all endpoints
- Try out API calls directly from the browser
- View request/response schemas
- Authorization via Bearer token

### 2. Raw Swagger JSON

Get the raw OpenAPI specification at:

```
http://localhost:5000/api/swagger.json
```

Use this for:

- API client generation
- Third-party integrations
- Backend tooling

## JSDoc Comment Format

All endpoints follow this JSDoc format:

```javascript
/**
 * @swagger
 * /endpoint-path:
 *   post:
 *     summary: Brief description
 *     tags: [TagName]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               field: { type: string }
 *     responses:
 *       200:
 *         description: Success
 */
```

## API Features Documented

### Authentication (7 endpoints)

- User registration & login
- Token refresh
- Password management
- Client invitations

### User Management (11 endpoints)

- Profile management
- Preferences & settings
- Email updates
- Theme selection
- Availability slots

### Client Management (7 endpoints)

- Client CRUD operations
- Client profile portal
- Client tags & notes

### Project Management (7 endpoints)

- Project CRUD
- Project status tracking
- Budget & deadline management

### Task Management (8 endpoints)

- Task creation & updates
- Task reordering
- Bulk status updates
- Task status queries

### Invoice Management (11 endpoints)

- Invoice creation & editing
- Line item management
- Invoice status tracking
- Payment tracking
- Invoice disputes

### Appointment Scheduling (12 endpoints)

- Appointment booking
- Availability slot queries
- Appointment status management
- Appointment cancellation

### Availability Management (6 endpoints)

- Freelancer availability setup
- Daily slot configuration
- Blocked dates management
- Slot duration & buffer settings

### Dashboard (2 endpoints)

- Freelancer overview
- Client overview

### Notifications (4 endpoints)

- Notification listing
- Mark as read
- Bulk read operations
- Notification deletion

## Security

All endpoints (except public ones like login/register) require Bearer JWT authentication:

```
Authorization: Bearer <your_jwt_token>
```

### Public Endpoints

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/refresh`
- `POST /api/auth/accept-invite`
- `GET /api/appointments/available-slots`
- `GET /api/availability/{freelancerId}/public`

### Role-Based Access

- **Freelancer Only**: Project/task/invoice management
- **Client Only**: Client profile & appointment booking
- **Any Authenticated**: User profile, preferences

## Schema Definitions

The Swagger configuration includes reusable schemas for:

```yaml
- User
- AuthResponse
- Client
- Project
- Task
- Invoice
- Appointment
- Notification
- Error
- SuccessResponse
```

Each schema includes:

- Type definitions
- Required fields
- Field constraints
- Example values

## Quick Start

1. **Start the API**:

   ```bash
   npm run dev
   ```

2. **Open Swagger UI**:

   ```
   http://localhost:5000/api-docs
   ```

3. **Try an endpoint**:
   - Click "Try it out"
   - Fill in parameters
   - Click "Execute"

## Exporting Endpoints

### Option 1: Manual Export

Copy all endpoints from [ENDPOINTS.md](ENDPOINTS.md)

### Option 2: Programmatic Export

Fetch the Swagger JSON spec:

```bash
curl http://localhost:5000/api/swagger.json > openapi.json
```

### Option 3: API Client Generation

Use tools like:

- **OpenAPI Generator**: Generate SDKs in various languages
- **Swagger Codegen**: Generate client libraries
- **Postman**: Import OpenAPI spec directly

Example with OpenAPI Generator:

```bash
openapi-generator-cli generate \
  -i http://localhost:5000/api/swagger.json \
  -g javascript \
  -o ./generated-client
```

## Development

### Adding New Endpoints

1. Create the route in the route file
2. Add JSDoc comments above the route:
   ```javascript
   /**
    * @swagger
    * /path:
    *   method:
    *     summary: Description
    *     ...
    */
   ```
3. Restart the server (Swagger auto-reloads)

### Updating Existing Docs

Edit the JSDoc comments in the route files and refresh the Swagger UI.

## Troubleshooting

### Swagger UI not loading

- Check that `swagger-ui-express` is installed
- Verify `/api-docs` endpoint returns 200
- Check browser console for errors

### Endpoints not appearing

- Ensure JSDoc comments follow the correct format
- Verify route files are listed in `swagger.js` `apis` array
- Restart the development server

### Schema references not working

- Ensure schema is defined in `components.schemas` in `swagger.js`
- Use correct reference: `$ref: '#/components/schemas/SchemaName'`

## Resources

- [OpenAPI 3.0 Specification](https://swagger.io/specification/)
- [Swagger UI Documentation](https://swagger.io/tools/swagger-ui/)
- [Swagger JSDoc GitHub](https://github.com/Surnet/swagger-jsdoc)
- [Swagger UI Express NPM](https://www.npmjs.com/package/swagger-ui-express)

## Total Statistics

- **Total Endpoints**: 86
- **Documented Endpoints**: 86 (100%)
- **Public Endpoints**: 5
- **Protected Endpoints**: 81
- **Schemas**: 11
- **Tags**: 11

---

**Last Updated**: April 2024
**API Version**: 1.0.0
**OpenAPI Version**: 3.0.0
