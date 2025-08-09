-- Fix RLS policies for user registration and viewing
-- Run this in your Supabase SQL Editor

-- First, disable RLS temporarily
ALTER TABLE users DISABLE ROW LEVEL SECURITY;
ALTER TABLE messages DISABLE ROW LEVEL SECURITY;
ALTER TABLE conversations DISABLE ROW LEVEL SECURITY;

-- Drop all existing restrictive policies
DROP POLICY IF EXISTS "Users can view all users" ON users;
DROP POLICY IF EXISTS "Users can update own profile" ON users;
DROP POLICY IF EXISTS "Users can view messages they sent or received" ON messages;
DROP POLICY IF EXISTS "Users can insert messages they send" ON messages;
DROP POLICY IF EXISTS "Users can update messages they received (for read status)" ON messages;
DROP POLICY IF EXISTS "Users can view conversations they participate in" ON conversations;
DROP POLICY IF EXISTS "Users can create conversations they participate in" ON conversations;
DROP POLICY IF EXISTS "Users can update conversations they participate in" ON conversations;

-- Create permissive policies that allow the anon key to work
CREATE POLICY "Allow public registration" ON users FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow viewing all users" ON users FOR SELECT USING (true);
CREATE POLICY "Allow updating users" ON users FOR UPDATE USING (true);

CREATE POLICY "Allow all message operations" ON messages FOR ALL USING (true);
CREATE POLICY "Allow all conversation operations" ON conversations FOR ALL USING (true);

-- Re-enable RLS with permissive policies
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;