// src/modules/event/event.validation.ts
import { z } from 'zod';



const PG_INT_MAX = 2147483647; 

const hasMax2Decimals = (n: number) =>
  Math.abs(n * 100 - Math.round(n * 100)) < 1e-9;



const eventFields = {
  title: z
    .string({ message: 'Title is required' })
    .trim()
    .min(1, 'Title cannot be empty')
    .max(255, 'Title must be at most 255 characters'),

  description: z
    .string({ message: 'Description is required' })
    .trim()
    .min(1, 'Description cannot be empty'),

  category: z
    .string({ message: 'Category is required' })
    .trim()
    .min(1, 'Category cannot be empty')
    .max(100, 'Category must be at most 100 characters'),

  date: z
    .string({ message: 'Date is required' })
    .datetime({ offset: true, message: 'Date must be a valid ' }),

  location: z
    .string({ message: 'Location is required' })
    .trim()
    .min(1, 'Location cannot be empty')
    .max(255, 'Location must be at most 255 characters'),

  total_seats: z
    .number({ message: 'Total seats is required' })
    .int('Total seats must be a whole number')
    .positive('Total seats must be greater than 0'),
    

  price: z
    .number({ message: 'Price is required' })
    .nonnegative('Price must be 0 or greater')
    .refine(hasMax2Decimals, 'Price can have at most 2 decimal places'),
};



export const CreateEventSchema = z.object(eventFields).strict();


export const EventIdParamSchema = z.object({
  id: z.coerce
    .number({ message: 'Invalid event id' })
    .int('Invalid event id')
    .positive('Invalid event id')
    .max(PG_INT_MAX, 'Invalid event id'),
});


export const UpdateEventSchema = z
  .object({
    ...eventFields,
    price: eventFields.price.optional(),
  })
  .partial()
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field is required',
  });


 //! Inferred types
 

export type CreateEventInput = z.infer<typeof CreateEventSchema>;
export type UpdateEventInput = z.infer<typeof UpdateEventSchema>;
export type EventIdParam = z.infer<typeof EventIdParamSchema>;