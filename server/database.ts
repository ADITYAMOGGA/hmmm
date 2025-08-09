import { createClient } from '@supabase/supabase-js';
import type { User, InsertUser, Message, InsertMessage, Conversation, InsertConversation, UserProfile, InsertUserProfile, UserPreferences, InsertUserPreferences, BlockedUser, InsertBlockedUser } from "@shared/schema";
import { IStorage } from "./storage";
import * as bcrypt from "bcryptjs";

// Initialize Supabase client with URL and anon key
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error("SUPABASE_URL and SUPABASE_ANON_KEY must be set");
}

console.log('🚀 CONNECTING TO SUPABASE:', supabaseUrl);
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', id)
        .single();
      
      if (error) {
        console.log('User not found:', error.message);
        return undefined;
      }
      
      return data as User;
    } catch (error) {
      console.log('User not found:', error);
      return undefined;
    }
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('username', username)
        .single();
      
      if (error) {
        console.log('User not found:', error.message);
        return undefined;
      }
      
      return data as User;
    } catch (error) {
      console.log('User not found:', error);
      return undefined;
    }
  }

  async createUser(user: InsertUser): Promise<User> {
    const hashedPassword = await bcrypt.hash(user.password_hash, 10);
    
    console.log('🆕 CREATING USER:', user.username);
    
    try {
      const { data, error } = await supabase
        .from('users')
        .insert({
          username: user.username,
          password_hash: hashedPassword
        })
        .select()
        .single();
      
      if (error) {
        console.error('❌ USER CREATION FAILED:', error);
        throw error;
      }
      
      console.log('✅ USER CREATED:', data.username);
      return data as User;
    } catch (error) {
      console.error('❌ USER CREATION FAILED:', error);
      throw error;
    }
  }

  async updateUserStatus(id: string, is_online: boolean): Promise<void> {
    try {
      const { error } = await supabase
        .from('users')
        .update({ 
          is_online,
          last_seen: is_online ? undefined : new Date().toISOString()
        })
        .eq('id', id);
      
      if (error) {
        console.error('Failed to update user status:', error);
      }
    } catch (error) {
      console.error('Failed to update user status:', error);
    }
  }

  async createMessage(message: InsertMessage): Promise<Message> {
    try {
      const { data, error } = await supabase
        .from('messages')
        .insert({
          sender_id: message.sender_id || null,
          receiver_id: message.receiver_id || null,
          content: message.content
        })
        .select()
        .single();
      
      if (error) {
        console.error('Failed to create message:', error);
        throw error;
      }
      
      // Update or create conversation
      if (message.sender_id && message.receiver_id) {
        await this.createOrGetConversation(message.sender_id, message.receiver_id);
      }
      
      return data as Message;
    } catch (error) {
      console.error('Failed to create message:', error);
      throw error;
    }
  }

  async getMessages(senderId: string, receiverId: string, limit = 50): Promise<Message[]> {
    try {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .or(`and(sender_id.eq.${senderId},receiver_id.eq.${receiverId}),and(sender_id.eq.${receiverId},receiver_id.eq.${senderId})`)
        .order('created_at', { ascending: true })
        .limit(limit);
      
      if (error) {
        console.error('Failed to get messages:', error);
        return [];
      }
      
      return data as Message[];
    } catch (error) {
      console.error('Failed to get messages:', error);
      return [];
    }
  }

  async markMessageAsRead(messageId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('messages')
        .update({ is_read: true })
        .eq('id', messageId);
      
      if (error) {
        console.error('Failed to mark message as read:', error);
      }
    } catch (error) {
      console.error('Failed to mark message as read:', error);
    }
  }

  async getConversations(userId: string): Promise<any[]> {
    try {
      // Get conversations where user is participant
      const { data: convs, error } = await supabase
        .from('conversations')
        .select('*')
        .or(`participant1_id.eq.${userId},participant2_id.eq.${userId}`)
        .order('updated_at', { ascending: false });

      if (error) {
        console.error('Failed to get conversations:', error);
        return [];
      }

      const result = [];
      for (const conv of convs || []) {
        // Get the other participant
        const otherId = conv.participant1_id === userId ? conv.participant2_id : conv.participant1_id;
        if (!otherId) continue;
        
        const otherUser = await this.getUser(otherId);
        if (!otherUser) continue;

        // Get last message if exists
        let lastMessage = undefined;
        if (conv.last_message_id) {
          const { data: msgData } = await supabase
            .from('messages')
            .select('*')
            .eq('id', conv.last_message_id)
            .single();
          lastMessage = msgData;
        }

        // Count unread messages
        const { data: unreadData } = await supabase
          .from('messages')
          .select('id')
          .eq('sender_id', otherId)
          .eq('receiver_id', userId)
          .eq('is_read', false);
        
        const unreadCount = unreadData?.length || 0;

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
    } catch (error) {
      console.error('Failed to get conversations:', error);
      return [];
    }
  }

  async createOrGetConversation(participant1Id: string, participant2Id: string): Promise<Conversation> {
    try {
      // Check if conversation exists
      const { data: existing } = await supabase
        .from('conversations')
        .select('*')
        .or(`and(participant1_id.eq.${participant1Id},participant2_id.eq.${participant2Id}),and(participant1_id.eq.${participant2Id},participant2_id.eq.${participant1Id})`)
        .single();

      if (existing) {
        // Update timestamp
        const { data: updated } = await supabase
          .from('conversations')
          .update({ updated_at: new Date().toISOString() })
          .eq('id', existing.id)
          .select()
          .single();
        
        return updated as Conversation;
      }

      // Create new conversation
      const { data, error } = await supabase
        .from('conversations')
        .insert({
          participant1_id: participant1Id,
          participant2_id: participant2Id
        })
        .select()
        .single();

      if (error) {
        console.error('Failed to create conversation:', error);
        throw error;
      }

      return data as Conversation;
    } catch (error) {
      console.error('Failed to create conversation:', error);
      throw error;
    }
  }

  async searchUsers(query: string, currentUserId: string): Promise<User[]> {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .ilike('username', `%${query}%`)
        .neq('id', currentUserId)
        .limit(10);

      if (error) {
        console.error('Failed to search users:', error);
        return [];
      }

      return data as User[];
    } catch (error) {
      console.error('Failed to search users:', error);
      return [];
    }
  }

  async getUserProfile(userId: string): Promise<UserProfile | undefined> {
    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('user_id', userId)
        .single();
      
      if (error) {
        console.log('Profile not found:', error.message);
        return undefined;
      }
      
      return data as UserProfile;
    } catch (error) {
      console.log('Profile not found:', error);
      return undefined;
    }
  }

  async updateUserProfile(userId: string, profile: Partial<InsertUserProfile>): Promise<UserProfile> {
    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .upsert({
          user_id: userId,
          ...profile,
          updated_at: new Date().toISOString()
        })
        .select()
        .single();
      
      if (error) {
        console.error('Failed to update profile:', error);
        throw error;
      }
      
      return data as UserProfile;
    } catch (error) {
      console.error('Failed to update profile:', error);
      throw error;
    }
  }

  async getUserPreferences(userId: string): Promise<UserPreferences | undefined> {
    try {
      const { data, error } = await supabase
        .from('user_preferences')
        .select('*')
        .eq('user_id', userId)
        .single();
      
      if (error) {
        console.log('Preferences not found:', error.message);
        return undefined;
      }
      
      return data as UserPreferences;
    } catch (error) {
      console.log('Preferences not found:', error);
      return undefined;
    }
  }

  async updateUserPreferences(userId: string, preferences: Partial<InsertUserPreferences>): Promise<UserPreferences> {
    try {
      const { data, error } = await supabase
        .from('user_preferences')
        .upsert({
          user_id: userId,
          ...preferences,
          updated_at: new Date().toISOString()
        })
        .select()
        .single();
      
      if (error) {
        console.error('Failed to update preferences:', error);
        throw error;
      }
      
      return data as UserPreferences;
    } catch (error) {
      console.error('Failed to update preferences:', error);
      throw error;
    }
  }

  async blockUser(blockerId: string, blockedId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('blocked_users')
        .insert({
          blocker_id: blockerId,
          blocked_id: blockedId
        });
      
      if (error) {
        console.error('Failed to block user:', error);
        throw error;
      }
    } catch (error) {
      console.error('Failed to block user:', error);
      throw error;
    }
  }

  async unblockUser(blockerId: string, blockedId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('blocked_users')
        .delete()
        .eq('blocker_id', blockerId)
        .eq('blocked_id', blockedId);
      
      if (error) {
        console.error('Failed to unblock user:', error);
        throw error;
      }
    } catch (error) {
      console.error('Failed to unblock user:', error);
      throw error;
    }
  }

  async getBlockedUsers(userId: string): Promise<User[]> {
    try {
      const { data, error } = await supabase
        .from('blocked_users')
        .select(`
          blocked_id,
          users!blocked_users_blocked_id_fkey (
            id, username, created_at, last_seen, is_online
          )
        `)
        .eq('blocker_id', userId);
      
      if (error) {
        console.error('Failed to get blocked users:', error);
        return [];
      }
      
      return (data || []).map(item => item.users).filter(Boolean) as User[];
    } catch (error) {
      console.error('Failed to get blocked users:', error);
      return [];
    }
  }

  async isUserBlocked(blockerId: string, blockedId: string): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from('blocked_users')
        .select('id')
        .eq('blocker_id', blockerId)
        .eq('blocked_id', blockedId)
        .single();
      
      return !!data && !error;
    } catch (error) {
      return false;
    }
  }
}