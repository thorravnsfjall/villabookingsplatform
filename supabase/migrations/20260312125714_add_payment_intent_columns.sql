/*
  # Add Payment Intent Columns to Bookings

  ## Summary
  Extends the bookings table with payment processing fields needed for Stripe and Airwallex
  integration. These columns track the payment intent reference from each payment provider,
  the payment provider used, and the deposit percentage configuration.

  ## Modified Tables

  ### bookings
  - `payment_intent_id` (text, nullable): Stores the Stripe PaymentIntent ID or Airwallex
    Payment Intent ID for reconciliation and webhook handling.
  - `payment_provider` (text, nullable): Identifies which payment provider processed the
    payment. One of: 'stripe', 'airwallex', or NULL for manual/offline payments.
  - `deposit_percent` (numeric, nullable): The percentage of the total that was collected
    as a deposit. NULL means full payment was collected. E.g. 30 = 30% deposit.

  ## Security
  - RLS remains enabled on the bookings table; no policy changes required.
    Anonymous inserts are already allowed for guest booking submissions.

  ## Notes
  1. All new columns are nullable to preserve backwards compatibility with existing bookings.
  2. No existing data is modified.
  3. These columns complement the existing deposit_paid, balance_remaining, and payment_status
     fields already in the schema.
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'bookings' AND column_name = 'payment_intent_id'
  ) THEN
    ALTER TABLE bookings ADD COLUMN payment_intent_id text;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'bookings' AND column_name = 'payment_provider'
  ) THEN
    ALTER TABLE bookings ADD COLUMN payment_provider text;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'bookings' AND column_name = 'deposit_percent'
  ) THEN
    ALTER TABLE bookings ADD COLUMN deposit_percent numeric;
  END IF;
END $$;
