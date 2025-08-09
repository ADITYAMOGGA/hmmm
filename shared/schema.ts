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

export const userProfiles = pgTable("user_profiles", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  user_id: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).unique(),
  display_name: varchar("display_name", { length: 100 }),
  bio: text("bio"),
  avatar_url: text("avatar_url"),
  phone: varchar("phone", { length: 20 }),
  email: varchar("email", { length: 255 }),
  location: varchar("location", { length: 100 }),
  birth_date: timestamp("birth_date"),
  created_at: timestamp("created_at", { withTimezone: true }).default(sql`NOW()`),
  updated_at: timestamp("updated_at", { withTimezone: true }).default(sql`NOW()`),
});

export const userPreferences = pgTable("user_preferences", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  user_id: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).unique(),
  theme: varchar("theme", { length: 20 }).default("light"),
  language: varchar("language", { length: 10 }).default("en"),
  notifications_enabled: boolean("notifications_enabled").default(true),
  message_notifications: boolean("message_notifications").default(true),
  sound_enabled: boolean("sound_enabled").default(true),
  read_receipts: boolean("read_receipts").default(true),
  last_seen_privacy: varchar("last_seen_privacy", { length: 20 }).default("everyone"),
  profile_photo_privacy: varchar("profile_photo_privacy", { length: 20 }).default("everyone"),
  auto_download_photos: boolean("auto_download_photos").default(true),
  auto_download_videos: boolean("auto_download_videos").default(false),
  font_size: varchar("font_size", { length: 10 }).default("medium"),
  created_at: timestamp("created_at", { withTimezone: true }).default(sql`NOW()`),
  updated_at: timestamp("updated_at", { withTimezone: true }).default(sql`NOW()`),
});

export const blockedUsers = pgTable("blocked_users", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  blocker_id: uuid("blocker_id").references(() => users.id, { onDelete: "cascade" }),
  blocked_id: uuid("blocked_id").references(() => users.id, { onDelete: "cascade" }),
  created_at: timestamp("created_at", { withTimezone: true }).default(sql`NOW()`),
});

export const friendRequests = pgTable("friend_requests", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  sender_id: uuid("sender_id").references(() => users.id, { onDelete: "cascade" }),
  receiver_id: uuid("receiver_id").references(() => users.id, { onDelete: "cascade" }),
  status: varchar("status", { length: 20 }).default("pending"),
  message: text("message"),
  created_at: timestamp("created_at", { withTimezone: true }).default(sql`NOW()`),
  updated_at: timestamp("updated_at", { withTimezone: true }).default(sql`NOW()`),
});

export const friends = pgTable("friends", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  user1_id: uuid("user1_id").references(() => users.id, { onDelete: "cascade" }),
  user2_id: uuid("user2_id").references(() => users.id, { onDelete: "cascade" }),
  created_at: timestamp("created_at", { withTimezone: true }).default(sql`NOW()`),
});

export const notifications = pgTable("notifications", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  user_id: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
  type: varchar("type", { length: 50 }),
  title: varchar("title", { length: 255 }),
  message: text("message"),
  data: text("data"), // JSON string
  is_read: boolean("is_read").default(false),
  created_at: timestamp("created_at", { withTimezone: true }).default(sql`NOW()`),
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

export const insertUserProfileSchema = createInsertSchema(userProfiles).omit({
  id: true,
  created_at: true,
  updated_at: true,
});

export const insertUserPreferencesSchema = createInsertSchema(userPreferences).omit({
  id: true,
  created_at: true,
  updated_at: true,
});

export const insertBlockedUserSchema = createInsertSchema(blockedUsers).pick({
  blocker_id: true,
  blocked_id: true,
});

export const insertFriendRequestSchema = createInsertSchema(friendRequests).pick({
  receiver_id: true,
  message: true,
});

export const insertNotificationSchema = createInsertSchema(notifications).omit({
  id: true,
  created_at: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type Message = typeof messages.$inferSelect;
export type InsertConversation = z.infer<typeof insertConversationSchema>;
export type Conversation = typeof conversations.$inferSelect;
export type UserProfile = typeof userProfiles.$inferSelect;
export type InsertUserProfile = z.infer<typeof insertUserProfileSchema>;
export type UserPreferences = typeof userPreferences.$inferSelect;
export type InsertUserPreferences = z.infer<typeof insertUserPreferencesSchema>;
export type BlockedUser = typeof blockedUsers.$inferSelect;
export type InsertBlockedUser = z.infer<typeof insertBlockedUserSchema>;
export type FriendRequest = typeof friendRequests.$inferSelect;
export type InsertFriendRequest = z.infer<typeof insertFriendRequestSchema>;
export type Friend = typeof friends.$inferSelect;
export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = z.infer<typeof insertNotificationSchema>;
