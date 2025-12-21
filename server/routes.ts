import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { insertUserSchema, insertScheduleSchema, insertWorkLogSchema, insertAlertSchema } from "@shared/schema";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // Users
  app.get(api.users.list.path, async (req, res) => {
    const users = await storage.getUsers();
    res.json(users);
  });

  app.get(api.users.get.path, async (req, res) => {
    const user = await storage.getUser(Number(req.params.id));
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  });

  app.post(api.users.create.path, async (req, res) => {
    try {
      const input = insertUserSchema.parse(req.body);
      const user = await storage.createUser(input);
      res.status(201).json(user);
    } catch (e) {
      res.status(400).json({ message: "Invalid user data" });
    }
  });

  app.post(api.users.login.path, async (req, res) => {
    const { username } = req.body;
    const user = await storage.getUserByUsername(username);
    if (!user) {
      // Auto-create for demo simplicity if not exists? No, keep it clean.
      return res.status(401).json({ message: "User not found" });
    }
    res.json(user);
  });

  // Schedules
  app.get(api.schedules.get.path, async (req, res) => {
    const schedule = await storage.getScheduleByDate(req.params.date);
    if (!schedule) return res.status(404).json({ message: "Schedule not found" });
    res.json(schedule);
  });

  app.post(api.schedules.upsert.path, async (req, res) => {
    try {
      const input = insertScheduleSchema.parse(req.body);
      const schedule = await storage.upsertSchedule(input);
      res.json(schedule);
    } catch (e) {
      res.status(400).json({ message: "Invalid schedule data" });
    }
  });

  // Work Logs
  app.get(api.workLogs.list.path, async (req, res) => {
    const logs = await storage.getWorkLogs();
    res.json(logs);
  });

  app.post(api.workLogs.checkInOut.path, async (req, res) => {
    const { dealerId, type } = req.body;
    const today = new Date().toISOString().split('T')[0];

    if (type === 'check_in') {
      // Create new log
      const log = await storage.createWorkLog({
        dealerId,
        date: today,
        checkIn: new Date(),
        totalHours: "0",
        dailyPay: "0"
      });
      return res.json(log);
    } else {
      // Check out: find last open log
      const lastLog = await storage.getLastWorkLog(dealerId);
      if (lastLog && !lastLog.checkOut) {
        const checkOut = new Date();
        const checkIn = lastLog.checkIn ? new Date(lastLog.checkIn) : new Date();
        const diffMs = checkOut.getTime() - checkIn.getTime();
        const hours = (diffMs / (1000 * 60 * 60)).toFixed(2);
        
        // Fetch user for hourly rate
        const user = await storage.getUser(dealerId);
        const rate = user?.hourlyRate || 0;
        const pay = (parseFloat(hours) * rate).toFixed(0);

        const updated = await storage.updateWorkLog(lastLog.id, {
          checkOut,
          totalHours: hours,
          dailyPay: pay
        });
        return res.json(updated);
      }
      return res.status(400).json({ message: "No active check-in found" });
    }
  });

  // Alerts
  app.get(api.alerts.list.path, async (req, res) => {
    const alerts = await storage.getAlerts();
    res.json(alerts);
  });

  app.post(api.alerts.create.path, async (req, res) => {
    const input = insertAlertSchema.parse(req.body);
    const alert = await storage.createAlert(input);
    res.status(201).json(alert);
  });

  app.patch(api.alerts.resolve.path, async (req, res) => {
    const alert = await storage.resolveAlert(Number(req.params.id));
    res.json(alert);
  });

  await seedDatabase();

  return httpServer;
}

async function seedDatabase() {
  const users = await storage.getUsers();
  if (users.length === 0) {
    await storage.createUser({ username: "admin", password: "123", role: "admin", hourlyRate: 0, fcmToken: null, nextCheckIn: null });
    await storage.createUser({ username: "dealer1", password: "123", role: "dealer", hourlyRate: 15000, fcmToken: null, nextCheckIn: null });
    await storage.createUser({ username: "dealer2", password: "123", role: "dealer", hourlyRate: 15000, fcmToken: null, nextCheckIn: null });
    await storage.createUser({ username: "dealer3", password: "123", role: "dealer", hourlyRate: 16000, fcmToken: null, nextCheckIn: null });
    console.log("Seeded database with admin and dealers");
  }
}
