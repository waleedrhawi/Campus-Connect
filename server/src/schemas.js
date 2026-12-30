import { z } from "zod";

const text = (label, min, max) =>
  z
    .string(`${label} is required.`)
    .trim()
    .min(min, min > 1 ? `${label} is too short.` : `${label} is required.`)
    .max(max, `${label} is too long.`);

const email = z
  .string("Email is required.")
  .trim()
  .toLowerCase()
  .max(190, "Email is too long.")
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Enter a valid email address.");

const time = z
  .string("Time is required.")
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Time must look like 14:30.");

export const signupSchema = z.object({
  fullName: text("Full name", 3, 100),
  email,
  password: z
    .string("Password is required.")
    .min(8, "Password must be at least 8 characters.")
    .refine((p) => Buffer.byteLength(p) <= 72, "Password is too long."),
  studentId: z
    .string("Student ID is required.")
    .trim()
    .regex(/^\d{6,10}$/, "Student ID should be 6–10 digits."),
  department: text("Department", 1, 100),
});

export const loginSchema = z.object({
  email,
  password: z.string("Password is required.").min(1, "Password is required."),
});

export const profileSchema = z.object({
  fullName: text("Full name", 3, 100),
  department: text("Department", 1, 100),
});

export const eventSchema = z.object({
  title: text("Title", 3, 150),
  category: text("Category", 1, 50),
  date: z.iso.date("Please choose a valid date."),
  time,
  venue: text("Venue", 2, 150),
  description: text("Description", 10, 5000),
  capacity: z
    .int("Capacity must be a whole number.")
    .min(1, "Capacity must be at least 1.")
    .max(100000, "Capacity is too large."),
  schedule: z
    .array(z.object({ time, item: text("Schedule item", 1, 200) }))
    .max(30, "The schedule has too many items.")
    .default([]),
});

export const registrationSchema = z.object({
  eventId: z.coerce
    .number("Please choose an event.")
    .int("Please choose an event.")
    .positive("Please choose an event."),
});

export const checkInSchema = z.object({
  checkedIn: z.boolean("checkedIn must be true or false."),
});

export const contactSchema = z.object({
  name: text("Name", 1, 100),
  email,
  subject: z.string().trim().max(150, "Subject is too long.").default(""),
  message: z
    .string("Message is required.")
    .trim()
    .min(10, "Message should be at least 10 characters.")
    .max(5000, "Message is too long."),
});

export const readSchema = z.object({
  isRead: z.boolean("isRead must be true or false."),
});

export const roleSchema = z.object({
  role: z.enum(["student", "admin"], "Role must be student or admin."),
});
