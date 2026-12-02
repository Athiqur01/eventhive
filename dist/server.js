
      import { createRequire } from 'module';
      const require = createRequire(import.meta.url);
    

// src/app.ts
import express from "express";
import cors from "cors";

// src/modules/auth/auth.route.ts
import { Router } from "express";

// src/modules/auth/auth.service.ts
import bcrypt from "bcrypt";

// src/config/db.ts
import { Pool } from "pg";

// src/config/env.ts
import dotenv from "dotenv";
import path from "path";
dotenv.config({
  path: path.join(process.cwd(), ".env")
});
var config = {
  database_url: process.env.DATABASE_URL,
  jwt_secret: process.env.JWT_SECRET,
  jwt_expire_in: process.env.JWT_EXPIRES_IN,
  port: process.env.PORT
};

// src/config/db.ts
var pool = new Pool({
  connectionString: config.database_url
});
var initDb = async () => {
  try {
    await pool.query(`
            CREATE TABLE IF NOT EXISTS users(
            id SERIAL PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            email VARCHAR(255) UNIQUE NOT NULL,
            password VARCHAR(255) NOT NULL,
            role VARCHAR(50)  DEFAULT 'attendee' 
                 CHECK (role IN ('attendee', 'organizer')),


            created_at TIMESTAMP DEFAULT NOW(),
            updated_at TIMESTAMP DEFAULT NOW()
            )
            
            `);
    await pool.query(`
                CREATE TABLE IF NOT EXISTS events(
                id SERIAL PRIMARY KEY,
                title TEXT NOT NULL,
                description TEXT NOT NULL,
                category VARCHAR(255) NOT NULL,
                date TIMESTAMP NOT NULL,
                location VARCHAR(255),
                total_seats INT NOT NULL CHECK (total_seats > 0),
                available_seats INT NOT NULL CHECK (available_seats >= 0 AND
                                available_seats <= total_seats),
                price NUMERIC(10, 2) NOT NULL DEFAULT 0.00 CHECK (price >= 0),
                organizer_id INT NOT NULL REFERENCES users (id),

                created_at TIMESTAMP DEFAULT NOW(),
                updated_at TIMESTAMP DEFAULT NOW()
                )
                `);
    await pool.query(`
            CREATE TABLE IF NOT EXISTS bookings(
            id SERIAL PRIMARY KEY,
            event_id INT NOT NULL REFERENCES events(id),
            attendee_id INT NOT NULL REFERENCES users(id),
            tickets_booked INT NOT NULL CHECK (tickets_booked >= 0),
            total_price NUMERIC(10, 2) NOT NULL,
            status VARCHAR(50) DEFAULT 'confirmed' 
                 CHECK (status IN ('confirmed', 'cancelled')),

            created_at TIMESTAMP DEFAULT NOW(),
            updated_at TIMESTAMP DEFAULT NOW()
            )

                    `);
  } catch (error) {
    console.log(error);
  }
};

// src/modules/auth/auth.service.ts
import jwt from "jsonwebtoken";

// src/middleware/error.middleware.ts
var AppError = class extends Error {
  statusCode;
  status;
  isOperational;
  constructor(message, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith("4") ? "fail" : "error";
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
};
var globalErrorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }
  const isOperational = err instanceof AppError;
  if (!isOperational) {
    console.error("Unexpected error:", err);
  }
  const error = isOperational ? err : new AppError("Internal Server Error", 500);
  res.status(error.statusCode).json({
    success: false,
    status: error.status,
    message: error.message
  });
};

