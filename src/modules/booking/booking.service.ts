import { pool } from "../../config/db";
import { AppError } from "../../middleware/error.middleware";
import type { IBooking } from "../../types";

//! Create booking
const createBooking=async(payload: Pick<IBooking, "event_id" | "tickets_booked">,attendee_id: any)=>{

    console.log(payload)
    const {event_id, tickets_booked}=payload
    const event= await pool.query(`
        SELECT * FROM events WHERE id=$1
        `,[event_id])
        console.log("event:", event.rows[0])
    if(event.rowCount===0){
        throw new AppError("Event not found", 404)
    }
    if(attendee_id===event.rows[0].organizer_id){
        throw new AppError("Forbidden: Event owoner can not book event", 403)
    }
    if (event.rows[0].date < new Date()) {
        throw new AppError('Event has already started', 400);
    }
    if(tickets_booked>event.rows[0].available_seats){
        throw new AppError("Tickets sould out", 400)
    }
    const total_price= tickets_booked * event.rows[0].price
    const result= await pool.query(`
        INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price)
        VALUES($1,$2, $3, $4) RETURNING *
        `,[event_id, attendee_id, tickets_booked, total_price])

        if(result.rowCount===0){
            throw new AppError("Something went error. Try again.", 400)
        }
    
    const availableSeats= event.rows[0].available_seats-tickets_booked
    const updateAvailableSeat= await pool.query(`
      UPDATE events
      SET
      available_seats= COALESCE($1, available_seats),
      updated_At= NOW()
      WHERE id=$2 RETURNING *
      `, [availableSeats, event_id])
    
    console.log(updateAvailableSeat)
    return result
}

//! get my booking
const getMyBooking= async(user_id: number)=>{
    const result= await pool.query(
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
       // console.log(result)
        return result
}

//! cancle booking
const cancleMyBooking=async(booking_id: string, user_id: number)=>{
console.log(typeof booking_id, typeof user_id)
const bookingIdAsNumber= Number(booking_id)


const booking= await pool.query(`
    SELECT * FROM bookings WHERE id=$1
    `,[bookingIdAsNumber])

    console.log(booking)
    if(booking.rowCount===0){
        throw new AppError("Not found", 404)
    }
    if(user_id != booking.rows[0].attendee_id){
        throw new AppError("Forbidden", 403)
    }
    if(booking.rows[0].status==="cancelled"){
        throw new AppError("Conflict: Booking has already cancelled", 409)
    }
    const event= await pool.query(`
        SELECT * FROM events WHERE id=$1
        `,[booking.rows[0].event_id])
        console.log(event.rows[0].date)

    if(event.rows[0].date< new Date()){
        throw new AppError("Booking cannot be cancelled because the event has started)",400)
    }

    const result= await pool.query(`
        UPDATE bookings
        SET
        status= $1,
        updated_At= NOW()
        WHERE id=$2 RETURNING *
        `,["cancelled", bookingIdAsNumber])
    if(result.rowCount===0){
        throw new AppError("Something went error. Try again.", 400)
    }

    const availableSeat=event.rows[0].available_seats + booking.rows[0].tickets_booked
    await pool.query(`
        UPDATE events
        SET
        available_seats= $1,
        updated_At= NOW()
        WHERE id= $2
        `,[availableSeat, booking.rows[0].event_id])
    
    return result
}


export const bookingService={
    createBooking,
    getMyBooking,
    cancleMyBooking
}