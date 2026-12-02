import { Router } from "express";
import { boookingController } from "./booking.controller";
import { auth } from "../../middleware/auth.middleware";
import { USER_ROLE } from "../../types";

const route= Router()

route.post("/", auth(USER_ROLE.attendee, USER_ROLE.organizer), boookingController.createBooking)
route.get("/", auth(USER_ROLE.attendee, USER_ROLE.organizer), boookingController.getMyBooking)
route.patch("/:id/cancel", auth(USER_ROLE.attendee, USER_ROLE.organizer), boookingController.cancleMyBooking)

export const bookingRoute=route