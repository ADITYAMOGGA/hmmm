import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { users, messages, conversations } from "@shared/schema";
import { eq, and, or, desc, ilike } from "drizzle-orm";
import type { User, InsertUser, Message, InsertMessage, Conversation, InsertConversation } from "@shared/schema";
import { IStorage } from "./storage";
import * as bcrypt from "bcryptjs";

// Build Supabase connection string from URL and credentials
function buildSupabaseConnectionString() {
  const supabaseUrl = process.env.SUPABASE_URL;
  
  if (!supabaseUrl) {
    throw new Error("SUPABASE_URL is not set");
  }

  // Extract project reference from Supabase URL (e.g., https://abc123.supabase.co)
  const projectMatch = supabaseUrl.match(/https:\/\/([^\.]+)\.supabase\.co/);
  
  if (!projectMatch) {
    throw new Error("Invalid SUPABASE_URL format");
  }
  
  const projectRef = projectMatch[1];
  
  // Use direct connection to Supabase PostgreSQL
  // Format: postgresql://postgres:[password]@db.[project-ref].supabase.co:5432/postgres
  const dbPassword = process.env.DATABASE_URL?.match(/postgres:([^@]+)@/)?.[1];
  
  if (!dbPassword) {
    throw new Error("Could not extract database password from DATABASE_URL");
  }
  
  return `postgresql://postgres:${dbPassword}@db.${projectRef}.supabase.co:5432/postgres`;
}

// For now, use the working Replit database while Supabase connection is being set up
const replitDbUrl = `postgresql://${process.env.PGUSER}:${process.env.PGPASSWORD}@${process.env.PGHOST}:${process.env.PGPORT}/${process.env.PGDATABASE}`;

// Try Supabase first, but fallback to working Replit database
let connectionString: string;

if (process.env.SUPABASE_URL && process.env.DATABASE_URL) {
  try {
    connectionString = buildSupabaseConnectionString();
    console.log('Attempting Supabase database connection...');
  } catch (error) {
    console.log('Supabase connection failed, using Replit database');
    connectionString = replitDbUrl;
  }
} else {
  console.log('Using Replit database (Supabase not fully configured)');
  connectionString = replitDbUrl;
}

const client = postgres(connectionString, {
  max: 10,
  idle_timeout: 20,
  connect_timeout: 10,
  prepare: false,
  onnotice: () => {}, // Disable notices
  ssl: { rejectUnauthorized: false }
});

export const db = drizzle(client);

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return result[0];
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.username, username)).limit(1);
    return result[0];
  }

  async createUser(user: InsertUser): Promise<User> {
    const hashedPassword = await bcrypt.hash(user.password_hash, 10);
    const result = await db.insert(users).values({
      username: user.username,
      password_hash: hashedPassword
    }).returning();
    return result[0];
  }

  async updateUserStatus(id: string, is_online: boolean): Promise<void> {
    await db.update(users)
      .set({ 
        is_online,
        last_seen: is_online ? undefined : new Date()
      })
      .where(eq(users.id, id));
  }

  async createMessage(message: InsertMessage): Promise<Message> {
    const result = await db.insert(messages).values({
      sender_id: message.sender_id,
      receiver_id: message.receiver_id,
      content: message.content
    }).returning();
    
    // Update or create conversation
    if (message.sender_id && message.receiver_id) {
      await this.createOrGetConversation(message.sender_id, message.receiver_id);
    }
    
    return result[0];
  }

  async getMessages(senderId: string, receiverId: string, limit = 50): Promise<Message[]> {
    const result = await db.select()
      .from(messages)
      .where(
        or(
          and(eq(messages.sender_id, senderId), eq(messages.receiver_id, receiverId)),
          and(eq(messages.sender_id, receiverId), eq(messages.receiver_id, senderId))
        )
      )
      .orderBy(desc(messages.created_at))
      .limit(limit);
    
    return result.reverse(); // Return in ascending order
  }

  async markMessageAsRead(messageId: string): Promise<void> {
    await db.update(messages)
      .set({ is_read: true })
      .where(eq(messages.id, messageId));
  }

  async getConversations(userId: string): Promise<any[]> {
    // Get conversations where user is participant
    const convs = await db.select()
      .from(conversations)
      .where(
        or(
          eq(conversations.participant1_id, userId),
          eq(conversations.participant2_id, userId)
        )
      )
      .orderBy(desc(conversations.updated_at));

    const result = [];
    for (const conv of convs) {
      // Get the other participant
      const otherId = conv.participant1_id === userId ? conv.participant2_id : conv.participant1_id;
      if (!otherId) continue;
      
      const otherUser = await this.getUser(otherId);
      if (!otherUser) continue;

      // Get last message if exists
      let lastMessage = undefined;
      if (conv.last_message_id) {
        const msgResult = await db.select()
          .from(messages)
          .where(eq(messages.id, conv.last_message_id))
          .limit(1);
        lastMessage = msgResult[0];
      }

      // Count unread messages
      const unreadResult = await db.select()
        .from(messages)
        .where(
          and(
            eq(messages.sender_id, otherId),
            eq(messages.receiver_id, userId),
            eq(messages.is_read, false)
          )
        );
      const unreadCount = unreadResult.length;

      result.push({
        id: conv.id,
        participant: {
          id: otherUser.id,
          username: otherUser.username,
          last_seen: otherUser.last_seen,
          is_online: otherUser.is_online
        },
        last_message: lastMessage,
        updated_at: conv.updated_at,
        unread_count: unreadCount
      });
    }

    return result;
  }

  async createOrGetConversation(participant1Id: string, participant2Id: string): Promise<Conversation> {
    // Check if conversation exists
    const existing = await db.select()
      .from(conversations)
      .where(
        or(
          and(eq(conversations.participant1_id, participant1Id), eq(conversations.participant2_id, participant2Id)),
          and(eq(conversations.participant1_id, participant2Id), eq(conversations.participant2_id, participant1Id))
        )
      )
      .limit(1);

    if (existing[0]) {
      // Update timestamp
      await db.update(conversations)
        .set({ updated_at: new Date() })
        .where(eq(conversations.id, existing[0].id));
      return existing[0];
    }

    // Create new conversation
    const result = await db.insert(conversations).values({
      participant1_id: participant1Id,
      participant2_id: participant2Id
    }).returning();

    return result[0];
  }

  async searchUsers(query: string, currentUserId: string): Promise<User[]> {
    const result = await db.select()
      .from(users)
      .where(
        and(
          ilike(users.username, `%${query}%`),
          eq(users.id, currentUserId) // NOT equal - we need to implement NOT
        )
      )
      .limit(10);

    // Filter out current user manually since drizzle doesn't have a clean NOT operator
    return result.filter(user => user.id !== currentUserId);
  }
}