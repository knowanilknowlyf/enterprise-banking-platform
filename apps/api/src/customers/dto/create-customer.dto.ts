import { z } from 'zod';

const addressSchema = z.object({
  line1: z.string().trim().min(1).max(150),
  line2: z.string().trim().max(150).optional(),
  city: z.string().trim().min(1).max(100),
  state: z.string().trim().min(1).max(100),
  postalCode: z.string().trim().min(1).max(20),
  country: z.string().trim().length(2),
});

export const createCustomerSchema = z
  .object({
    firstName: z.string().trim().min(1).max(100),
    middleName: z.string().trim().max(100).optional(),
    lastName: z.string().trim().min(1).max(100),
    dateOfBirth: z.iso.date(),
    email: z.email().optional(),
    phone: z.string().trim().min(7).max(20),
    address: addressSchema,
  })
  .strict();

export type CreateCustomerDto = z.infer<typeof createCustomerSchema>;
