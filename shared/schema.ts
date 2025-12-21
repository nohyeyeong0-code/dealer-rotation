import { pgTable, text, serial, integer, boolean, timestamp, jsonb, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// === TABLE DEFINITIONS ===

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  role: text("role").notNull().default("dealer"), // 'admin' or 'dealer'
  hourlyRate: integer("hourly_rate").default(0),
  fcmToken: text("fcm_token"),
  nextCheckIn: timestamp("next_check_in"),
});

export const schedules = pgTable("schedules", {
  id: serial("id").primaryKey(),
  date: text("date").notNull().unique(), // YYYY-MM-DD
  // Structure: { [timeSlot: string]: { [dealerId: string]: string (tableName) } }
  // or Array of { time: string, assignments: { dealerId: tableName } }
  gridData: jsonb("grid_data").notNull().default({}), 
});

export const workLogs = pgTable("work_logs", {
  id: serial("id").primaryKey(),
  dealerId: integer("dealer_id").notNull(),
  date: text("date").notNull(), // YYYY-MM-DD
  checkIn: timestamp("check_in"),
  checkOut: timestamp("check_out"),
  totalHours: numeric("total_hours"),
  dailyPay: numeric("daily_pay"),
});

export const alerts = pgTable("alerts", {
  id: serial("id").primaryKey(),
  type: text("type").notNull().default("SOS"),
  senderId: integer("sender_id").notNull(),
  tableId: text("table_id"),
  status: text("status").notNull().default("pending"), // 'pending', 'resolved'
  createdAt: timestamp("created_at").defaultNow(),
});

// === SCHEMAS ===

export const insertUserSchema = createInsertSchema(users).omit({ id: true });
export const insertScheduleSchema = createInsertSchema(schedules).omit({ id: true });
export const insertWorkLogSchema = createInsertSchema(workLogs).omit({ id: true });
export const insertAlertSchema = createInsertSchema(alerts).omit({ id: true, createdAt: true });

// === EXPLICIT TYPES ===

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type Schedule = typeof schedules.$inferSelect;
export type InsertSchedule = z.infer<typeof insertScheduleSchema>;

export type WorkLog = typeof workLogs.$inferSelect;
export type InsertWorkLog = z.infer<typeof insertWorkLogSchema>;

export type Alert = typeof alerts.$inferSelect;
export type InsertAlert = z.infer<typeof insertAlertSchema>;

// === API REQUEST TYPES ===

export type LoginRequest = { username: string }; // Simplified for MVP

export type CreateWorkLogRequest = {
  dealerId: number;
  type: "check_in" | "check_out";
};
