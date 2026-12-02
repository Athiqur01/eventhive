import { Router } from "express";
import { eventController } from "./event.controller";
import { auth } from "../../middleware/auth.middleware";
import { USER_ROLE } from "../../types";



const route = Router()


route.post("/",auth(USER_ROLE.organizer), eventController.createEvent)
route.get("/", eventController.getAllEvent)
route.get("/:id", eventController.getEventById)
route.patch("/:id", auth(USER_ROLE.organizer),eventController.updateEvents)
route.delete("/:id",auth(USER_ROLE.organizer), eventController.deleteEvent)




export const eventRoute= route