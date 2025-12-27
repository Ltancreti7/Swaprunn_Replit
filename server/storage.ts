import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import { eq, and, or, desc } from "drizzle-orm";
import * as schema from "@shared/schema";
import type {
  InsertDealership,
  Dealership,
  InsertUser,
  User,
  InsertDelivery,
  Delivery,
  InsertMessage,
  Message,
  InsertDeviceToken,
  DeviceToken,
} from "@shared/schema";

const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export const db = drizzle(pool, { schema });

export interface IStorage {
  // Dealerships
  getDealership(id: string): Promise<Dealership | undefined>;
  createDealership(dealership: InsertDealership): Promise<Dealership>;

  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Deliveries
  getDelivery(id: string): Promise<Delivery | undefined>;
  getDeliveriesByDealership(dealershipId: string): Promise<Delivery[]>;
  getOpenDeliveries(): Promise<Delivery[]>;
  getDeliveriesByDriver(driverId: string): Promise<Delivery[]>;
  createDelivery(delivery: InsertDelivery): Promise<Delivery>;
  claimDelivery(deliveryId: string, driverId: string): Promise<Delivery | null>;
  updateDeliveryStatus(deliveryId: string, status: string, completedAt?: Date): Promise<Delivery | undefined>;

  // Messages
  getMessagesByDelivery(deliveryId: string): Promise<Message[]>;
  createMessage(message: InsertMessage): Promise<Message>;

  // Device Tokens
  getDeviceTokensByUser(userId: string): Promise<DeviceToken[]>;
  upsertDeviceToken(token: InsertDeviceToken): Promise<DeviceToken>;
}

export class DatabaseStorage implements IStorage {
  // Dealerships
  async getDealership(id: string): Promise<Dealership | undefined> {
    const result = await db.select().from(schema.dealerships).where(eq(schema.dealerships.id, id));
    return result[0];
  }

  async createDealership(dealership: InsertDealership): Promise<Dealership> {
    const result = await db.insert(schema.dealerships).values(dealership).returning();
    return result[0];
  }

  // Users
  async getUser(id: string): Promise<User | undefined> {
    const result = await db.select().from(schema.users).where(eq(schema.users.id, id));
    return result[0];
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const result = await db.select().from(schema.users).where(eq(schema.users.email, email));
    return result[0];
  }

  async createUser(user: InsertUser): Promise<User> {
    const result = await db.insert(schema.users).values(user).returning();
    return result[0];
  }

  // Deliveries
  async getDelivery(id: string): Promise<Delivery | undefined> {
    const result = await db.select().from(schema.deliveries).where(eq(schema.deliveries.id, id));
    return result[0];
  }

  async getDeliveriesByDealership(dealershipId: string): Promise<Delivery[]> {
    return await db
      .select()
      .from(schema.deliveries)
      .where(eq(schema.deliveries.dealershipId, dealershipId))
      .orderBy(desc(schema.deliveries.createdAt));
  }

  async getOpenDeliveries(): Promise<Delivery[]> {
    return await db
      .select()
      .from(schema.deliveries)
      .where(eq(schema.deliveries.status, "open"))
      .orderBy(desc(schema.deliveries.createdAt));
  }

  async getDeliveriesByDriver(driverId: string): Promise<Delivery[]> {
    return await db
      .select()
      .from(schema.deliveries)
      .where(
        or(
          eq(schema.deliveries.claimedByDriverId, driverId),
          eq(schema.deliveries.status, "open")
        )
      )
      .orderBy(desc(schema.deliveries.createdAt));
  }

  async createDelivery(delivery: InsertDelivery): Promise<Delivery> {
    const result = await db.insert(schema.deliveries).values(delivery).returning();
    return result[0];
  }

  async claimDelivery(deliveryId: string, driverId: string): Promise<Delivery | null> {
    // ATOMIC: Only claim if status is 'open'
    const result = await db
      .update(schema.deliveries)
      .set({
        status: "claimed",
        claimedByDriverId: driverId,
        claimedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(and(eq(schema.deliveries.id, deliveryId), eq(schema.deliveries.status, "open")))
      .returning();

    return result[0] || null;
  }

  async updateDeliveryStatus(
    deliveryId: string,
    status: string,
    completedAt?: Date
  ): Promise<Delivery | undefined> {
    const updateData: any = {
      status,
      updatedAt: new Date(),
    };
    if (completedAt) {
      updateData.completedAt = completedAt;
    }

    const result = await db
      .update(schema.deliveries)
      .set(updateData)
      .where(eq(schema.deliveries.id, deliveryId))
      .returning();

    return result[0];
  }

  // Messages
  async getMessagesByDelivery(deliveryId: string): Promise<Message[]> {
    return await db
      .select()
      .from(schema.messages)
      .where(eq(schema.messages.deliveryId, deliveryId))
      .orderBy(schema.messages.createdAt);
  }

  async createMessage(message: InsertMessage): Promise<Message> {
    const result = await db.insert(schema.messages).values(message).returning();
    return result[0];
  }

  // Device Tokens
  async getDeviceTokensByUser(userId: string): Promise<DeviceToken[]> {
    return await db.select().from(schema.deviceTokens).where(eq(schema.deviceTokens.userId, userId));
  }

  async upsertDeviceToken(token: InsertDeviceToken): Promise<DeviceToken> {
    const result = await db
      .insert(schema.deviceTokens)
      .values({ ...token, lastUpdated: new Date() })
      .onConflictDoUpdate({
        target: [schema.deviceTokens.userId, schema.deviceTokens.token],
        set: { lastUpdated: new Date() },
      })
      .returning();

    return result[0];
  }
}

export const storage = new DatabaseStorage();
