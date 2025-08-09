export interface User {
  id: string;
  username: string;
  last_seen: string;
  is_online: boolean;
}

export interface Message {
  id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  created_at: string;
  is_read: boolean;
}

export interface ConversationWithParticipant {
  id: string;
  participant: User;
  last_message?: Message;
  updated_at: string;
  unread_count: number;
}

export interface AuthUser {
  id: string;
  username: string;
}