// src/modules/auth/auth.service.ts
var signUp = async (payload) => {
  const { name, email, password, role } = payload;
  const hashPassword = await bcrypt.hash(password, 10);
  const result = await pool.query(`
        INSERT INTO users (name, email, password, role)
        VALUES($1, $2, $3, COALESCE($4, 'attendee')) RETURNING *
        `, [name, email, hashPassword, role]);
  console.log(result);
  delete result.rows[0].password;
  console.log(result);
  return result;
};
var login = async (payload) => {
  const { email, password } = payload;
  if (typeof email !== "string" || typeof password !== "string" || !/^\S+@\S+\.\S+$/.test(email) || password.length === 0) {
    throw new AppError("Valid email or paaword is required", 400);
  }
  const user = await pool.query(`
        SELECT * FROM users WHERE email=$1
        `, [email]);
  if (user.rowCount === 0) {
    throw new AppError("Invalid Email or password", 401);
  }
  const decodePassword = await bcrypt.compare(password, user.rows[0].password);
  console.log(decodePassword, "check password");
  if (!decodePassword) {
    throw new AppError("Invalid Email or password", 401);
  }
  const jwtPayload = {
    id: user.rows[0].id,
    role: user.rows[0].role
  };
  const jwt_token = jwt.sign(jwtPayload, config.jwt_secret, { expiresIn: "7d" });
  console.log(jwt_token);
  delete user.rows[0].password;
  delete user.rows[0].created_at;
  delete user.rows[0].updated_at;
  delete user.rows[0].password;
  const data = {
    jwt_token,
    user: user.rows[0]
  };
  return { user, data };
};
var authService = {
  signUp,
  login
};

// src/modules/auth/auth.controller.ts
var signUp2 = async (req, res) => {
  try {
    console.log(req.body);
    const result = await authService.signUp(req.body);
    res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: result.rows[0]
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "Email already registered",
        error
      });
    } else if (error.code === "23514") {
      return res.status(400).json({
        success: false,
        message: "validation failed ",
        error
      });
    } else {
      return res.status(500).json({
        success: false,
        message: "Internal server error",
        error
      });
    }
    console.log(error);
  }
};
var login2 = async (req, res) => {
  const result = await authService.login(req.body);
  res.status(200).json({
    success: true,
    message: "Login successful",
    data: result.data
  });
};
var authController = {
  signUp: signUp2,
  login: login2
};

// src/modules/auth/auth.route.ts
var route = Router();
route.post("/signup", authController.signUp);
route.post("/login", authController.login);
var authRoute = route;

// src/modules/event/event.route.ts
import { Router as Router2 } from "express";

