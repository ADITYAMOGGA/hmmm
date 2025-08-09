-- Complete RLS fix and table setup for ChatFlow
-- Run this entire script in your Supabase SQL Editor

-- First, ensure tables exist with correct structure
CREATE TABLE IF NOT EXISTS users (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_seen TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    is_online BOOLEAN DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS messages (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    sender_id UUID REFERENCES users(id) ON DELETE CASCADE,
    receiver_id UUID REFERENCES users(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    is_read BOOLEAN DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS conversations (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    participant1_id UUID REFERENCES users(id) ON DELETE CASCADE,
    participant2_id UUID REFERENCES users(id) ON DELETE CASCADE,
    last_message_id UUID REFERENCES messages(id),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Completely disable RLS
ALTER TABLE users DISABLE ROW LEVEL SECURITY;
ALTER TABLE messages DISABLE ROW LEVEL SECURITY;
ALTER TABLE conversations DISABLE ROW LEVEL SECURITY;

-- Drop ALL existing policies
DO $$
DECLARE
    r RECORD;
BEGIN
    -- Drop all policies on users table
    FOR r IN (SELECT policyname FROM pg_policies WHERE tablename = 'users' AND schemaname = 'public')
    LOOP
        EXECUTE 'DROP POLICY IF EXISTS ' || quote_ident(r.policyname) || ' ON users';
    END LOOP;
    
    -- Drop all policies on messages table
    FOR r IN (SELECT policyname FROM pg_policies WHERE tablename = 'messages' AND schemaname = 'public')
    LOOP
        EXECUTE 'DROP POLICY IF EXISTS ' || quote_ident(r.policyname) || ' ON messages';
    END LOOP;
    
    -- Drop all policies on conversations table
    FOR r IN (SELECT policyname FROM pg_policies WHERE tablename = 'conversations' AND schemaname = 'public')
    LOOP
        EXECUTE 'DROP POLICY IF EXISTS ' || quote_ident(r.policyname) || ' ON conversations';
    END LOOP;
END
$$;

-- Test insert to make sure it works
INSERT INTO users (username, password_hash) VALUES ('test_user_sql', 'test_hash') 
ON CONFLICT (username) DO NOTHING;

-- Show current status
SELECT 
    'Users table' as table_name,
    COUNT(*) as row_count,
    (SELECT COUNT(*) FROM pg_policies WHERE tablename = 'users') as policy_count,
    (SELECT rowsecurity FROM pg_tables WHERE tablename = 'users' AND schemaname = 'public') as rls_enabled
FROM users
UNION ALL
SELECT 
    'Messages table' as table_name,
    COUNT(*) as row_count,
    (SELECT COUNT(*) FROM pg_policies WHERE tablename = 'messages') as policy_count,
    (SELECT rowsecurity FROM pg_tables WHERE tablename = 'messages' AND schemaname = 'public') as rls_enabled
FROM messages
UNION ALL
SELECT 
    'Conversations table' as table_name,
    COUNT(*) as row_count,
    (SELECT COUNT(*) FROM pg_policies WHERE tablename = 'conversations') as policy_count,
    (SELECT rowsecurity FROM pg_tables WHERE tablename = 'conversations' AND schemaname = 'public') as rls_enabled
FROM conversations;