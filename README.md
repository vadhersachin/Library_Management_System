# LibraSpace – Library Management System

A MERN-stack Library Management System with separate administrator and student portals.

## Main features
- Admin dashboard with library statistics and recent activity
- Book catalogue: add, edit, delete and search
- Member directory and member management
- Book issue, return, request approval and fine tracking
- Student portal to browse books and track requests
- JWT-based authentication with role-based access
- Student phone number validation (exactly 10 digits)
- Responsive refreshed interface for desktop, tablet and mobile

## New in this version
- **Categories Management** – admin CRUD with colours and book counts; books now pick from the category list. Renaming a category updates its books; a category in use cannot be deleted. Existing book categories are imported automatically on first start.
- **Book Cover Upload** – JPG/PNG/WEBP/GIF up to 2 MB, validated by file signature, stored in `server/uploads/covers` and served at `/uploads/...`. Covers show in the admin table, student catalogue, dashboards and loan lists (with a lettered placeholder when none is set).
- **Fine Management** – `FINE_PER_DAY` (default ₹5, the same as before). Overdue fines accrue live; after return admins can **mark paid** or **waive** with a note. Students see their own fines. Existing returned loans keep their fine and appear as *pending*.
- **Reports & Analytics** – circulation trend, most borrowed books, active members, category breakdown, fine overview, overdue list, utilisation, print view and CSV export (loans, books, members, fines).
- **Notification System** – bell with unread count and a Notifications page. Events: new request, approve/reject, issue, return, fines paid/waived, due-soon (2 days) and overdue reminders (hourly job). Admins can send announcements to all students or one member.

## Requirements
- Node.js (LTS recommended)
- MongoDB Community Server running locally, or a MongoDB connection string

## Setup

### 1. Backend
Open a terminal in `server`:

```bash
npm install
```

Copy `.env.example` to `.env` and set your MongoDB connection string and a private JWT secret. Optional: `CLIENT_URL`, `FINE_PER_DAY`, `LOAN_DAYS` (default 14; the due date is counted from the approval day).

The new `multer` package is required, so run `npm install` again in `server`.

```bash
npm run dev
```

The API runs at `http://localhost:5000` by default.

### 2. Frontend
Open another terminal in `client`:

```bash
npm install
npm run dev
```

Open the Vite URL shown in the terminal (normally `http://localhost:5173`).

## Important
- Start MongoDB before starting the backend.
- Keep `.env` files private; never upload them to a public repository.
- Do not delete your existing MongoDB database when updating the project. No data migration is needed: new fields have defaults and old records keep working.
- Back up `server/uploads` together with the database if you deploy the project.
- Admin and student accounts use the role-specific login tabs.
