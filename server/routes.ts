import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertUserSchema, insertDeliverySchema, insertMessageSchema } from "@shared/schema";
import { z } from "zod";
import bcrypt from "bcryptjs";

// Simple session-based auth user
declare global {
  namespace Express {
    interface Request {
      userId?: string;
    }
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // Auth Middleware
  const requireAuth = async (req: any, res: any, next: any) => {
    const userId = (req.session as any)?.userId;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    req.userId = userId;
    next();
  };

  // ===== AUTH ROUTES =====
  
  // Register
  app.post("/api/auth/register", async (req, res) => {
    try {
      const data = insertUserSchema.parse(req.body);
      
      // Check if user exists
      const existing = await storage.getUserByEmail(data.email);
      if (existing) {
        return res.status(400).json({ error: "Email already registered" });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(data.password, 10);
      
      const user = await storage.createUser({
        ...data,
        password: hashedPassword,
      });

      // Set session
      (req.session as any).userId = user.id;

      res.json({
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        dealershipId: user.dealershipId,
      });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Login
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = req.body;

      const user = await storage.getUserByEmail(email);
      if (!user) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      const valid = await bcrypt.compare(password, user.password);
      if (!valid) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      // Set session
      (req.session as any).userId = user.id;

      res.json({
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        dealershipId: user.dealershipId,
      });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Get current user
  app.get("/api/auth/me", requireAuth, async (req, res) => {
    const user = await storage.getUser(req.userId!);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json({
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      dealershipId: user.dealershipId,
    });
  });

  // Logout
  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy(() => {
      res.json({ success: true });
    });
  });

  // ===== DELIVERY ROUTES =====

  // Get deliveries (filtered by role)
  app.get("/api/deliveries", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUser(req.userId!);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      let deliveries;
      if (user.role === "driver") {
        // Drivers see open deliveries + their claimed ones
        deliveries = await storage.getDeliveriesByDriver(user.id);
      } else {
        // Dealers see their dealership's deliveries
        if (!user.dealershipId) {
          return res.status(400).json({ error: "User not associated with dealership" });
        }
        deliveries = await storage.getDeliveriesByDealership(user.dealershipId);
      }

      res.json(deliveries);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get single delivery
  app.get("/api/deliveries/:id", requireAuth, async (req, res) => {
    try {
      const delivery = await storage.getDelivery(req.params.id);
      if (!delivery) {
        return res.status(404).json({ error: "Delivery not found" });
      }

      const user = await storage.getUser(req.userId!);
      
      // Authorization check
      const canAccess = 
        delivery.dealershipId === user?.dealershipId ||
        delivery.claimedByDriverId === user?.id;

      if (!canAccess) {
        return res.status(403).json({ error: "Access denied" });
      }

      res.json(delivery);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Create delivery
  app.post("/api/deliveries", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUser(req.userId!);
      if (!user || user.role === "driver") {
        return res.status(403).json({ error: "Only dealers can create deliveries" });
      }

      if (!user.dealershipId) {
        return res.status(400).json({ error: "User not associated with dealership" });
      }

      const data = insertDeliverySchema.parse(req.body);

      const delivery = await storage.createDelivery({
        ...data,
        dealershipId: user.dealershipId,
        createdByUserId: user.id,
      });

      res.status(201).json(delivery);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Claim delivery (ATOMIC)
  app.post("/api/deliveries/:id/claim", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUser(req.userId!);
      if (!user || user.role !== "driver") {
        return res.status(403).json({ error: "Only drivers can claim deliveries" });
      }

      const delivery = await storage.claimDelivery(req.params.id, user.id);
      
      if (!delivery) {
        return res.status(409).json({ error: "Delivery already claimed or unavailable" });
      }

      res.json(delivery);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Update delivery status
  app.patch("/api/deliveries/:id/status", requireAuth, async (req, res) => {
    try {
      const { status } = req.body;
      
      const delivery = await storage.getDelivery(req.params.id);
      if (!delivery) {
        return res.status(404).json({ error: "Delivery not found" });
      }

      const user = await storage.getUser(req.userId!);
      
      // Only the claimed driver or dealer can update status
      const canUpdate = 
        delivery.claimedByDriverId === user?.id ||
        delivery.dealershipId === user?.dealershipId;

      if (!canUpdate) {
        return res.status(403).json({ error: "Access denied" });
      }

      const completedAt = status === "completed" ? new Date() : undefined;
      const updated = await storage.updateDeliveryStatus(req.params.id, status, completedAt);

      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // ===== MESSAGE ROUTES =====

  // Get messages for a delivery
  app.get("/api/deliveries/:deliveryId/messages", requireAuth, async (req, res) => {
    try {
      const delivery = await storage.getDelivery(req.params.deliveryId);
      if (!delivery) {
        return res.status(404).json({ error: "Delivery not found" });
      }

      const user = await storage.getUser(req.userId!);
      
      // Only participants can see messages
      const canAccess = 
        delivery.dealershipId === user?.dealershipId ||
        delivery.claimedByDriverId === user?.id;

      if (!canAccess) {
        return res.status(403).json({ error: "Access denied" });
      }

      const messages = await storage.getMessagesByDelivery(req.params.deliveryId);
      res.json(messages);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Send message
  app.post("/api/deliveries/:deliveryId/messages", requireAuth, async (req, res) => {
    try {
      const delivery = await storage.getDelivery(req.params.deliveryId);
      if (!delivery) {
        return res.status(404).json({ error: "Delivery not found" });
      }

      const user = await storage.getUser(req.userId!);
      
      // Only participants can send messages
      const canSend = 
        delivery.dealershipId === user?.dealershipId ||
        delivery.claimedByDriverId === user?.id;

      if (!canSend) {
        return res.status(403).json({ error: "Access denied - delivery not claimed by you" });
      }

      const data = insertMessageSchema.parse({
        deliveryId: req.params.deliveryId,
        senderId: req.userId,
        content: req.body.content,
      });

      const message = await storage.createMessage(data);
      res.status(201).json(message);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  return httpServer;
}
