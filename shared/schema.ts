import { sql } from "drizzle-orm";
import { pgTable, text, varchar, uuid, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  username: varchar("username", { length: 50 }).notNull().unique(),
  password_hash: text("password_hash").notNull(),
  created_at: timestamp("created_at", { withTimezone: true }).default(sql`NOW()`),
  last_seen: timestamp("last_seen", { withTimezone: true }).default(sql`NOW()`),
  is_online: boolean("is_online").default(false),
});

export const messages = pgTable("messages", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  sender_id: uuid("sender_id").references(() => users.id, { onDelete: "cascade" }),
  receiver_id: uuid("receiver_id").references(() => users.id, { onDelete: "cascade" }),
  content: text("content").notNull(),
  created_at: timestamp("created_at", { withTimezone: true }).default(sql`NOW()`),
  is_read: boolean("is_read").default(false),
});

export const conversations = pgTable("conversations", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  participant1_id: uuid("participant1_id").references(() => users.id, { onDelete: "cascade" }),
  participant2_id: uuid("participant2_id").references(() => users.id, { onDelete: "cascade" }),
  last_message_id: uuid("last_message_id").references(() => messages.id),
  updated_at: timestamp("updated_at", { withTimezone: true }).default(sql`NOW()`),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password_hash: true,
});

export const insertMessageSchema = createInsertSchema(messages).pick({
  sender_id: true,
  receiver_id: true,
  content: true,
});

export const insertConversationSchema = createInsertSchema(conversations).pick({
  participant1_id: true,
  participant2_id: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type Message = typeof messages.$inferSelect;
export type InsertConversation = z.infer<typeof insertConversationSchema>;
export type Conversation = typeof conversations.$inferSelect;
