import { type User, type InsertUser, type Message, type InsertMessage, type Conversation, type InsertConversation, type UserProfile, type InsertUserProfile, type UserPreferences, type InsertUserPreferences, type BlockedUser, type InsertBlockedUser, type FriendRequest, type InsertFriendRequest, type Friend, type Notification, type InsertNotification } from "@shared/schema";
import { randomUUID } from "crypto";
import * as bcrypt from "bcryptjs";

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUserStatus(id: string, is_online: boolean): Promise<void>;
  
  // Message methods
  createMessage(message: InsertMessage): Promise<Message>;
  getMessages(senderId: string, receiverId: string, limit?: number): Promise<Message[]>;
  markMessageAsRead(messageId: string): Promise<void>;
  
  // Conversation methods
  getConversations(userId: string): Promise<any[]>;
  createOrGetConversation(participant1Id: string, participant2Id: string): Promise<Conversation>;
  
  // Search
  searchUsers(query: string, currentUserId: string): Promise<User[]>;
  
  // Profile methods
  getUserProfile(userId: string): Promise<UserProfile | undefined>;
  updateUserProfile(userId: string, profile: Partial<InsertUserProfile>): Promise<UserProfile>;
  
  // Preferences methods  
  getUserPreferences(userId: string): Promise<UserPreferences | undefined>;
  updateUserPreferences(userId: string, preferences: Partial<InsertUserPreferences>): Promise<UserPreferences>;
  
  // Block methods
  blockUser(blockerId: string, blockedId: string): Promise<void>;
  unblockUser(blockerId: string, blockedId: string): Promise<void>;
  getBlockedUsers(userId: string): Promise<User[]>;
  isUserBlocked(blockerId: string, blockedId: string): Promise<boolean>;
  
  // Friend methods
  sendFriendRequest(senderId: string, receiverId: string, message?: string): Promise<FriendRequest>;
  getFriendRequests(userId: string): Promise<FriendRequest[]>;
  respondToFriendRequest(requestId: string, accept: boolean): Promise<void>;
  getFriends(userId: string): Promise<User[]>;
  areFriends(user1Id: string, user2Id: string): Promise<boolean>;
  
  // Notification methods
  getNotifications(userId: string): Promise<Notification[]>;
  markNotificationAsRead(notificationId: string): Promise<void>;
  markAllNotificationsAsRead(userId: string): Promise<void>;
  getUnreadNotificationCount(userId: string): Promise<number>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private messages: Map<string, Message>;
  private conversations: Map<string, Conversation>;

  constructor() {
    this.users = new Map();
    this.messages = new Map();
    this.conversations = new Map();
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const hashedPassword = await bcrypt.hash(insertUser.password_hash, 10);
    const user: User = { 
      ...insertUser, 
      id,
      password_hash: hashedPassword,
      created_at: new Date(),
      last_seen: new Date(),
      is_online: false
    };
    this.users.set(id, user);
    return user;
  }

  async updateUserStatus(id: string, is_online: boolean): Promise<void> {
    const user = this.users.get(id);
    if (user) {
      user.is_online = is_online;
      if (!is_online) {
        user.last_seen = new Date();
      }
    }
  }

  async createMessage(message: InsertMessage): Promise<Message> {
    const id = randomUUID();
    const newMessage: Message = {
      id,
      sender_id: message.sender_id || null,
      receiver_id: message.receiver_id || null,
      content: message.content,
      created_at: new Date(),
      is_read: false
    };
    this.messages.set(id, newMessage);
    
    // Update conversation
    if (message.sender_id && message.receiver_id) {
      await this.createOrGetConversation(message.sender_id, message.receiver_id);
    }
    
    return newMessage;
  }

  async getMessages(senderId: string, receiverId: string, limit = 50): Promise<Message[]> {
    const messages = Array.from(this.messages.values())
      .filter(msg => 
        (msg.sender_id === senderId && msg.receiver_id === receiverId) ||
        (msg.sender_id === receiverId && msg.receiver_id === senderId)
      )
      .sort((a, b) => new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime())
      .slice(-limit);
    
    return messages;
  }

  async markMessageAsRead(messageId: string): Promise<void> {
    const message = this.messages.get(messageId);
    if (message) {
      message.is_read = true;
    }
  }

  async getConversations(userId: string): Promise<any[]> {
    const conversations = Array.from(this.conversations.values())
      .filter(conv => conv.participant1_id === userId || conv.participant2_id === userId);

    const result = [];
    for (const conv of conversations) {
      const otherId = conv.participant1_id === userId ? conv.participant2_id : conv.participant1_id;
      const otherUser = this.users.get(otherId!);
      const lastMessage = conv.last_message_id ? this.messages.get(conv.last_message_id) : undefined;
      
      // Count unread messages
      const unreadCount = Array.from(this.messages.values())
        .filter(msg => 
          msg.sender_id === otherId && 
          msg.receiver_id === userId && 
          !msg.is_read
        ).length;

      if (otherUser) {
        result.push({
          id: conv.id,
          participant: otherUser,
          last_message: lastMessage,
          updated_at: conv.updated_at,
          unread_count: unreadCount
        });
      }
    }

    return result.sort((a, b) => new Date(b.updated_at || 0).getTime() - new Date(a.updated_at || 0).getTime());
  }

  async createOrGetConversation(participant1Id: string, participant2Id: string): Promise<Conversation> {
    // Check if conversation already exists
    const existing = Array.from(this.conversations.values()).find(conv =>
      (conv.participant1_id === participant1Id && conv.participant2_id === participant2Id) ||
      (conv.participant1_id === participant2Id && conv.participant2_id === participant1Id)
    );

    if (existing) {
      existing.updated_at = new Date();
      return existing;
    }

    // Create new conversation
    const id = randomUUID();
    const conversation: Conversation = {
      id,
      participant1_id: participant1Id,
      participant2_id: participant2Id,
      last_message_id: null,
      updated_at: new Date()
    };

    this.conversations.set(id, conversation);
    return conversation;
  }

  async searchUsers(query: string, currentUserId: string): Promise<User[]> {
    return Array.from(this.users.values())
      .filter(user => 
        user.id !== currentUserId &&
        user.username.toLowerCase().includes(query.toLowerCase())
      )
      .slice(0, 10);
  }
}

import { DatabaseStorage } from "./database";

export const storage = new DatabaseStorage();