// src/modules/event/event.service.ts
var createEvent = async (payload, organizer_id) => {
  const { title, description, category, date, location, total_seats, price } = payload;
  const result = await pool.query(`
        INSERT INTO events (title, description, category, date, location, total_seats,
        available_seats, price, organizer_id)
        VALUES($1,$2, $3, $4, $5, $6, $7, $8, $9) RETURNING *
    
        `, [title, description, category, date, location, total_seats, total_seats, price, organizer_id]);
  console.log("result:", result);
  return result;
};
var getAllEvent = async (payload) => {
  console.log(typeof payload);
  const result = await pool.query(`
        SELECT * FROM events WHERE (title ILIKE $1 OR description ILIKE $1)  ORDER BY created_at DESC
        `, [`%${payload}%`]);
  console.log("result", result);
  if (result.rowCount === 0) {
    return await pool.query(`
           SELECT * FROM events  ORDER BY created_at DESC
        `);
  }
  return result;
};
var getEventById = async (id) => {
  const idAsNumber = Number(id);
  console.log("id:", typeof id, typeof idAsNumber);
  if (!/^[1-9]\d*$/.test(id)) {
    throw new AppError("Invalid id", 400);
  }
  const result = await pool.query(`
        SELECT * FROM events WHERE id= $1
        `, [id]);
  if (result.rowCount === 0) {
    throw new AppError("Event not found", 404);
  }
  const result2 = await pool.query(
    `SELECT
       e.id,
       e.title,
       e.description,
       e.category,
       e.date,
       e.location,
       e.total_seats,
       e.available_seats,
       e.price,
       e.organizer_id,
       json_build_object(
         'id',    u.id,
         'name',  u.name,
         'email', u.email
       ) AS organizer,
       e.created_at,
       e.updated_at
     FROM events e
     JOIN users u ON u.id = e.organizer_id
     WHERE e.id = $1`,
    [id]
  );
  console.log("result2: ", result2);
  return result2;
};
var updateEvent = async (payload, id, user_id) => {
  const { title, description, category, date, location, total_seats, price } = payload;
  const event = await pool.query(`
        SELECT * FROM events WHERE id=$1
        `, [id]);
  if (event.rowCount === 0) {
    throw new AppError("Event not found", 404);
  }
  if (user_id != event.rows[0].organizer_id) {
    throw new AppError("Not the owoner", 403);
  }
  const bookings = await pool.query(`
        SELECT * FROM bookings WHERE event_id=$1 AND status=$2
        `, [id, "confirmed"]);
  console.log("bookings:::", bookings);
  const seatBooked = bookings.rows.reduce((sum, singleBook) => sum + singleBook.tickets_booked, 0);
  console.log(seatBooked);
  const availableSeat = total_seats ? total_seats - seatBooked : event.rows[0].available_seats;
  if (total_seats && availableSeat < 0) {
    throw new AppError("Bad Request", 401);
  }
  const result = await pool.query(`
      UPDATE events
      SET
      title= COALESCE($1, title),
      description= COALESCE($2, description),
      category= COALESCE($3, category),
      date= COALESCE($4, date),
      location= COALESCE($5, location),
      total_seats= COALESCE($6, total_seats),
      available_seats= COALESCE($7, price),
      price= COALESCE($8, price),

      updated_At= NOW()
      WHERE id=$9 RETURNING *
      `, [title ?? null, description ?? null, category ?? null, date ?? null, location ?? null, total_seats ?? null, availableSeat ?? null, price ?? null, id]);
  return result;
};
var deleteMyEvent = async (id, user_id) => {
  const event_id = Number(id);
  const event = await pool.query(`
        SELECT * FROM events WHERE id=$1
        `, [event_id]);
  console.log("event:", event);
  if (event.rowCount === 0) {
    throw new AppError("Event not found", 404);
  }
  if (user_id != event.rows[0].organizer_id) {
    throw new AppError("Not the owoner", 403);
  }
  const bookings = await pool.query(`
        SELECT * FROM bookings WHERE event_id=$1 AND status=$2
        `, [event_id, "confirmed"]);
  console.log("length: ", bookings.rows.length);
  if (bookings.rows.length) {
    throw new AppError("Event has Confirmed booking", 400);
  }
  console.log("confirmed", bookings.rows);
  await pool.query(`
        DELETE FROM bookings WHERE event_id=$1
        `, [id]);
  const result = await pool.query(`DELETE FROM events WHERE id = $1`, [id]);
  return result;
};
var eventService = {
  createEvent,
  getAllEvent,
  getEventById,
  updateEvent,
  deleteMyEvent
};

// src/modules/event/event.controller.ts
var createEvent2 = async (req, res) => {
  const result = await eventService.createEvent(req.body, req.user?.id);
  return res.status(201).json({
    success: true,
    message: "Event created successfully",
    data: result.rows[0]
  });
};
var getAllEvent2 = async (req, res) => {
  const search = typeof req.query.search === "string" ? req.query.search.trim() : void 0;
  const result = await eventService.getAllEvent(search);
  res.status(200).json({
    success: true,
    message: "Events retrieved successfully",
    data: result.rows
  });
};
var getEventById2 = async (req, res) => {
  const { id } = req.params;
  const result = await eventService.getEventById(id);
  res.status(200).json({
    success: true,
    message: "Events retrieved successfully",
    data: result.rows[0]
  });
};
var updateEvents = async (req, res) => {
  const result = await eventService.updateEvent(req.body, req.params.id, req.user.id);
  res.status(200).json({
    success: true,
    message: "Event updated successfully",
    data: result.rows[0]
  });
};
var deleteEvent = async (req, res) => {
  const user_id = req.user?.id;
  const event_id = req.params.id;
  const result = await eventService.deleteMyEvent(event_id, user_id);
  res.status(200).json({
    success: true,
    message: "Event updated successfully",
    data: result.rows[0]
  });
};
var eventController = {
  createEvent: createEvent2,
  getAllEvent: getAllEvent2,
  getEventById: getEventById2,
  updateEvents,
  deleteEvent
};

