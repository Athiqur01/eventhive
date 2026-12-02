
export interface IUser{
id: number;
name: string;
email: string;
password: string;	
role?: string;
created_at: string;	
updated_at: string;	
}

export interface IEvent {
  title: string;
  description: string;
  category: string;
  date: string;
  location: string;
  total_seats: number;
  price: number;
}

export type Role= "attendee" | "organizer"

export const USER_ROLE= {
  attendee: "attendee",
  organizer: "organizer"
} as const

export interface IBooking{
id: number,
event_id: number ,
attendee_id	:number,
tickets_booked: number,	
total_price	: number,
status: string,
created_at: string,
updated_at: string

}