import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, boolean, serial } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: varchar("username", { length: 50 }).notNull().unique(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  password: text("password").notNull(),
  role: varchar("role", { length: 20 }).notNull().default("user"),
  avatarUrl: varchar("avatar_url", { length: 500 }),
  accentColor: varchar("accent_color", { length: 7 }).default("#26bf40"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  email: true,
  password: true,
  role: true,
});

export const updateProfileSchema = z.object({
  avatarUrl: z.string().url().optional(),
  accentColor: z.string().regex(/^#[0-9A-F]{6}$/i, "Invalid hex color").optional(),
});

export const loginSchema = z.object({
  emailOrUsername: z.string().min(1, "Email or username is required"),
  password: z.string().min(1, "Password is required"),
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type UpdateProfile = z.infer<typeof updateProfileSchema>;
export type User = typeof users.$inferSelect;
export type LoginRequest = z.infer<typeof loginSchema>;

// Message type for in-memory storage
export type Message = {
  id: string;
  username: string;
  text: string;
  timestamp: string;
  isAdmin: boolean;
  avatarUrl?: string;
  accentColor: string;
};
