/*
  # Villa Booking Platform - Core Schema

  ## Overview
  Creates the complete data model for a single-villa internal booking OS.
  Designed to be duplicated across many villas later.

  ## New Tables

  ### bookings
  - Core booking record with guest info, dates, source channel, financials
  - Tracks gross amount, OTA fees, payment fees, discounts, net revenue
  - Payment status and method tracking
  - Booking timeline timestamps (inquiry, confirmed, deposit, etc.)
  - Supports all channel types: direct, airbnb, booking_com, agoda, owner, maintenance, referral, other

  ### booking_addons
  - Additional revenue items per booking (transfers, chef, spa, etc.)
  - Linked to booking via foreign key

  ## Security
  - RLS enabled on all tables
  - Anon/authenticated users can read and write (internal tool, no multi-tenant auth yet)
  - Designed to add per-user RLS later when multi-villa auth is added

  ## Notes
  1. villa_id field allows future multi-villa expansion without schema changes
  2. net_revenue is stored for fast querying but derivable from other fields
  3. All monetary values are numeric(10,2) in USD equivalent
  4. Occupancy and ADR metrics are calculated at query time from booking records
*/

-- ============================================================
-- BOOKINGS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  villa_id text NOT NULL DEFAULT 'villa-1',

  -- Guest Information
  guest_name text NOT NULL,
  guest_email text DEFAULT '',
  guest_phone text DEFAULT '',
  guest_nationality text DEFAULT '',
  num_guests integer NOT NULL DEFAULT 1,

  -- Dates
  check_in date NOT NULL,
  check_out date NOT NULL,

  -- Channel / Source
  source text NOT NULL DEFAULT 'direct',
  -- Values: direct, airbnb, booking_com, agoda, owner, maintenance, referral, whatsapp, agent, repeat_guest, other

  -- Booking Status
  status text NOT NULL DEFAULT 'confirmed',
  -- Values: confirmed, pending, cancelled, completed, blocked

  -- Financial Details
  nightly_rate numeric(10,2) NOT NULL DEFAULT 0,
  num_nights integer NOT NULL DEFAULT 1,
  cleaning_fee numeric(10,2) NOT NULL DEFAULT 0,
  gross_amount numeric(10,2) NOT NULL DEFAULT 0,

  -- Fees & Deductions
  ota_fee_percent numeric(5,2) NOT NULL DEFAULT 0,
  ota_fee_amount numeric(10,2) NOT NULL DEFAULT 0,
  payment_fee_percent numeric(5,2) NOT NULL DEFAULT 0,
  payment_fee_amount numeric(10,2) NOT NULL DEFAULT 0,
  discount_amount numeric(10,2) NOT NULL DEFAULT 0,
  taxes_amount numeric(10,2) NOT NULL DEFAULT 0,

  -- Net Revenue
  net_revenue numeric(10,2) NOT NULL DEFAULT 0,

  -- Add-on Revenue (sum from booking_addons)
  addon_revenue numeric(10,2) NOT NULL DEFAULT 0,

  -- Payment Tracking
  payment_status text NOT NULL DEFAULT 'pending',
  -- Values: paid, partial, pending, overdue, refunded, cancelled
  payment_method text DEFAULT '',
  -- Values: airwallex, bank_transfer, cash, stripe, ota_payout, other
  deposit_paid numeric(10,2) NOT NULL DEFAULT 0,
  balance_remaining numeric(10,2) NOT NULL DEFAULT 0,

  -- OTA Reference
  ota_reference text DEFAULT '',

  -- Booking Timeline
  inquiry_at timestamptz,
  confirmed_at timestamptz DEFAULT now(),
  deposit_paid_at timestamptz,
  checkin_completed_at timestamptz,
  checkout_completed_at timestamptz,
  review_requested_at timestamptz,

  -- Notes
  notes text DEFAULT '',
  internal_notes text DEFAULT '',

  -- Metadata
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Index for date range queries (most common)
CREATE INDEX IF NOT EXISTS bookings_dates_idx ON bookings(check_in, check_out);
CREATE INDEX IF NOT EXISTS bookings_villa_idx ON bookings(villa_id);
CREATE INDEX IF NOT EXISTS bookings_source_idx ON bookings(source);
CREATE INDEX IF NOT EXISTS bookings_status_idx ON bookings(status);
CREATE INDEX IF NOT EXISTS bookings_payment_status_idx ON bookings(payment_status);

