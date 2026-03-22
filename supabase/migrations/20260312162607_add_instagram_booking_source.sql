/*
  # Add Instagram as Booking Source

  1. Changes
    - Add 'instagram' to the source channel options in the bookings table
    - This allows bookings created from Instagram DM inquiries to be tracked separately
    - Add index for tracking instagram bookings
  
  2. Documentation
    - Instagram bookings will be automatically created when users confirm availability through DM
    - The instagram_users and instagram_conversations tables track the full conversation history
    - Each booking linked to an instagram_user allows attribution and follow-up
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'bookings_source_check'
  ) THEN
    ALTER TABLE bookings 
    ADD CONSTRAINT bookings_source_check 
    CHECK (source IN ('direct', 'airbnb', 'booking_com', 'agoda', 'owner', 'maintenance', 'referral', 'whatsapp', 'agent', 'repeat_guest', 'instagram', 'other'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_bookings_instagram_source 
ON bookings(source, created_at DESC) 
WHERE source = 'instagram';
