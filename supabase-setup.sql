-- Users table
CREATE TABLE users (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_seen TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    is_online BOOLEAN DEFAULT FALSE
);

-- Messages table
CREATE TABLE messages (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    sender_id UUID REFERENCES users(id) ON DELETE CASCADE,
    receiver_id UUID REFERENCES users(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    is_read BOOLEAN DEFAULT FALSE
);

-- Conversations table
CREATE TABLE conversations (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    participant1_id UUID REFERENCES users(id) ON DELETE CASCADE,
    participant2_id UUID REFERENCES users(id) ON DELETE CASCADE,
    last_message_id UUID REFERENCES messages(id),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(participant1_id, participant2_id)
);

-- Indexes for performance
CREATE INDEX idx_messages_sender_id ON messages(sender_id);
CREATE INDEX idx_messages_receiver_id ON messages(receiver_id);
CREATE INDEX idx_messages_created_at ON messages(created_at);
CREATE INDEX idx_conversations_participants ON conversations(participant1_id, participant2_id);

-- Row Level Security (RLS) policies
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;

-- Users can see all users (for chat discovery)
CREATE POLICY "Users can view all users" ON users FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON users FOR UPDATE USING (auth.uid() = id);

-- Messages policies - users can see messages they sent or received
CREATE POLICY "Users can view messages they sent or received" ON messages 
    FOR SELECT USING (sender_id::text = current_setting('app.current_user_id') OR receiver_id::text = current_setting('app.current_user_id'));
CREATE POLICY "Users can insert messages they send" ON messages 
    FOR INSERT WITH CHECK (sender_id::text = current_setting('app.current_user_id'));
CREATE POLICY "Users can update messages they received (for read status)" ON messages 
    FOR UPDATE USING (receiver_id::text = current_setting('app.current_user_id'));

-- Conversations policies
CREATE POLICY "Users can view conversations they participate in" ON conversations 
    FOR SELECT USING (participant1_id::text = current_setting('app.current_user_id') OR participant2_id::text = current_setting('app.current_user_id'));
CREATE POLICY "Users can create conversations they participate in" ON conversations 
    FOR INSERT WITH CHECK (participant1_id::text = current_setting('app.current_user_id') OR participant2_id::text = current_setting('app.current_user_id'));
CREATE POLICY "Users can update conversations they participate in" ON conversations 
    FOR UPDATE USING (participant1_id::text = current_setting('app.current_user_id') OR participant2_id::text = current_setting('app.current_user_id'));
