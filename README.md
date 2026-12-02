Markdown
# Event & Ticket Booking Platform: Event Hive

A scalable, modular RESTful backend API for managing community events, ticket reservations with real-time seat inventory tracking, and role-based event organization. Built with **Node.js**, **Express 5**, **TypeScript (strict mode)**, and **PostgreSQL** using native parameterized SQL queries (`pg`).

---

## 🔗 Project Links

- **Github URL:** `https://github.com/Athiqur01/eventhive` 
- **Live Deployment URL:** `https://event-hive-nu-smoky.vercel.app/` 
- **Interview Video:** `https://drive.google.com/drive/folders/1owM8Rwnr-DlvREVAj8X4GkuXdB58PGrO?usp=sharing` 

---

## ✨ Key Features

- **Role-Based Access Control (RBAC):** Supports `attendee` and `organizer` roles with JWT authentication (`Authorization: Bearer <token>` and `Authorization: <token>`).
- **Event Management:** Organizers can create, update, and delete their own events with dynamic seat recalculation and confirmed-booking deletion protection.
- **Public Event Discovery:** Browse all events ordered newest-first or search by case-insensitive partial matches (`ILIKE`) on title and description.
- **Transactional Ticket Booking:** Validates seat availability, prevents past-event bookings, blocks organizers from booking their own events, and calculates total prices automatically.
- **Booking Cancellation:** Restores released seats back to the event inventory and guards against duplicate cancellations or post-event cancellations.
- **Raw Parameterized SQL:** Built directly on `pg` (`Pool`) with `$1, $2...` placeholders and database-level constraints (`CHECK`, `UNIQUE`, `NOT NULL`, `FOREIGN KEY`).

---

## 🛠️ Tech Stack & Architecture

- **Runtime:** Node.js (LTS 22.x / 24.x)
- **Language:** TypeScript (`strict: true`, `noImplicitAny: true`)
- **Framework:** Express.js v5.x
- **Database:** PostgreSQL (`pg` native driver, no ORMs)
- **Authentication:** `jsonwebtoken` & `bcrypt`
- **Validation:** `zod` via custom request validation middleware
- **Architecture:** Feature-based modular & layered structure (`route → controller → service → repository`) with centralized `AppError` handling.

## Installation:

1. **Prerequisites:** Install **Node.js** (`22.x` or `24.x`) and **PostgreSQL** (`15+`).
2. **Clone & Install:** Clone the repository, enter the project folder, and run `npm install`.
3. **Environment Setup:** Copy `.env.example` to `.env` and set `PORT`, `DATABASE_URL`, `JWT_SECRET`, and `JWT_EXPIRES_IN`.
4. **Database Setup:** Create the PostgreSQL database and run the SQL schema for `users`, `events`, and `bookings`.
5. **Start Server:** Run `npm run dev` for development, or `npm run build && npm start` for production.