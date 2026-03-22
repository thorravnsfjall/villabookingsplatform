/*
  # Create property expenses and settings tables

  1. New Tables
    - `property_expenses`
      - `id` (uuid, primary key)
      - `villa_id` (text, default 'villa-1')
      - `category` (text) - expense category like mortgage, insurance, utilities, etc.
      - `description` (text) - human-readable description
      - `amount` (numeric 10,2) - cost per period
      - `frequency` (text) - monthly, quarterly, annual, one_time
      - `effective_date` (date) - when expense starts
      - `end_date` (date, nullable) - when expense ends (null = ongoing)
      - `is_active` (boolean, default true)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

    - `property_settings`
      - `id` (uuid, primary key)
      - `villa_id` (text, unique)
      - `purchase_price` (numeric 12,2) - original purchase price
      - `current_value` (numeric 12,2) - estimated current market value
      - `purchase_date` (date)
      - `currency` (text, default 'USD')
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on both tables
    - Add policies for authenticated and anon users (internal tool)

  3. Indexes
    - property_expenses: villa_id, category, is_active
*/

CREATE TABLE IF NOT EXISTS property_expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  villa_id text NOT NULL DEFAULT 'villa-1',
  category text NOT NULL DEFAULT 'other',
  description text NOT NULL DEFAULT '',
  amount numeric(10,2) NOT NULL DEFAULT 0,
  frequency text NOT NULL DEFAULT 'monthly',
  effective_date date NOT NULL DEFAULT CURRENT_DATE,
  end_date date,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS property_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  villa_id text UNIQUE NOT NULL DEFAULT 'villa-1',
  purchase_price numeric(12,2) NOT NULL DEFAULT 0,
  current_value numeric(12,2) NOT NULL DEFAULT 0,
  purchase_date date,
  currency text NOT NULL DEFAULT 'USD',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS property_expenses_villa_idx ON property_expenses(villa_id);
CREATE INDEX IF NOT EXISTS property_expenses_category_idx ON property_expenses(category);
CREATE INDEX IF NOT EXISTS property_expenses_active_idx ON property_expenses(is_active);

ALTER TABLE property_expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE property_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read expenses"
  ON property_expenses FOR SELECT TO authenticated
  USING (villa_id = 'villa-1');

CREATE POLICY "Authenticated users can insert expenses"
  ON property_expenses FOR INSERT TO authenticated
  WITH CHECK (villa_id = 'villa-1');

CREATE POLICY "Authenticated users can update expenses"
  ON property_expenses FOR UPDATE TO authenticated
  USING (villa_id = 'villa-1')
  WITH CHECK (villa_id = 'villa-1');

CREATE POLICY "Authenticated users can delete expenses"
  ON property_expenses FOR DELETE TO authenticated
  USING (villa_id = 'villa-1');

CREATE POLICY "Anon users can read expenses"
  ON property_expenses FOR SELECT TO anon
  USING (villa_id = 'villa-1');

CREATE POLICY "Anon users can insert expenses"
  ON property_expenses FOR INSERT TO anon
  WITH CHECK (villa_id = 'villa-1');

CREATE POLICY "Anon users can update expenses"
  ON property_expenses FOR UPDATE TO anon
  USING (villa_id = 'villa-1')
  WITH CHECK (villa_id = 'villa-1');

CREATE POLICY "Anon users can delete expenses"
  ON property_expenses FOR DELETE TO anon
  USING (villa_id = 'villa-1');

CREATE POLICY "Authenticated users can read settings"
  ON property_settings FOR SELECT TO authenticated
  USING (villa_id = 'villa-1');

CREATE POLICY "Authenticated users can insert settings"
  ON property_settings FOR INSERT TO authenticated
  WITH CHECK (villa_id = 'villa-1');

CREATE POLICY "Authenticated users can update settings"
  ON property_settings FOR UPDATE TO authenticated
  USING (villa_id = 'villa-1')
  WITH CHECK (villa_id = 'villa-1');

CREATE POLICY "Authenticated users can delete settings"
  ON property_settings FOR DELETE TO authenticated
  USING (villa_id = 'villa-1');

CREATE POLICY "Anon users can read settings"
  ON property_settings FOR SELECT TO anon
  USING (villa_id = 'villa-1');

CREATE POLICY "Anon users can insert settings"
  ON property_settings FOR INSERT TO anon
  WITH CHECK (villa_id = 'villa-1');

CREATE POLICY "Anon users can update settings"
  ON property_settings FOR UPDATE TO anon
  USING (villa_id = 'villa-1')
  WITH CHECK (villa_id = 'villa-1');

CREATE POLICY "Anon users can delete settings"
  ON property_settings FOR DELETE TO anon
  USING (villa_id = 'villa-1');

CREATE OR REPLACE FUNCTION update_updated_at_expenses()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER property_expenses_updated_at
  BEFORE UPDATE ON property_expenses
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_expenses();

CREATE TRIGGER property_settings_updated_at
  BEFORE UPDATE ON property_settings
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_expenses();
