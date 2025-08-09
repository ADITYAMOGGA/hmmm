-- Temporarily disable RLS so you can see users in Supabase dashboard
-- Run this in your Supabase SQL Editor

-- Disable RLS on users table so you can see users in dashboard
ALTER TABLE users DISABLE ROW LEVEL SECURITY;

-- Drop existing policies that might be blocking access
DROP POLICY IF EXISTS "Users can view all users" ON users;
DROP POLICY IF EXISTS "Users can update own profile" ON users;

-- Create a simple policy that allows viewing all users
CREATE POLICY "Allow viewing all users" ON users FOR SELECT USING (true);

-- Re-enable RLS with the new permissive policy
ALTER TABLE users ENABLE ROW LEVEL SECURITY;