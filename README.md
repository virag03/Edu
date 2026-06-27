# School Management System

Mobile app (Expo/React Native) + Node.js/Express API + MySQL.

## Roles & workflow

1. **Admin** — full control: create teachers, classes, subjects, enroll students, school-wide notices.
2. **Teacher** — creates classes first (e.g. `10th` + `B`), views enrolled students, publishes timetable, homework (image + description + due date), marks attendance (P/A), class notices and school-wide notices.
3. **Student** (also used as **parent** account) — registers by selecting a class, then sees only their class data: homework, timetable, attendance, notices.

There is **no separate parent role**.

## Setup

### Database

```bash
mysql -u root -p < backend/models/schema.sql
# If upgrading an old database:
mysql -u root -p < backend/models/migrate.sql
cd backend && npm run seed
```

### Backend

```bash
cd backend
npm install
# Configure backend/.env (DB_*, JWT_*)
npm run dev
```

### Mobile

```bash
cd mobile
npm install
# Set your PC IP in mobile/src/services/api.ts (API_BASE)
npx expo start
```

## Demo accounts (after seed)

| Role    | Email              | Password     |
|---------|--------------------|--------------|
| Admin   | admin@demo.com     | password123  |
| Teacher | teacher@demo.com   | password123  (owns 10th B) |
| Teacher | teacher2@demo.com  | password123  (owns 8th A) |
| Student | student@demo.com   | password123  (10th B) |
| Student | student2@demo.com  | password123  (8th A) |

New students: **Register** on login screen → pick class → create account.

## API highlights

- `GET /api/classes` — public class list for registration
- `POST /api/auth/register` — student signup + class enrollment
- `POST /api/teacher/classes` — teacher creates class
- `GET /api/teacher/classes/:id/students` — students in class
- `POST /api/homework` — multipart image + description + due date
- `POST /api/teacher/timetable` — teacher publishes timetable
- `POST /api/announcements` — class or school notices
