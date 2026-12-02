import type { Request, Response } from "express";
import { bookingService } from "./booking.service";

//! create booking
const createBooking=async(req:Request, res:Response)=>{
   // console.log(req.body, "body")
    const user_id=req.user?.id
    const result= await bookingService.createBooking(req.body, user_id)

    res.status(201).json({
        success: true,
        message: "Tickets booked successfully",
        data:result.rows[0]
    })

}

//! get my booking
const getMyBooking=async(req:Request, res:Response)=>{
    const user_id=req.user?.id
    console.log("user id: ", typeof user_id)
    const result= await bookingService.getMyBooking(user_id)

    res.status(200).json({
        success: true,
        message: "Bookings retrieved successfully",
        data:result.rows
    })   
}
//! Cancle my booking
const cancleMyBooking=async(req:Request, res:Response)=>{
    const booking_id=req.params.id
    const user_id= req.user?.id
    //console.log("booking id: ", typeof id)
    const result= await bookingService.cancleMyBooking(booking_id, user_id)

    res.status(200).json({
        success: true,
        message: "Booking cancelled successfully",
        data: result.rows[0]
    })   
}

export const boookingController={
    createBooking,
    getMyBooking,
    cancleMyBooking
}