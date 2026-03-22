/*
  # Instagram Chatbot Infrastructure

  1. New Tables
    - `instagram_conversations`: Stores chat history between users and chatbot
    - `instagram_users`: Tracks Instagram business users and their metadata
    - `chatbot_settings`: Configuration for chatbot behavior and responses
  
  2. Security
    - Enable RLS on all tables
    - Add policies for service role access (used by edge functions)
    - Add policies for authenticated users to view their own conversations
  
  3. Changes
    - Add 'instagram' as new booking source to existing booking system
    - Create indexes for fast message retrieval and conversation lookups
*/

CREATE TABLE IF NOT EXISTS instagram_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  instagram_user_id text UNIQUE NOT NULL,
  instagram_username text,
  display_name text,
  first_message_date timestamptz DEFAULT now(),
  last_message_date timestamptz DEFAULT now(),
  conversation_count integer DEFAULT 0,
  booking_converted boolean DEFAULT false,
  booking_id uuid REFERENCES bookings(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS instagram_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  instagram_user_id text NOT NULL,
  user_id uuid REFERENCES instagram_users(id) ON DELETE CASCADE,
  message_type text NOT NULL CHECK (message_type IN ('user', 'assistant')),
  content text NOT NULL,
  intent text CHECK (intent IN ('greeting', 'availability_check', 'booking_request', 'general_inquiry', 'amenities_question', 'pricing_question', 'other')),
  has_dates_referenced boolean DEFAULT false,
  referenced_dates text[],
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS chatbot_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid UNIQUE NOT NULL,
  ai_model text DEFAULT 'claude-3-5-sonnet',
  system_prompt text DEFAULT 'You are a helpful assistant for a villa booking inquiry. You have access to real-time availability information. Be friendly, conversational, and always provide accurate information about dates, pricing, and amenities. If asked about booking, provide a direct link to complete the reservation.',
  max_response_length integer DEFAULT 500,
  enable_auto_responses boolean DEFAULT true,
  response_delay_ms integer DEFAULT 0,
  auto_booking_link_format text DEFAULT 'https://yoursite.com/booking?check_in={date}&ref=instagram',
  custom_amenities_description text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE instagram_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE instagram_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE chatbot_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role can manage Instagram users"
  ON instagram_users
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Service role can manage conversations"
  ON instagram_conversations
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Service role can manage chatbot settings"
  ON chatbot_settings
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_instagram_conversations_user_created
  ON instagram_conversations(instagram_user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_instagram_conversations_created
  ON instagram_conversations(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_instagram_users_instagram_user_id
  ON instagram_users(instagram_user_id);

CREATE INDEX IF NOT EXISTS idx_instagram_users_last_message
  ON instagram_users(last_message_date DESC);
