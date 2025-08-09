-- Check if tables exist and have data
-- Run this in your Supabase SQL Editor to debug

-- Check if users table exists
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' AND table_name = 'users';

-- Check users table structure
\d users;

-- Count total users
SELECT COUNT(*) as total_users FROM users;

-- Show all users (if any)
SELECT id, username, created_at, is_online FROM users ORDER BY created_at DESC LIMIT 10;

-- Check RLS status
SELECT schemaname, tablename, rowsecurity 
FROM pg_tables 
WHERE tablename = 'users';

-- Check policies
SELECT tablename, policyname, permissive, roles, cmd, qual 
FROM pg_policies 
WHERE tablename = 'users';