import { users, type User, type InsertUser, type UpdateProfile } from "@shared/schema";
import { db } from "./db";
import { eq, or } from "drizzle-orm";
import type { Message } from "@shared/schema";

export interface IStorage {
  // User operations
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByEmailOrUsername(emailOrUsername: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUserProfile(id: number, profile: UpdateProfile): Promise<User>;
  getAllUsers(): Promise<User[]>;
  
  // Message operations (in-memory)
  getMessages(): Message[];
  addMessage(message: Message): void;
  seedDefaultUsers(): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  private messages: Message[] = [];

  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async getUserByEmailOrUsername(emailOrUsername: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(
      or(eq(users.email, emailOrUsername), eq(users.username, emailOrUsername))
    );
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async updateUserProfile(id: number, profile: UpdateProfile): Promise<User> {
    const [updatedUser] = await db
      .update(users)
      .set(profile)
      .where(eq(users.id, id))
      .returning();
    return updatedUser;
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users);
  }

  // Message operations (in-memory for real-time feel)
  getMessages(): Message[] {
    return this.messages;
  }

  addMessage(message: Message): void {
    this.messages.push(message);
    // Keep only last 1000 messages to prevent memory issues
    if (this.messages.length > 1000) {
      this.messages = this.messages.slice(-1000);
    }
  }

  async seedDefaultUsers(): Promise<void> {
    try {
      // Check if admin user exists
      const adminUser = await this.getUserByUsername("IAdmin");
      if (!adminUser) {
        await this.createUser({
          username: "IAdmin",
          email: "admin@l8ly.com",
          password: "lx61yie6",
          role: "admin"
        });
      }

      // Check if IT user exists
      const itUser = await this.getUserByUsername("IT");
      if (!itUser) {
        await this.createUser({
          username: "IT",
          email: "120160@student.roncalli.org",
          password: "lx61yie6",
          role: "user"
        });
      }
    } catch (error) {
      console.log("Default users may already exist or there was an error:", error);
    }
  }
}

export const storage = new DatabaseStorage();
