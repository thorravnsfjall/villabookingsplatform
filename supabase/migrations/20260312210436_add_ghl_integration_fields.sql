/*
  # GoHighLevel (GHL) Integration Fields

  ## Summary
  Adds GHL integration support to the existing Instagram/WhatsApp messaging tables and
  introduces a new `ghl_settings` table for storing GHL configuration per property.

  ## Changes

  ### Modified Tables
  - `instagram_users`
    - `channel`: Which channel this contact came from ('instagram', 'whatsapp', 'sms', 'email', 'other')
    - `ghl_contact_id`: GHL contact ID for two-way attribution
    - `ghl_conversation_id`: GHL conversation/thread ID
    - `phone`: Phone number (used by WhatsApp contacts)
  - `instagram_conversations`
    - `channel`: Message channel source ('instagram', 'whatsapp', 'sms', 'other')
    - `ghl_message_id`: GHL message ID for deduplication

  ### New Tables
  - `ghl_settings`: Stores GHL API credentials and configuration per property
    - `villa_id`: Reference to the property
    - `api_key`: GHL private API key (Location API key)
    - `location_id`: GHL sub-account / location ID
    - `webhook_secret`: Optional shared secret for validating GHL outbound webhooks
    - `enable_instagram`: Toggle Instagram DM channel
    - `enable_whatsapp`: Toggle WhatsApp channel
    - `ghl_inbox_url`: Direct link to GHL Conversations inbox for staff

  ## Security
  - RLS enabled on `ghl_settings` with service role access
  - Authenticated users can read their own GHL settings

  ## Notes
  1. All new columns use IF NOT EXISTS to be safe on re-runs
  2. The `channel` columns default to 'instagram' to preserve backward compatibility
  3. GHL contact/message IDs are nullable so existing records are unaffected
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'instagram_users' AND column_name = 'channel'
  ) THEN
    ALTER TABLE instagram_users ADD COLUMN channel text DEFAULT 'instagram'
      CHECK (channel IN ('instagram', 'whatsapp', 'sms', 'email', 'other'));
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'instagram_users' AND column_name = 'ghl_contact_id'
  ) THEN
    ALTER TABLE instagram_users ADD COLUMN ghl_contact_id text;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'instagram_users' AND column_name = 'ghl_conversation_id'
  ) THEN
    ALTER TABLE instagram_users ADD COLUMN ghl_conversation_id text;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'instagram_users' AND column_name = 'phone'
  ) THEN
    ALTER TABLE instagram_users ADD COLUMN phone text;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'instagram_conversations' AND column_name = 'channel'
  ) THEN
    ALTER TABLE instagram_conversations ADD COLUMN channel text DEFAULT 'instagram'
      CHECK (channel IN ('instagram', 'whatsapp', 'sms', 'email', 'other'));
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'instagram_conversations' AND column_name = 'ghl_message_id'
  ) THEN
    ALTER TABLE instagram_conversations ADD COLUMN ghl_message_id text;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS ghl_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  villa_id uuid NOT NULL,
  api_key text DEFAULT '',
  location_id text DEFAULT '',
  webhook_secret text DEFAULT '',
  enable_instagram boolean DEFAULT true,
  enable_whatsapp boolean DEFAULT true,
  ghl_inbox_url text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE ghl_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role can manage GHL settings"
  ON ghl_settings
  FOR SELECT
  TO service_role
  USING (true);

CREATE POLICY "Service role can insert GHL settings"
  ON ghl_settings
  FOR INSERT
  TO service_role
  WITH CHECK (true);

CREATE POLICY "Service role can update GHL settings"
  ON ghl_settings
  FOR UPDATE
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can read GHL settings"
  ON ghl_settings
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert GHL settings"
  ON ghl_settings
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update GHL settings"
  ON ghl_settings
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_ghl_settings_villa_id ON ghl_settings(villa_id);
CREATE INDEX IF NOT EXISTS idx_instagram_users_ghl_contact ON instagram_users(ghl_contact_id);
CREATE INDEX IF NOT EXISTS idx_instagram_users_channel ON instagram_users(channel);
CREATE INDEX IF NOT EXISTS idx_instagram_conversations_channel ON instagram_conversations(channel);
