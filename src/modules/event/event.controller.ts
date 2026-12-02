import type { Request, Response } from "express";
import { eventService } from "./event.service";
import type { IEvent } from "../../types";


//! create event
const createEvent = async (req: Request, res: Response) => {
  const result = await eventService.createEvent(req.body as unknown as IEvent, req.user?.id )
  return res.status(201).json({ 
        success: true, 
        message: "Event created successfully",
        data: result.rows[0] })
  
}

//! get all event
const getAllEvent=async(req: Request, res: Response)=>{
  
const search =typeof req.query.search === 'string' ? req.query.search.trim() : undefined
const result= await eventService.getAllEvent(search)
res.status(200).json({
  success: true,
  message: "Events retrieved successfully",
  data: result.rows
})

}

//! get single event by id
const getEventById=async(req: Request, res: Response)=>{
  const {id}=req.params
  //console.log("check",Number.isInteger(id))
const result= await eventService.getEventById(id as string)
res.status(200).json({
  success: true,
  message: "Events retrieved successfully",
  data: result.rows[0]
})
}

//! update events
const updateEvents= async(req: Request, res: Response)=>{
  const result= await eventService.updateEvent(req.body, req.params.id, req.user.id)
  res.status(200).json({
  success: true,
  message: "Event updated successfully",
  data: result.rows[0]
})
}
//! delete event
const deleteEvent= async(req: Request, res: Response)=>{
  const user_id= req.user?.id 
  const event_id=req.params.id as string
  const result= await eventService.deleteMyEvent(event_id, user_id)
  res.status(200).json({
  success: true,
  message: "Event updated successfully",
  data: result.rows[0]})
}


export const eventController={
    createEvent,
    getAllEvent,
    getEventById,
    updateEvents,
    deleteEvent
}