-- ============================================================
-- BOOKING ADD-ONS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS booking_addons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  type text NOT NULL DEFAULT 'other',
  -- Values: airport_transfer, scooter, chef, spa, tour, late_checkout, early_checkin, other
  description text DEFAULT '',
  amount numeric(10,2) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS booking_addons_booking_idx ON booking_addons(booking_id);

-- ============================================================
-- UPDATED_AT TRIGGER
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS bookings_updated_at ON bookings;
CREATE TRIGGER bookings_updated_at
  BEFORE UPDATE ON bookings
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE booking_addons ENABLE ROW LEVEL SECURITY;

-- Allow all operations for authenticated users (internal tool)
CREATE POLICY "Authenticated users can select bookings"
  ON bookings FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert bookings"
  ON bookings FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update bookings"
  ON bookings FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete bookings"
  ON bookings FOR DELETE
  TO authenticated
  USING (true);

-- Allow anon for internal tool use (no public auth yet)
CREATE POLICY "Anon users can select bookings"
  ON bookings FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Anon users can insert bookings"
  ON bookings FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE POLICY "Anon users can update bookings"
  ON bookings FOR UPDATE
  TO anon
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Anon users can delete bookings"
  ON bookings FOR DELETE
  TO anon
  USING (true);

-- Add-ons policies
CREATE POLICY "Authenticated users can select addons"
  ON booking_addons FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert addons"
  ON booking_addons FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update addons"
  ON booking_addons FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete addons"
  ON booking_addons FOR DELETE
  TO authenticated
  USING (true);

CREATE POLICY "Anon users can select addons"
  ON booking_addons FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Anon users can insert addons"
  ON booking_addons FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE POLICY "Anon users can update addons"
  ON booking_addons FOR UPDATE
  TO anon
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Anon users can delete addons"
  ON booking_addons FOR DELETE
  TO anon
  USING (true);

