# BFF Backend — NestJS Auth Server

<p align="center">
  <img src="https://nestjs.com/img/logo-small.svg" width="80" alt="NestJS Logo" />
</p>

The backend server of a **Backend-For-Frontend (BFF) Authentication** project. Built with **NestJS**, this server is the **security core** — it handles all OAuth communication with Auth0, manages sessions via HTTP-only cookies, and provides a role-based REST API for user management. Pair with [bff-frontend](https://github.com/LahiruLiyanage/Enterprise-authentication-architecture-bff-frontend) for the complete system.

> **Key Principle**: The frontend never touches tokens. All Auth0 interaction happens here.

## 🏗️ Architecture — Where This Server Fits

```
                                    ┌───── THIS SERVER ─────┐
                                    │                       │
┌──────────────────┐   Cookie       │  ┌─────────────────┐  │   M2M API    ┌───────────┐
│  Angular Client  │ ─────────────► │  │  Passport.js    │  │ ───────────► │   Auth0   │
│                  │                │  │  (Auth0 Flow)   │  │              │           │
│ • Sends cookie   │   JSON         │  ├─────────────────┤  │              │ • Login   │
│ • Gets user data │ ◄───────────── │  │  RolesGuard     │  │              │ • Users   │
│                  │                │  │  (MongoDB)      │  │              │ • Roles   │
└──────────────────┘                │  ├─────────────────┤  │              └───────────┘
                                    │  │  Session Store  │  │
                                    │  │  (express)      │  │
                                    │  └───────┬─────────┘  │
                                    └──────────┼────────────┘
                                               │
                                               ▼
                                       ┌──────────────────┐
                                       │   MongoDB        │
                                       │  • Users         │
                                       │  • Roles         │
                                       │  • No passwords  │
                                       └──────────────────┘
```

## 🛠️ Tech Stack

| Technology            | Version | Purpose                                  |
|-----------------------|---------|------------------------------------------|
| **NestJS**            | 11.x    | Application framework                    |
| **Passport.js**       | Latest  | Auth0 strategy (Authorization Code Flow) |
| **Auth0 SDK**         | 5.x     | Management API (user CRUD via M2M)       |
| **Mongoose**          | Latest  | MongoDB ODM                              |
| **express-session**   | Latest  | Server-side session store                |
| **class-validator**   | Latest  | Request DTO validation                   |
| **class-transformer** | Latest  | DTO transformation                       |

## 🌟 Features

- **Authorization Code Flow** — Full OAuth2 flow handled server-side via Passport
- **HTTP-Only Session Cookies** — Secure, SameSite=Lax, no JS access
- **Auto-Create on First Login** — Users automatically registered in MongoDB
- **Role-Based Access Control** — `@Roles('admin')` decorator + `RolesGuard`
- **Auth0 Management API** — Create, update, and block users in Auth0
- **Auth0-First User Creation** — Passwords managed exclusively by Auth0
- **Auto-Rollback** — If MongoDB save fails after Auth0 creation, Auth0 user is deleted
- **Soft Deletes** — Users deactivated in MongoDB + blocked in Auth0
- **Paginated & Searchable** — User listing with pagination and text search
- **DTO Validation** — All inputs validated via `class-validator` decorators

## 📁 Project Structure

```
src/
├── main.ts                              # Bootstrap, CORS, session, validation
├── app.module.ts                        # Root module (MongoDB, Auth, Users)
│
├── auth/
│   ├── auth.controller.ts               # /auth/login, /callback, /user, /logout
│   ├── auth.service.ts                  # Auth utility methods
│   ├── auth.module.ts                   # Module config + RolesGuard export
│   │
│   ├── stratergies/
│   │   └── auth0.strategy.ts            # Passport Auth0 strategy config
│   │
│   ├── serialization/
│   │   └── serialization.provider.ts    # Session serializer for Passport
│   │
│   ├── guards/
│   │   ├── authenticated.guard.ts       # Checks req.isAuthenticated()
│   │   ├── optional-auth.guard.ts       # Passes even if not authenticated
│   │   └── roles.guard.ts              # Checks user role from MongoDB
│   │
│   ├── decorators/
│   │   ├── current-user.decorator.ts    # @CurrentUser() param decorator
│   │   └── roles.decorator.ts           # @Roles('admin') metadata decorator
│   │
│   ├── interfaces/
│   │   └── auth0-user.interface.ts      # Auth0 profile type definition
│   │
│   └── services/
│       └── auth0-management.service.ts  # Auth0 Management API wrapper
│
└── users/
    ├── users.controller.ts              # CRUD endpoints with RBAC
    ├── users.service.ts                 # MongoDB operations (paginated)
    ├── users.module.ts                  # Module config (forwardRef)
    │
    ├── schemas/
    │   └── user.schema.ts               # Mongoose schema (no password field)
    │
    └── dto/
        ├── create-user.dto.ts           # Validated creation input
        └── update-user.dto.ts           # Validated update input
```

## 💻 Getting Started

### Prerequisites

- **Node.js** v18+
- **npm** v9+
- **MongoDB** (Atlas or local instance)
- **Auth0 Account** with:
  - A **Regular Web Application** (for Authorization Code Flow)
  - A **Machine-to-Machine Application** (for Management API)

### Installation

```bash
npm install
```

### Environment Variables

Create a `.env` file in this directory:

```env
# Auth0 — Regular Web Application
AUTH0_DOMAIN=your-tenant.us.auth0.com
AUTH0_CLIENT_ID=your_web_app_client_id
AUTH0_CLIENT_SECRET=your_web_app_client_secret
AUTH0_CALLBACK_URL=http://localhost:3000/auth/callback

# Auth0 — Machine-to-Machine (Management API)
AUTH0_MGMT_CLIENT_ID=your_m2m_client_id
AUTH0_MGMT_CLIENT_SECRET=your_m2m_client_secret

# MongoDB
MONGO_URI=mongodb+srv://user:password@cluster.mongodb.net/bff-auth

# Session
SESSION_SECRET=your-super-secret-key-change-in-production

# Frontend URL (for redirects and CORS)
FRONTEND_URL=http://localhost:4200
```

### Running

```bash
# Development (with hot reload)
npm run start:dev

# Production build
npm run build
npm run start:prod

# Debug mode
npm run start:debug
```

Server runs at `http://localhost:3000`.

## 🔐 Authentication Flow

```
1. GET /auth/login
   └─► Passport redirects browser to Auth0 login page

2. User authenticates on Auth0
   └─► Auth0 redirects to GET /auth/callback with authorization code

3. GET /auth/callback (the critical endpoint)
   ├─► Passport exchanges code for tokens (server-side)
   ├─► Looks up user in MongoDB by auth0Id
   ├─► If not found → auto-creates user (first login)
   ├─► Updates lastLoginAt timestamp
   ├─► Creates server-side session (tokens stored here, NOT in browser)
   ├─► Sets HTTP-only cookie on the response
   └─► Redirects browser to FRONTEND_URL/dashboard

4. GET /auth/user (cookie sent automatically by browser)
   ├─► Reads session from cookie
   ├─► Fetches user from MongoDB
   └─► Returns { authenticated: true, user: { id, email, fullName, role, ... } }

5. GET /auth/logout
   ├─► Destroys server-side session
   ├─► Clears the session cookie
   └─► Redirects to Auth0 /v2/logout (ends Auth0 session too)
```

## 🔑 API Reference

### Auth Endpoints

| Method | Endpoint         | Auth   | Description                                       |
|--------|------------------|--------|---------------------------------------------------|
| `GET`  | `/auth/login`    | —      | Initiates Auth0 Authorization Code Flow           |
| `GET`  | `/auth/callback` | Auth0  | Handles OAuth callback, creates session           |
| `GET`  | `/auth/user`     | Cookie | Returns authenticated user info from MongoDB      |
| `GET`  | `/auth/logout`   | Cookie | Destroys session + redirects to Auth0 logout      |

### User Management Endpoints

| Method   | Endpoint           | Role     | Description                                   |
|----------|--------------------|----------|-----------------------------------------------|
| `POST`   | `/users`           | Admin    | Create user in Auth0 + MongoDB (with rollback)|
| `GET`    | `/users`           | Admin    | List all users (paginated, searchable)        |
| `GET`    | `/users/me`        | Any      | Get own profile from MongoDB                  |
| `PATCH`  | `/users/:id`       | Admin    | Update user in MongoDB (syncs name to Auth0)  |
| `DELETE` | `/users/:id`       | Admin    | Soft delete in MongoDB + block in Auth0       |
| `GET`    | `/users/public`    | —        | Public test endpoint                          |
| `GET`    | `/users/greeting`  | Optional | Auth-aware greeting (works for guests too)    |
| `GET`    | `/users/dashboard` | Any      | Dashboard data for authenticated users        |

### Query Parameters — `GET /users`

| Param    | Type   | Default | Description             |
|----------|--------|---------|-------------------------|
| `page`   | number | 1       | Page number             |
| `limit`  | number | 10      | Items per page          |
| `search` | string | —       | Search by name or email |

## 🛡️ Security Highlights

- ✅ **HTTP-only cookies** — Session cookies cannot be accessed via JavaScript
- ✅ **SameSite=Lax** — CSRF protection on cookies
- ✅ **Secure flag** — HTTPS-only in production environments
- ✅ **No passwords in MongoDB** — Auth0 manages all credentials
- ✅ **CORS with credentials** — Only `FRONTEND_URL` origin is allowed
- ✅ **ValidationPipe** — All incoming DTOs validated by class-validator
- ✅ **RolesGuard** — Queries MongoDB role on every protected request
- ✅ **Auto-rollback** — Failed MongoDB saves trigger Auth0 user deletion
- ✅ **Soft deletes** — Users deactivated, never hard-deleted

## 🧩 Key Design Patterns

### Auth0-First User Creation

```
Admin clicks "Create User" → POST /users
  ├── 1. Create user in Auth0 (with password)
  ├── 2. Save to MongoDB (without password)
  └── 3. If step 2 fails → Delete from Auth0 (rollback)
```

### Session-Based RBAC (Not JWT-Based)

```
Traditional:  JWT token → decode → check 'permissions' claim
BFF Pattern:  Cookie → read session → get auth0Id → MongoDB lookup → check 'role' field

Why? Because in BFF, there's no JWT on the frontend to decode.
The backend checks the database on every request for the latest role.
```

### forwardRef Circular Dependency

```
AuthModule ←──needs──► UsersModule
  AuthController needs UsersService (to look up users in callback)
  UsersController needs Auth0ManagementService (to create users in Auth0)

Solution: forwardRef(() => UsersModule) in AuthModule
          forwardRef(() => AuthModule) in UsersModule
```

## 🧪 Testing

```bash
# Unit tests
npm run test

# Watch mode
npm run test:watch

# Coverage report
npm run test:cov

# E2E tests
npm run test:e2e
```

## 📜 License

This project is open-source and available under the [MIT License](LICENSE).

## 📩 Contact

- 💼 LinkedIn: [LahiruLiyanage](https://www.linkedin.com/in/lahiruliyanage/)
- 🖥️ GitHub: [@LahiruLiyanage](https://github.com/LahiruLiyanage)
- 📧 Email: [lhlahiru95@gmail.com](mailto:lhlahiru95@gmail.com)

---

© 2026 Lahiru Liyanage. Built for learning and reference.
