import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertUserSchema, insertMessageSchema, insertUserProfileSchema, insertUserPreferencesSchema, insertFriendRequestSchema } from "@shared/schema";
import * as bcrypt from "bcryptjs";
import session from "express-session";
import MemoryStore from "memorystore";

const MemoryStoreSession = MemoryStore(session);

export async function registerRoutes(app: Express): Promise<Server> {
  // Session middleware
  app.use(session({
    store: new MemoryStoreSession({
      checkPeriod: 86400000, // prune expired entries every 24h
    }),
    secret: process.env.SESSION_SECRET || 'your-secret-key',
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: false,
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
    }
  }));

  // Auth endpoints
  app.post("/api/auth/register", async (req, res) => {
    try {
      const userData = insertUserSchema.parse(req.body);
      
      // Check if user already exists
      const existingUser = await storage.getUserByUsername(userData.username);
      if (existingUser) {
        return res.status(400).json({ message: "Username already exists" });
      }

      const user = await storage.createUser({
        username: userData.username,
        password_hash: userData.password_hash
      });

      // Don't send password hash back
      const { password_hash, ...userWithoutPassword } = user;
      (req.session as any).userId = user.id;
      
      res.status(201).json(userWithoutPassword);
    } catch (error) {
      res.status(400).json({ message: "Invalid user data" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      
      const user = await storage.getUserByUsername(username);
      if (!user) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      const isValidPassword = await bcrypt.compare(password, user.password_hash);
      if (!isValidPassword) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      // Update user status
      await storage.updateUserStatus(user.id, true);
      
      const { password_hash, ...userWithoutPassword } = user;
      (req.session as any).userId = user.id;
      
      res.json(userWithoutPassword);
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  app.post("/api/auth/logout", async (req, res) => {
    const userId = (req.session as any).userId;
    if (userId) {
      await storage.updateUserStatus(userId, false);
    }
    
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ message: "Could not log out" });
      }
      res.json({ message: "Logged out successfully" });
    });
  });

  // Auth middleware
  const requireAuth = (req: any, res: any, next: any) => {
    if (!(req.session as any).userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    next();
  };

  // User endpoints
  app.get("/api/me", requireAuth, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const { password_hash, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  app.get("/api/users/search", requireAuth, async (req, res) => {
    try {
      const query = req.query.q as string;
      const userId = (req.session as any).userId;
      
      if (!query) {
        return res.json([]);
      }

      const users = await storage.searchUsers(query, userId);
      const usersWithoutPasswords = users.map(({ password_hash, ...user }) => user);
      
      res.json(usersWithoutPasswords);
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  // Message endpoints
  app.get("/api/messages/:userId", requireAuth, async (req, res) => {
    try {
      const currentUserId = (req.session as any).userId;
      const otherUserId = req.params.userId;
      const limit = parseInt(req.query.limit as string) || 50;

      const messages = await storage.getMessages(currentUserId, otherUserId, limit);
      res.json(messages);
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  app.post("/api/messages", requireAuth, async (req, res) => {
    try {
      const senderId = (req.session as any).userId;
      const messageData = insertMessageSchema.parse({
        ...req.body,
        sender_id: senderId
      });

      const message = await storage.createMessage(messageData);
      res.status(201).json(message);
    } catch (error) {
      res.status(400).json({ message: "Invalid message data" });
    }
  });

  app.patch("/api/messages/:messageId/read", requireAuth, async (req, res) => {
    try {
      const messageId = req.params.messageId;
      await storage.markMessageAsRead(messageId);
      res.json({ message: "Message marked as read" });
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  // Conversation endpoints
  app.get("/api/conversations", requireAuth, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const conversations = await storage.getConversations(userId);
      res.json(conversations);
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  // Profile endpoints
  app.get("/api/profile", requireAuth, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const profile = await storage.getUserProfile(userId);
      res.json(profile || {});
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  app.put("/api/profile", requireAuth, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const profileData = insertUserProfileSchema.partial().parse(req.body);
      const profile = await storage.updateUserProfile(userId, profileData);
      res.json(profile);
    } catch (error) {
      res.status(400).json({ message: "Invalid profile data" });
    }
  });

  // Preferences endpoints
  app.get("/api/preferences", requireAuth, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const preferences = await storage.getUserPreferences(userId);
      res.json(preferences || {});
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  app.put("/api/preferences", requireAuth, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const preferencesData = insertUserPreferencesSchema.partial().parse(req.body);
      const preferences = await storage.updateUserPreferences(userId, preferencesData);
      res.json(preferences);
    } catch (error) {
      res.status(400).json({ message: "Invalid preferences data" });
    }
  });

  // Block endpoints
  app.post("/api/block/:userId", requireAuth, async (req, res) => {
    try {
      const blockerId = (req.session as any).userId;
      const blockedId = req.params.userId;
      await storage.blockUser(blockerId, blockedId);
      res.json({ message: "User blocked successfully" });
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  app.delete("/api/block/:userId", requireAuth, async (req, res) => {
    try {
      const blockerId = (req.session as any).userId;
      const blockedId = req.params.userId;
      await storage.unblockUser(blockerId, blockedId);
      res.json({ message: "User unblocked successfully" });
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  app.get("/api/blocked", requireAuth, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const blockedUsers = await storage.getBlockedUsers(userId);
      res.json(blockedUsers);
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  // Friend request endpoints
  app.post("/api/friends/request", requireAuth, async (req, res) => {
    try {
      const senderId = (req.session as any).userId;
      const requestData = insertFriendRequestSchema.parse(req.body);
      
      // Check if users are already friends
      const areFriends = await storage.areFriends(senderId, requestData.receiver_id);
      if (areFriends) {
        return res.status(400).json({ message: "You are already friends with this user" });
      }
      
      const friendRequest = await storage.sendFriendRequest(senderId, requestData.receiver_id, requestData.message);
      res.status(201).json(friendRequest);
    } catch (error) {
      res.status(400).json({ message: "Invalid request data" });
    }
  });

  app.get("/api/friends/requests", requireAuth, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const requests = await storage.getFriendRequests(userId);
      res.json(requests);
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  app.get("/api/friends/requests/count", requireAuth, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const requests = await storage.getFriendRequests(userId);
      res.json(requests.length);
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  app.put("/api/friends/request/:requestId", requireAuth, async (req, res) => {
    try {
      const { requestId } = req.params;
      const { accept } = req.body;
      
      console.log(`🔄 Processing friend request ${requestId}, accept: ${accept}`);
      
      await storage.respondToFriendRequest(requestId, accept);
      
      console.log(`✅ Friend request ${accept ? 'accepted' : 'rejected'} successfully`);
      res.json({ message: accept ? "Friend request accepted" : "Friend request rejected" });
    } catch (error) {
      console.error('❌ Error responding to friend request:', error);
      res.status(500).json({ message: "Server error", error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  app.get("/api/friends", requireAuth, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const friends = await storage.getFriends(userId);
      res.json(friends);
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  // Notification endpoints
  app.get("/api/notifications", requireAuth, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const notifications = await storage.getNotifications(userId);
      res.json(notifications);
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  app.put("/api/notifications/:notificationId/read", requireAuth, async (req, res) => {
    try {
      const { notificationId } = req.params;
      await storage.markNotificationAsRead(notificationId);
      res.json({ message: "Notification marked as read" });
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  app.put("/api/notifications/read-all", requireAuth, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      await storage.markAllNotificationsAsRead(userId);
      res.json({ message: "All notifications marked as read" });
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  app.get("/api/notifications/unread-count", requireAuth, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const count = await storage.getUnreadNotificationCount(userId);
      res.json({ count });
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