-- ============================================================
-- SEED DATA - Sample bookings for demonstration
-- ============================================================
INSERT INTO bookings (
  villa_id, guest_name, guest_email, guest_phone, guest_nationality,
  num_guests, check_in, check_out, source, status,
  nightly_rate, num_nights, cleaning_fee, gross_amount,
  ota_fee_percent, ota_fee_amount, payment_fee_percent, payment_fee_amount,
  net_revenue, payment_status, payment_method, deposit_paid, balance_remaining,
  notes
) VALUES
  (
    'villa-1', 'Sarah Mitchell', 'sarah@example.com', '+1 415 555 0192', 'American',
    2, CURRENT_DATE + 2, CURRENT_DATE + 9, 'airbnb', 'confirmed',
    280, 7, 80, 2040,
    15, 306, 2.5, 51, 1683, 'partial', 'ota_payout', 500, 1183,
    'Couple celebrating anniversary. Pool villa preferred.'
  ),
  (
    'villa-1', 'James & Yuki Tanaka', 'tanaka@example.com', '+81 90 5555 1234', 'Japanese',
    4, CURRENT_DATE + 12, CURRENT_DATE + 17, 'direct', 'confirmed',
    320, 5, 80, 1680,
    0, 0, 1.5, 25.2, 1654.8, 'paid', 'bank_transfer', 1680, 0,
    'Return guests. Vegetarian breakfast requested.'
  ),
  (
    'villa-1', 'Emma & Tom Clarke', 'emma.clarke@example.com', '+44 7911 123456', 'British',
    2, CURRENT_DATE + 20, CURRENT_DATE + 27, 'booking_com', 'confirmed',
    265, 7, 80, 1935,
    18, 348.3, 2.5, 48.4, 1538.3, 'pending', 'ota_payout', 0, 1935,
    'Honeymoon. Flower decoration requested for arrival.'
  ),
  (
    'villa-1', 'David Chen', 'dchen@example.com', '+65 9123 4567', 'Singaporean',
    3, CURRENT_DATE - 5, CURRENT_DATE - 1, 'direct', 'completed',
    300, 4, 80, 1280,
    0, 0, 0, 0, 1280, 'paid', 'airwallex', 1280, 0,
    'Business traveler with team. Early check-in arranged.'
  ),
  (
    'villa-1', 'Maria Santos', 'msantos@example.com', '+61 400 555 678', 'Australian',
    2, CURRENT_DATE - 12, CURRENT_DATE - 8, 'agoda', 'completed',
    240, 4, 80, 1040,
    16, 166.4, 2.5, 26, 847.6, 'paid', 'ota_payout', 1040, 0,
    'Solo traveler with partner. Surf lessons requested.'
  ),
  (
    'villa-1', 'Owner Stay', '', '', 'Indonesian',
    1, CURRENT_DATE + 30, CURRENT_DATE + 37, 'owner', 'confirmed',
    0, 7, 0, 0,
    0, 0, 0, 0, 0, 'paid', 'other', 0, 0,
    'Annual owner inspection and maintenance review.'
  ),
  (
    'villa-1', 'Maintenance Block', '', '', '',
    0, CURRENT_DATE + 38, CURRENT_DATE + 40, 'maintenance', 'blocked',
    0, 2, 0, 0,
    0, 0, 0, 0, 0, 'paid', 'other', 0, 0,
    'AC service and pool resurfacing.'
  ),
  (
    'villa-1', 'Lucas & Isabelle Fontaine', 'lfontaine@example.com', '+33 6 12 34 56 78', 'French',
    2, CURRENT_DATE + 45, CURRENT_DATE + 52, 'direct', 'confirmed',
    340, 7, 80, 2460,
    0, 0, 0, 0, 2460, 'partial', 'bank_transfer', 800, 1660,
    'VIP guests referred by luxury travel agent.'
  ),
  (
    'villa-1', 'Alex & Jordan Kim', 'akim@example.com', '+82 10 5555 6789', 'Korean',
    2, CURRENT_DATE - 20, CURRENT_DATE - 15, 'airbnb', 'completed',
    270, 5, 80, 1430,
    15, 214.5, 2.5, 35.8, 1179.7, 'paid', 'ota_payout', 1430, 0,
    'Photographers documenting Bali. Amazing guests.'
  ),
  (
    'villa-1', 'Raj Patel', 'raj.patel@example.com', '+91 98765 43210', 'Indian',
    5, CURRENT_DATE + 60, CURRENT_DATE + 65, 'referral', 'confirmed',
    360, 5, 80, 1880,
    0, 0, 1.5, 28.2, 1851.8, 'pending', 'bank_transfer', 0, 1880,
    'Corporate retreat. Team of 5. Catering required.'
  );

-- Seed add-ons for some bookings
INSERT INTO booking_addons (booking_id, type, description, amount)
SELECT id, 'airport_transfer', 'Airport pickup from DPS', 45
FROM bookings WHERE guest_name = 'Sarah Mitchell' AND villa_id = 'villa-1';

INSERT INTO booking_addons (booking_id, type, description, amount)
SELECT id, 'chef', 'Private chef dinner x2', 180
FROM bookings WHERE guest_name = 'Sarah Mitchell' AND villa_id = 'villa-1';

INSERT INTO booking_addons (booking_id, type, description, amount)
SELECT id, 'airport_transfer', 'Airport pickup and dropoff', 90
FROM bookings WHERE guest_name = 'James & Yuki Tanaka' AND villa_id = 'villa-1';

INSERT INTO booking_addons (booking_id, type, description, amount)
SELECT id, 'spa', 'In-villa spa treatment x2', 160
FROM bookings WHERE guest_name = 'Emma & Tom Clarke' AND villa_id = 'villa-1';

INSERT INTO booking_addons (booking_id, type, description, amount)
SELECT id, 'scooter', 'Scooter rental 7 days', 70
FROM bookings WHERE guest_name = 'Lucas & Isabelle Fontaine' AND villa_id = 'villa-1';

INSERT INTO booking_addons (booking_id, type, description, amount)
SELECT id, 'chef', 'Catering service x5 days', 450
FROM bookings WHERE guest_name = 'Raj Patel' AND villa_id = 'villa-1';

-- Update addon_revenue on bookings
UPDATE bookings SET addon_revenue = (
  SELECT COALESCE(SUM(amount), 0)
  FROM booking_addons
  WHERE booking_addons.booking_id = bookings.id
);