// src/middleware/auth.middleware.ts
import jwt2 from "jsonwebtoken";

// src/types/index.ts
var USER_ROLE = {
  attendee: "attendee",
  organizer: "organizer"
};

// src/middleware/auth.middleware.ts
var auth = (...roles) => {
  return async (req, res, next) => {
    const token = req.headers.authorization;
    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Missing/ Invalid Token"
      });
    }
    const decode = jwt2.verify(token, config.jwt_secret);
    const user = await pool.query(`
            SELECT * FROM users WHERE id=$1
            `, [decode.id]);
    if (user.rowCount === 0) {
      return res.status(401).json({
        success: false,
        message: "Missing/ Invalid Token"
      });
    }
    if (roles.length && !roles.includes(user.rows[0].role)) {
      return res.status(403).json({
        success: false,
        message: "Caller is not an organizer"
      });
    }
    req.user = decode;
    next();
  };
};

// src/modules/event/event.route.ts
var route2 = Router2();
route2.post("/", auth(USER_ROLE.organizer), eventController.createEvent);
route2.get("/", eventController.getAllEvent);
route2.get("/:id", eventController.getEventById);
route2.patch("/:id", auth(USER_ROLE.organizer), eventController.updateEvents);
route2.delete("/:id", auth(USER_ROLE.organizer), eventController.deleteEvent);
var eventRoute = route2;

// src/modules/booking/booking.route.ts
import { Router as Router3 } from "express";

// src/modules/booking/booking.service.ts
var createBooking = async (payload, attendee_id) => {
  console.log(payload);
  const { event_id, tickets_booked } = payload;
  const event = await pool.query(`
        SELECT * FROM events WHERE id=$1
        `, [event_id]);
  console.log("event:", event.rows[0]);
  if (event.rowCount === 0) {
    throw new AppError("Event not found", 404);
  }
  if (attendee_id === event.rows[0].organizer_id) {
    throw new AppError("Forbidden", 403);
  }
  if (event.rows[0].date < /* @__PURE__ */ new Date()) {
    throw new AppError("Event has already started", 400);
  }
  if (tickets_booked > event.rows[0].available_seats) {
    throw new AppError("Sould out", 400);
  }
  const total_price = tickets_booked * event.rows[0].price;
  const result = await pool.query(`
        INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price)
        VALUES($1,$2, $3, $4) RETURNING *
        `, [event_id, attendee_id, tickets_booked, total_price]);
  if (result.rowCount === 0) {
    throw new AppError("Something went error. Try again.", 400);
  }
  const availableSeats = event.rows[0].available_seats - tickets_booked;
  const updateAvailableSeat = await pool.query(`
      UPDATE events
      SET
      available_seats= COALESCE($1, available_seats),
      updated_At= NOW()
      WHERE id=$2 RETURNING *
      `, [availableSeats, event_id]);
  console.log(updateAvailableSeat);
  return result;
};
var getMyBooking = async (user_id) => {
  const result = await pool.query(
    `SELECT
       b.id,
       json_build_object(
         'id',       e.id,
         'title',    e.title,
         'date',     e.date,
         'location', e.location
       ) AS events,
       b.tickets_booked,
       b.total_price,
       b.status,
       b.created_at
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC`,
    [user_id]
  );
  return result;
};
var cancleMyBooking = async (booking_id, user_id) => {
  console.log(typeof booking_id, typeof user_id);
  const bookingIdAsNumber = Number(booking_id);
  const booking = await pool.query(`
    SELECT * FROM bookings WHERE id=$1
    `, [bookingIdAsNumber]);
  console.log(booking);
  if (booking.rowCount === 0) {
    throw new AppError("Not found", 404);
  }
  if (user_id != booking.rows[0].attendee_id) {
    throw new AppError("Forbidden", 403);
  }
  if (booking.rows[0].status === "cancelled") {
    throw new AppError("Conflict: Booking has already cancelled", 409);
  }
  const event = await pool.query(`
        SELECT * FROM events WHERE id=$1
        `, [booking.rows[0].event_id]);
  console.log(event.rows[0].date);
  if (event.rows[0].date < /* @__PURE__ */ new Date()) {
    throw new AppError("Booking cannot be cancelled because the event has started)", 400);
  }
  const result = await pool.query(`
        UPDATE bookings
        SET
        status= $1,
        updated_At= NOW()
        WHERE id=$2 RETURNING *
        `, ["cancelled", bookingIdAsNumber]);
  if (result.rowCount === 0) {
    throw new AppError("Something went error. Try again.", 400);
  }
  const availableSeat = event.rows[0].available_seats + booking.rows[0].tickets_booked;
  await pool.query(`
        UPDATE events
        SET
        available_seats= $1,
        updated_At= NOW()
        WHERE id= $2
        `, [availableSeat, booking.rows[0].event_id]);
  return result;
};
var bookingService = {
  createBooking,
  getMyBooking,
  cancleMyBooking
};

