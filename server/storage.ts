import { users, schedules, workLogs, alerts, type User, type InsertUser, type Schedule, type InsertSchedule, type WorkLog, type InsertWorkLog, type Alert, type InsertAlert } from "@shared/schema";
import { db } from "./db";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  // Users
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getUsers(): Promise<User[]>;

  // Schedules
  getScheduleByDate(date: string): Promise<Schedule | undefined>;
  upsertSchedule(schedule: InsertSchedule): Promise<Schedule>;

  // Work Logs
  getWorkLogs(): Promise<WorkLog[]>;
  createWorkLog(log: InsertWorkLog): Promise<WorkLog>;
  updateWorkLog(id: number, log: Partial<WorkLog>): Promise<WorkLog>;
  getLastWorkLog(dealerId: number): Promise<WorkLog | undefined>;

  // Alerts
  getAlerts(): Promise<Alert[]>;
  createAlert(alert: InsertAlert): Promise<Alert>;
  resolveAlert(id: number): Promise<Alert>;
}

export class DatabaseStorage implements IStorage {
  // Users
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async getUsers(): Promise<User[]> {
    return await db.select().from(users);
  }

  // Schedules
  async getScheduleByDate(date: string): Promise<Schedule | undefined> {
    const [schedule] = await db.select().from(schedules).where(eq(schedules.date, date));
    return schedule;
  }

  async upsertSchedule(insertSchedule: InsertSchedule): Promise<Schedule> {
    // Check if exists
    const existing = await this.getScheduleByDate(insertSchedule.date);
    if (existing) {
      const [updated] = await db.update(schedules)
        .set({ gridData: insertSchedule.gridData })
        .where(eq(schedules.id, existing.id))
        .returning();
      return updated;
    }
    const [created] = await db.insert(schedules).values(insertSchedule).returning();
    return created;
  }

  // Work Logs
  async getWorkLogs(): Promise<WorkLog[]> {
    return await db.select().from(workLogs).orderBy(desc(workLogs.date));
  }

  async createWorkLog(insertLog: InsertWorkLog): Promise<WorkLog> {
    const [log] = await db.insert(workLogs).values(insertLog).returning();
    return log;
  }

  async updateWorkLog(id: number, updates: Partial<WorkLog>): Promise<WorkLog> {
    const [log] = await db.update(workLogs).set(updates).where(eq(workLogs.id, id)).returning();
    return log;
  }

  async getLastWorkLog(dealerId: number): Promise<WorkLog | undefined> {
    const [log] = await db.select()
      .from(workLogs)
      .where(eq(workLogs.dealerId, dealerId))
      .orderBy(desc(workLogs.id))
      .limit(1);
    return log;
  }

  // Alerts
  async getAlerts(): Promise<Alert[]> {
    return await db.select().from(alerts).orderBy(desc(alerts.createdAt));
  }

  async createAlert(insertAlert: InsertAlert): Promise<Alert> {
    const [alert] = await db.insert(alerts).values(insertAlert).returning();
    return alert;
  }

  async resolveAlert(id: number): Promise<Alert> {
    const [alert] = await db.update(alerts)
      .set({ status: 'resolved' })
      .where(eq(alerts.id, id))
      .returning();
    return alert;
  }
}

export const storage = new DatabaseStorage();
