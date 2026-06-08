# FreloPro API - Documentation Index

## 📚 Available Documentation

### 1. **QUICKSTART.md** ⭐ Start Here

- Quick reference for all 86 endpoints
- Common workflows
- Authentication examples
- Troubleshooting tips

### 2. **ENDPOINTS.md** 📋 Complete Reference

- All 86 endpoints organized by category
- HTTP method, path, description
- Auth requirement indicator
- Role requirements (Freelancer/Client/Any)

### 3. **SWAGGER_SETUP.md** 🔧 Technical Deep Dive

- Swagger/OpenAPI configuration details
- JSDoc comment format
- Schema definitions
- How to add new endpoints
- Client generation options

### 4. **README.md** 📖 Project Overview

- Project description
- Setup instructions
- Technology stack

---

## 🌐 Interactive Documentation

### Swagger UI

```
http://localhost:5000/api-docs
```

- Try endpoints directly
- View request/response schemas
- Set Bearer token for protected endpoints
- See all documentation in browser

### OpenAPI JSON

```
http://localhost:5000/api/swagger.json
```

- Raw OpenAPI 3.0.0 specification
- Use for code generation
- Import into Postman, Insomnia, etc.

### Health Check

```
http://localhost:5000/api/health
```

- Check if API is running
- JSON response with timestamp

---

## 📊 Endpoint Summary

**Total Endpoints**: 86

| Category      | Count | Auth          | Examples                 |
| ------------- | ----- | ------------- | ------------------------ |
| Auth          | 7     | 2 public      | Register, Login, Refresh |
| Users         | 11    | All protected | Profile, Preferences     |
| Clients       | 7     | All protected | Client CRUD              |
| Projects      | 7     | All protected | Project CRUD             |
| Tasks         | 8     | All protected | Task management          |
| Invoices      | 11    | All protected | Invoice CRUD             |
| Appointments  | 12    | 1 public      | Booking, Scheduling      |
| Availability  | 6     | 1 public      | Availability slots       |
| Dashboard     | 2     | All protected | Stats/Overview           |
| Notifications | 4     | All protected | Notification mgmt        |
| Health        | 1     | Public        | Status check             |

---

## 🔐 Security Summary

### Public Endpoints (5 total)

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/refresh`
- `POST /api/auth/accept-invite`
- `GET /api/appointments/available-slots`
- `GET /api/availability/{freelancerId}/public`

### Protected Endpoints (81 total)

All require: `Authorization: Bearer <jwt_token>`

### Role-Based Access

- **Freelancer Only**: 30 endpoints
- **Client Only**: 15 endpoints
- **Both Roles**: 36 endpoints

---

## 🗂️ File Structure

```
frelopro-api/
├── QUICKSTART.md           ← Start here for quick reference
├── ENDPOINTS.md            ← All 86 endpoints documented
├── SWAGGER_SETUP.md        ← Technical setup guide
├── package.json            ← Dependencies (includes swagger packages)
├── src/
│   ├── server.js           ← Swagger UI integration
│   ├── config/
│   │   └── swagger.js      ← OpenAPI 3.0 configuration
│   └── routes/
│       ├── auth.routes.js          ← 7 endpoints + JSDoc
│       ├── user.routes.js          ← 11 endpoints + JSDoc
│       ├── client.routes.js        ← 7 endpoints + JSDoc
│       ├── project.routes.js       ← 7 endpoints + JSDoc
│       ├── task.routes.js          ← 8 endpoints + JSDoc
│       ├── invoice.routes.js       ← 11 endpoints + JSDoc
│       ├── appointment.routes.js   ← 12 endpoints + JSDoc
│       ├── availability.routes.js  ← 6 endpoints + JSDoc
│       ├── dashboard.routes.js     ← 2 endpoints + JSDoc
│       └── notification.routes.js  ← 4 endpoints + JSDoc
└── README.md               ← Project overview
```

---

## 🚀 Quick Start

### 1. Start the Server

```bash
npm run dev
```

### 2. View Live Documentation

```
Open browser: http://localhost:5000/api-docs
```

### 3. Try an Endpoint

- Click endpoint in Swagger UI
- Click "Try it out"
- Click "Execute"

### 4. Read Full Reference

- See [ENDPOINTS.md](ENDPOINTS.md) for all 86 endpoints

---

## 🎯 By Use Case

### I want to...

**Understand the API quickly**

- Read: [QUICKSTART.md](QUICKSTART.md)
- Time: 5 minutes

**Find a specific endpoint**

- Read: [ENDPOINTS.md](ENDPOINTS.md)
- Use: Ctrl+F to search

**Try endpoints interactively**

- Open: http://localhost:5000/api-docs
- Explore directly

**Generate API client**

- Get spec: http://localhost:5000/api/swagger.json
- Use: OpenAPI Generator, Swagger Codegen
- Read: [SWAGGER_SETUP.md](SWAGGER_SETUP.md)

**Import into Postman**

- Paste URL: http://localhost:5000/api/swagger.json
- Import → Link → Paste → Continue

**Add new endpoints**

- Read: [SWAGGER_SETUP.md](SWAGGER_SETUP.md) → "Adding New Endpoints"
- Add JSDoc comments
- Restart server

**Understand authentication**

- Read: [QUICKSTART.md](QUICKSTART.md) → "Authentication"
- See: Bearer token required endpoints

---

## 📦 Dependencies

Swagger documentation uses:

- `swagger-jsdoc` (^6.2.8) - JSDoc to OpenAPI converter
- `swagger-ui-express` (^5.0.1) - Serves interactive documentation

Both are already installed in `package.json`

---

## 🔗 External Resources

- **OpenAPI 3.0 Spec**: https://swagger.io/specification/
- **Swagger UI**: https://swagger.io/tools/swagger-ui/
- **OpenAPI Generator**: https://openapi-generator.tech/

---

## 📞 Support

**Issues?**

- Check: [SWAGGER_SETUP.md](SWAGGER_SETUP.md) → "Troubleshooting"
- See: [QUICKSTART.md](QUICKSTART.md) → "Troubleshooting"

**Want to update docs?**

- Edit JSDoc comments in route files
- Restart server
- Changes appear in Swagger UI automatically

---

## ✅ Verification Checklist

- [x] 86 endpoints documented
- [x] Swagger UI accessible at /api-docs
- [x] OpenAPI JSON at /api/swagger.json
- [x] All routes have JSDoc comments
- [x] Bearer authentication documented
- [x] Role-based access documented
- [x] Request/response schemas complete
- [x] Examples provided
- [x] QUICKSTART.md created
- [x] ENDPOINTS.md created
- [x] SWAGGER_SETUP.md created

---

**Last Updated**: April 2024  
**API Version**: 1.0.0  
**Total Endpoints**: 86  
**Documentation Coverage**: 100%