// src/modules/booking/booking.controller.ts
var createBooking2 = async (req, res) => {
  const user_id = req.user?.id;
  const result = await bookingService.createBooking(req.body, user_id);
  res.status(201).json({
    success: true,
    message: "Tickets booked successfully",
    data: result.rows[0]
  });
};
var getMyBooking2 = async (req, res) => {
  const user_id = req.user?.id;
  console.log("user id: ", typeof user_id);
  const result = await bookingService.getMyBooking(user_id);
  res.status(200).json({
    success: true,
    message: "Bookings retrieved successfully",
    data: result.rows
  });
};
var cancleMyBooking2 = async (req, res) => {
  const booking_id = req.params.id;
  const user_id = req.user?.id;
  const result = await bookingService.cancleMyBooking(booking_id, user_id);
  res.status(200).json({
    success: true,
    message: "Booking cancelled successfully",
    data: result.rows[0]
  });
};
var boookingController = {
  createBooking: createBooking2,
  getMyBooking: getMyBooking2,
  cancleMyBooking: cancleMyBooking2
};

// src/modules/booking/booking.route.ts
var route3 = Router3();
route3.post("/", auth(USER_ROLE.attendee, USER_ROLE.organizer), boookingController.createBooking);
route3.get("/", auth(USER_ROLE.attendee, USER_ROLE.organizer), boookingController.getMyBooking);
route3.patch("/:id/cancel", auth(USER_ROLE.attendee, USER_ROLE.organizer), boookingController.cancleMyBooking);
var bookingRoute = route3;

// src/app.ts
var app = express();
app.use(express.json());
var corsOptions = {
  origin: ["http://localhost:5000"],
  optionsSuccessStatus: 200
};
app.use(cors(corsOptions));
app.use("/api/v1/auth", authRoute);
app.use("/api/v1/events", eventRoute);
app.use("/api/v1/bookings", bookingRoute);
app.get("/", () => {
  console.log("Event hive is running successfully");
});
app.use(globalErrorHandler);

// src/server.ts
var main = async () => {
  initDb();
  app.listen(config.port, () => {
    console.log(`Example app listening on port ${config.port}`);
  });
};
main();
//! signup operation
//! login operation
//! signin
//! create event
//! get all event
//! get event by id
//! update events
//! Delete event
//! get single event by id
//! delete event
//! Create booking
//! get my booking
//! cancle booking
//! create booking
//! Cancle my booking
//# sourceMappingURL=server.js.map