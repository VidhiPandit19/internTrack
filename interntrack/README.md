# 🎓 InternTrack
### Internship Evaluation & Management System

A full-stack SaaS application for universities to manage, track, and evaluate student internships efficiently.

---

## ✨ Features

### 🔐 Authentication & Security
- Email OTP verification via Nodemailer
- JWT-based protected routes
- Role-based access control (Admin / Mentor / Student)
- Pending approval system — admin must approve before login
- Forgot / Reset password with secure token
- Optional email domain restriction (e.g. `@university.edu`)

### 👨‍🎓 Student Portal
- Submit weekly internship logs (with file upload)
- Track log status (Pending / Approved / Rejected)
- View mentor feedback and marks per log
- Progress bar tracking over 12 weeks
- Real-time notifications when logs are reviewed

### 👨‍🏫 Mentor Portal
- View **only** assigned students' logs (strict isolation)
- Approve / Reject logs with feedback and marks (0–100)
- Dashboard with pending review count
- Email + in-app notifications on new submissions

### 🛡️ Admin Portal
- Approve or reject newly registered users
- Assign / reassign / remove mentors from students
- View all students, mentors, and logs
- Dashboard analytics (totals, pending alerts)
- Bar chart overview with Recharts

---

## 🗂️ Folder Structure

```
interntrack/
├── backend/
│   ├── config/
│   │   ├── db.js               # MySQL pool + schema init
│   │   └── email.js            # Nodemailer + HTML templates
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── studentController.js
│   │   ├── mentorController.js
│   │   └── adminController.js
│   ├── middleware/
│   │   ├── auth.js             # JWT verify + role guard
│   │   └── upload.js           # Multer config
│   ├── routes/
│   │   ├── auth.js
│   │   ├── admin.js
│   │   └── index.js            # student + mentor routers
│   ├── uploads/                # File storage (auto-created)
│   ├── server.js
│   ├── .env.example
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── layout/
│   │   │   │   ├── AuthLayout.jsx
│   │   │   │   └── DashboardLayout.jsx
│   │   │   └── ui/
│   │   │       ├── LoadingSpinner.jsx
│   │   │       ├── StatCard.jsx
│   │   │       ├── StatusBadge.jsx
│   │   │       └── EmptyState.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── LoginPage.jsx
│   │   │   ├── RegisterPage.jsx
│   │   │   ├── OTPVerificationPage.jsx
│   │   │   ├── ForgotPasswordPage.jsx
│   │   │   ├── ResetPasswordPage.jsx
│   │   │   ├── student/
│   │   │   │   ├── Dashboard.jsx
│   │   │   │   ├── Logs.jsx
│   │   │   │   └── SubmitLog.jsx
│   │   │   ├── mentor/
│   │   │   │   ├── Dashboard.jsx
│   │   │   │   ├── Students.jsx
│   │   │   │   ├── Logs.jsx
│   │   │   │   └── LogDetail.jsx
│   │   │   └── admin/
│   │   │       ├── Dashboard.jsx
│   │   │       ├── Users.jsx
│   │   │       ├── Logs.jsx
│   │   │       └── Mentors.jsx
│   │   ├── utils/
│   │   │   └── api.js
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── package.json
│
├── package.json               # Root runner (concurrently)
└── README.md
```

---

## 🗄️ Database Schema

### `users`
| Column | Type | Notes |
|---|---|---|
| id | INT PK AUTO_INCREMENT | |
| name | VARCHAR(255) | |
| email | VARCHAR(255) UNIQUE | |
| password | VARCHAR(255) | bcrypt hashed |
| role | ENUM(student, mentor, admin) | |
| universityId | VARCHAR(100) | |
| department | VARCHAR(255) | |
| mentorId | INT FK → users.id | students only |
| status | ENUM(pending, approved, rejected) | |
| emailVerified | BOOLEAN | |
| otp | VARCHAR(10) | temporary |
| otpExpiry | DATETIME | |
| resetToken | VARCHAR(255) | |
| resetTokenExpiry | DATETIME | |

### `weekly_logs`
| Column | Type | Notes |
|---|---|---|
| id | INT PK AUTO_INCREMENT | |
| studentId | INT FK → users.id | |
| weekNumber | INT | 1–12 |
| title | VARCHAR(255) | |
| description | TEXT | |
| file | VARCHAR(500) | stored filename |
| fileName | VARCHAR(255) | original name |
| status | ENUM(pending, approved, rejected) | |
| feedback | TEXT | mentor feedback |
| marks | INT | 0–100 |

