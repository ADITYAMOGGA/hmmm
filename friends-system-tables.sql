-- Friends System Tables for ChatFlow
-- Run this in your Supabase SQL Editor

-- Friend requests table
CREATE TABLE IF NOT EXISTS friend_requests (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    sender_id UUID REFERENCES users(id) ON DELETE CASCADE,
    receiver_id UUID REFERENCES users(id) ON DELETE CASCADE,
    status VARCHAR(20) DEFAULT 'pending', -- 'pending', 'accepted', 'rejected'
    message TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(sender_id, receiver_id)
);

-- Friends table (for accepted friend relationships)
CREATE TABLE IF NOT EXISTS friends (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user1_id UUID REFERENCES users(id) ON DELETE CASCADE,
    user2_id UUID REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user1_id, user2_id),
    CHECK (user1_id < user2_id) -- Ensure consistent ordering to prevent duplicates
);

-- Notifications table
CREATE TABLE IF NOT EXISTS notifications (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    type VARCHAR(50) NOT NULL, -- 'friend_request', 'friend_accepted', 'message', etc.
    title VARCHAR(255) NOT NULL,
    message TEXT,
    data JSONB, -- Store additional data like sender_id, request_id, etc.
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Disable RLS on all new tables
ALTER TABLE friend_requests DISABLE ROW LEVEL SECURITY;
ALTER TABLE friends DISABLE ROW LEVEL SECURITY;
ALTER TABLE notifications DISABLE ROW LEVEL SECURITY;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_friend_requests_sender_id ON friend_requests(sender_id);
CREATE INDEX IF NOT EXISTS idx_friend_requests_receiver_id ON friend_requests(receiver_id);
CREATE INDEX IF NOT EXISTS idx_friend_requests_status ON friend_requests(status);
CREATE INDEX IF NOT EXISTS idx_friends_user1_id ON friends(user1_id);
CREATE INDEX IF NOT EXISTS idx_friends_user2_id ON friends(user2_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications(is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_type ON notifications(type);

-- Function to create friendship when request is accepted
CREATE OR REPLACE FUNCTION create_friendship()
RETURNS TRIGGER AS $$
BEGIN
    -- Only create friendship when status changes to 'accepted'
    IF NEW.status = 'accepted' AND OLD.status = 'pending' THEN
        -- Insert into friends table with consistent ordering
        INSERT INTO friends (user1_id, user2_id)
        VALUES (
            LEAST(NEW.sender_id, NEW.receiver_id),
            GREATEST(NEW.sender_id, NEW.receiver_id)
        )
        ON CONFLICT (user1_id, user2_id) DO NOTHING;
        
        -- Create notification for sender
        INSERT INTO notifications (user_id, type, title, message, data)
        VALUES (
            NEW.sender_id,
            'friend_accepted',
            'Friend Request Accepted',
            (SELECT username FROM users WHERE id = NEW.receiver_id) || ' accepted your friend request',
            jsonb_build_object('friend_id', NEW.receiver_id, 'request_id', NEW.id)
        );
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for automatic friendship creation
DROP TRIGGER IF EXISTS trigger_create_friendship ON friend_requests;
CREATE TRIGGER trigger_create_friendship
    AFTER UPDATE ON friend_requests
    FOR EACH ROW
    EXECUTE FUNCTION create_friendship();

-- Function to create notification when friend request is sent
CREATE OR REPLACE FUNCTION create_friend_request_notification()
RETURNS TRIGGER AS $$
BEGIN
    -- Create notification for receiver
    INSERT INTO notifications (user_id, type, title, message, data)
    VALUES (
        NEW.receiver_id,
        'friend_request',
        'New Friend Request',
        (SELECT username FROM users WHERE id = NEW.sender_id) || ' sent you a friend request',
        jsonb_build_object('sender_id', NEW.sender_id, 'request_id', NEW.id)
    );
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for friend request notifications
DROP TRIGGER IF EXISTS trigger_friend_request_notification ON friend_requests;
CREATE TRIGGER trigger_friend_request_notification
    AFTER INSERT ON friend_requests
    FOR EACH ROW
    EXECUTE FUNCTION create_friend_request_notification();

-- Sample data for testing (optional)
-- You can remove this if you don't want test data
INSERT INTO friend_requests (sender_id, receiver_id, message) VALUES
(
    (SELECT id FROM users WHERE username = 'astral' LIMIT 1),
    (SELECT id FROM users WHERE username = 'settingstest' LIMIT 1),
    'Hi! Let us be friends!'
)
ON CONFLICT (sender_id, receiver_id) DO NOTHING;