import express, { type Application } from "express"
import cors from "cors"
import { authRoute } from "./modules/auth/auth.route";
import { eventRoute } from "./modules/event/event.route";
import { globalErrorHandler } from "./middleware/error.middleware";
import { bookingRoute } from "./modules/booking/booking.route";

export const app: Application = express()
app.use(express.json())
const corsOptions = {
  origin: ["http://localhost:5000"],
  optionsSuccessStatus: 200,
};
app.use(cors(corsOptions));

app.use("/api/v1/auth", authRoute)
app.use("/api/v1/events", eventRoute)
app.use("/api/v1/bookings", bookingRoute)

app.get("/", ()=>{
    console.log("Event hive is running successfully")
})

// Global error handler 
app.use(globalErrorHandler)