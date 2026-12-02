import { pool } from "../../config/db";
import { AppError } from "../../middleware/error.middleware";
import type { IBooking, IEvent } from "../../types";
import { CreateEventSchema, EventIdParamSchema, UpdateEventSchema } from "./event.validation";

//! create event
const createEvent= async(payload: IEvent, organizer_id: number)=>{
    console.log("payload--:",payload)
    const parsed = CreateEventSchema.safeParse(payload);

    console.log("parsed:", parsed)
    
    if (!parsed.success ) {
       throw new AppError(
       'Validation failed',
       400,
       parsed.error.flatten().fieldErrors
      );
    }
   
    const {title, description, category, date, location, total_seats, price}=payload
    const result= await pool.query(`
        INSERT INTO events (title, description, category, date, location, total_seats,
        available_seats, price, organizer_id)
        VALUES($1,$2, $3, $4, $5, $6, $7, $8, $9) RETURNING *
    
        `,[title, description, category, date, location, total_seats, total_seats, price, organizer_id])
    
    console.log("result:",result)

    return result

}

//! get all event
const getAllEvent=async(payload: string|undefined)=>{
    console.log(typeof payload)
     const result= await pool.query(`
        SELECT * FROM events WHERE (title ILIKE $1 OR description ILIKE $1)  ORDER BY created_at DESC
        `, [`%${payload}%`])
     
            console.log("result",result)
            
     if(result.rowCount ===0){
       return await pool.query(`
           SELECT * FROM events  ORDER BY created_at DESC
        `)
             }
     
            return result
}

//! get event by id
const getEventById= async(id: string)=>{
    const idAsNumber= Number(id)
    console.log("iddd:", idAsNumber)
    const parsed = EventIdParamSchema.safeParse({id:idAsNumber});
    console.log("iddd:", parsed)
    if (!parsed.success ) {
       throw new AppError(
       'Validation failed',
       400,
       parsed.error.flatten().fieldErrors
      );
    }
    console.log("id:", typeof id, typeof idAsNumber)
    
    const result= await pool.query(`
        SELECT * FROM events WHERE id= $1
        `, [idAsNumber])
       // console.log("by id:", result.rows)
    if(result.rowCount===0){
        throw new AppError("Event not found",404)
    }
    const result2= await pool.query(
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
    [idAsNumber]
  )
        console.log("result2: ", result2)
    return result2

}

//! update events
const updateEvent= async(payload:IEvent, id: number, user_id:number)=>{

    const parsed = UpdateEventSchema.safeParse(payload);
    if (!parsed.success ) {
       throw new AppError(
       'Validation failed',
       400,
       parsed.error.flatten().fieldErrors
      );
    }
    const{title, description, category, date, location, total_seats, price}=payload
    const event= await pool.query(`
        SELECT * FROM events WHERE id=$1
        `,[id])
    if(event.rowCount===0){
        throw new AppError("Event not found", 404)
    }

    if(user_id!=event.rows[0].organizer_id){
        throw new AppError("Not the owoner: Access denied", 403)
    }

    const bookings= await pool.query<IBooking>(`
        SELECT * FROM bookings WHERE event_id=$1 AND status=$2
        `,[id, "confirmed"])
        console.log("bookings:::", bookings)

    const seatBooked= bookings.rows.reduce((sum, singleBook) => sum + singleBook.tickets_booked, 0)
    console.log(seatBooked)
    const availableSeat=total_seats? total_seats-seatBooked:event.rows[0].available_seats
    if(total_seats && availableSeat<0){
        throw new AppError("Available seat is below the tickets booked ", 401)
    }
    
    const result= await pool.query(`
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
      `, [title??null, description??null, category??null, date??null, location??null, total_seats??null,availableSeat??null, price??null, id])
  return result

}

//! Delete event
const deleteMyEvent=async(id: string, user_id: number)=>{
    //console.log(event_id)
    const event_id=Number(id)
    const parsed = EventIdParamSchema.safeParse(event_id);
    if (!parsed.success ) {
       throw new AppError(
       'Validation failed',
       400,
       parsed.error.flatten().fieldErrors
      );
    }
    const event= await pool.query(`
        SELECT * FROM events WHERE id=$1
        `,[event_id])
        console.log("event:", event)
    if(event.rowCount===0){
        throw new AppError("Event not found", 404)
    }
    if(user_id != event.rows[0].organizer_id){
        throw new AppError("Not the owoner: Access denied", 403)
    }

    const bookings= await pool.query(`
        SELECT * FROM bookings WHERE event_id=$1 AND status=$2
        `,[event_id, "confirmed"])
        console.log("length: ",bookings.rows.length)
     if(bookings.rows.length){
        throw new AppError("Event has Confirmed booking", 400)
     }

    console.log("confirmed", bookings.rows)
    await pool.query(`
        DELETE FROM bookings WHERE event_id=$1
        `,[id])
    const result = await pool.query(`DELETE FROM events WHERE id = $1`, [id]);
    

        return result;


}




export const eventService={
    createEvent,
    getAllEvent,
    getEventById,
    updateEvent,
    deleteMyEvent
}