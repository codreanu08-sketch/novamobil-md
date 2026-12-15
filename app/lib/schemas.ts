import { z } from "zod";

const optionalEmail = z
  .string()
  .trim()
  .max(254)
  .refine((value) => !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value), "Email invalid");

export const checkoutRequestSchema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(5).max(40),
  email: optionalEmail.default(""),
  city: z.string().trim().min(2).max(100),
  address: z.string().trim().max(300).default(""),
  notes: z.string().trim().max(1000).default(""),
  delivery: z.object({floor:z.number().int().min(0).max(50),lift:z.boolean(),assembly:z.boolean(),expected:z.number().int().nonnegative().nullable()}).strict().optional(),
  privacyNoticeAck: z.literal(true),
  couponCode: z.string().trim().max(32).default(""),
  cartId: z.string().uuid().nullable().optional(),
  website: z.string().max(200).default(""),
  items: z.array(
    z.object({
      id: z.number().int().nonnegative(),
      size: z.string().min(1).max(80),
      color: z.string().min(1).max(80),
      quantity: z.number().int().min(1).max(10),
    }).strict(),
  ).min(1).max(30),
}).strict();

export const contactRequestSchema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().max(40).default(""),
  email: optionalEmail.default(""),
  message: z.string().trim().min(5).max(3000),
  consent: z.literal(true),
  website: z.string().max(200).default(""),
  productId: z.number().int().nonnegative().nullable().optional(),
}).refine((value) => Boolean(value.phone || value.email), {
  message: "Telefonul sau emailul este necesar.",
});