### `notifications`
| Column | Type | Notes |
|---|---|---|
| id | INT PK AUTO_INCREMENT | |
| userId | INT FK → users.id | |
| title | VARCHAR(255) | |
| message | TEXT | |
| type | ENUM(info, success, warning, error) | |
| isRead | BOOLEAN | |

---

## 🚀 Quick Start

### 1. Clone & Install
```bash
git clone <repo-url>
cd interntrack
npm run install:all
```

### 2. Configure Backend
```bash
cd backend
cp .env.example .env
# Edit .env with your DB credentials, email config, JWT secret
```

### 3. Set up MySQL
```sql
CREATE DATABASE interntrack;
```
The app auto-creates tables on first run, and seeds a default admin.

### 4. Run Development Servers
```bash
# From project root:
npm run dev

# Or individually:
npm run dev:backend    # http://localhost:5000
npm run dev:frontend   # http://localhost:3000
```

### 5. Login
```
Email:    admin@university.edu
Password: Admin@123
```

---

## 🌐 API Reference

### Auth
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register student/mentor |
| POST | `/api/auth/verify-otp` | Verify email OTP |
| POST | `/api/auth/resend-otp` | Resend OTP |
| POST | `/api/auth/login` | Login |
| GET  | `/api/auth/me` | Get current user |
| POST | `/api/auth/forgot-password` | Request reset link |
| POST | `/api/auth/reset-password` | Reset with token |

### Student (requires auth + student role)
| Method | Endpoint | Description |
|---|---|---|
| GET  | `/api/student/dashboard` | Dashboard stats |
| GET  | `/api/student/logs` | List own logs |
| POST | `/api/student/logs` | Submit new log |
| GET  | `/api/student/logs/:id` | Get single log |
| PUT  | `/api/student/logs/:id` | Update log |
| GET  | `/api/student/notifications` | Notifications |

### Mentor (requires auth + mentor role)
| Method | Endpoint | Description |
|---|---|---|
| GET  | `/api/mentor/dashboard` | Dashboard |
| GET  | `/api/mentor/students` | Assigned students |
| GET  | `/api/mentor/logs` | Assigned students' logs |
| GET  | `/api/mentor/logs/:id` | Single log |
| PUT  | `/api/mentor/logs/:id/review` | Review a log |

### Admin (requires auth + admin role)
| Method | Endpoint | Description |
|---|---|---|
| GET  | `/api/admin/dashboard` | Analytics |
| GET  | `/api/admin/users` | All users (paginated) |
| PUT  | `/api/admin/users/:id/approve` | Approve user |
| PUT  | `/api/admin/users/:id/reject` | Reject user |
| DELETE | `/api/admin/users/:id` | Delete user |
| GET  | `/api/admin/mentors` | All mentors |
| PUT  | `/api/admin/students/:id/assign-mentor` | Assign mentor |
| PUT  | `/api/admin/students/:id/remove-mentor` | Remove mentor |
| GET  | `/api/admin/logs` | All logs |

---

## 🌍 Deployment

### Frontend → Vercel
```bash
cd frontend && npm run build
# Deploy /dist folder or connect GitHub repo to Vercel
# Set: VITE_API_URL=https://your-backend.onrender.com/api
```

### Backend → Render
- Build command: `npm install`
- Start command: `node server.js`
- Set all `.env` variables in Render dashboard

### Database → PlanetScale / Railway
- Create a MySQL database
- Copy connection string into `DB_*` environment variables

---

## 📧 Email Setup (Gmail)

1. Enable 2-Factor Authentication on your Gmail account
2. Go to **Google Account → Security → App Passwords**
3. Generate an app password for "Mail"
4. Set in `.env`:
```env
EMAIL_USER=your@gmail.com
EMAIL_PASS=your-16-char-app-password
```

---

## 🔒 Security Notes

- Passwords hashed with **bcrypt** (12 rounds)
- JWT tokens expire in **7 days** (configurable)
- All mentor routes verify the student belongs to that mentor
- Admin routes fully protected with role guard
- File uploads restricted to PDF, images, Word docs (max 10MB)
- Email domain restriction configurable via `ALLOWED_DOMAIN`

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite + Tailwind CSS |
| Fonts | Sora (display) + DM Sans (body) |
| Charts | Recharts |
| Routing | React Router v6 |
| HTTP Client | Axios |
| Backend | Node.js + Express.js |
| Database | MySQL 8 + mysql2 |
| Auth | JWT + bcryptjs |
| Email | Nodemailer |
| File Upload | Multer |
| Notifications | Toast (react-hot-toast) |
