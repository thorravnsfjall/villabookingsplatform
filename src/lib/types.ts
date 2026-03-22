export type BookingSource =
  | 'direct'
  | 'airbnb'
  | 'booking_com'
  | 'agoda'
  | 'owner'
  | 'maintenance'
  | 'referral'
  | 'whatsapp'
  | 'agent'
  | 'repeat_guest'
  | 'instagram'
  | 'other';

export type BookingStatus = 'confirmed' | 'pending' | 'cancelled' | 'completed' | 'blocked';

export type PaymentStatus = 'paid' | 'partial' | 'pending' | 'overdue' | 'refunded' | 'cancelled';

export type PaymentMethod =
  | 'airwallex'
  | 'bank_transfer'
  | 'cash'
  | 'stripe'
  | 'ota_payout'
  | 'other'
  | '';

export type AddonType =
  | 'airport_transfer'
  | 'scooter'
  | 'chef'
  | 'spa'
  | 'tour'
  | 'late_checkout'
  | 'early_checkin'
  | 'other';

export interface BookingAddon {
  id: string;
  booking_id: string;
  type: AddonType;
  description: string;
  amount: number;
  created_at: string;
}

export interface Booking {
  id: string;
  villa_id: string;
  guest_name: string;
  guest_email: string;
  guest_phone: string;
  guest_nationality: string;
  num_guests: number;
  check_in: string;
  check_out: string;
  source: BookingSource;
  status: BookingStatus;
  nightly_rate: number;
  num_nights: number;
  cleaning_fee: number;
  gross_amount: number;
  ota_fee_percent: number;
  ota_fee_amount: number;
  payment_fee_percent: number;
  payment_fee_amount: number;
  discount_amount: number;
  taxes_amount: number;
  net_revenue: number;
  addon_revenue: number;
  payment_status: PaymentStatus;
  payment_method: PaymentMethod;
  deposit_paid: number;
  balance_remaining: number;
  ota_reference: string;
  inquiry_at: string | null;
  confirmed_at: string | null;
  deposit_paid_at: string | null;
  checkin_completed_at: string | null;
  checkout_completed_at: string | null;
  review_requested_at: string | null;
  notes: string;
  internal_notes: string;
  created_at: string;
  updated_at: string;
  addons?: BookingAddon[];
}

export type BookingFormData = Omit<Booking, 'id' | 'created_at' | 'updated_at' | 'addons'>;

export interface MetricsSummary {
  totalBookings: number;
  occupancyRate: number;
  adr: number;
  revpar: number;
  grossRevenue: number;
  netRevenue: number;
  totalFees: number;
  avgLengthOfStay: number;
  totalNights: number;
  addonRevenue: number;
}

export interface ChannelMetrics {
  source: BookingSource;
  bookings: number;
  nights: number;
  occupancy: number;
  grossRevenue: number;
  netRevenue: number;
  adr: number;
  totalFees: number;
}

export interface Alert {
  id: string;
  type: 'warning' | 'error' | 'info';
  category: string;
  message: string;
  bookingId?: string;
  guestName?: string;
}

export type ViewType = 'dashboard' | 'calendar' | 'bookings' | 'revenue' | 'analytics' | 'alerts' | 'pnl' | 'instagram';

export type ConversationChannel = 'instagram' | 'whatsapp' | 'sms' | 'email' | 'other';

export interface InstagramUser {
  id: string;
  instagram_user_id: string;
  instagram_username?: string;
  display_name?: string;
  phone?: string;
  channel: ConversationChannel;
  ghl_contact_id?: string;
  ghl_conversation_id?: string;
  first_message_date: string;
  last_message_date: string;
  conversation_count: number;
  booking_converted: boolean;
  booking_id?: string;
  created_at: string;
  updated_at: string;
}

export interface InstagramConversation {
  id: string;
  instagram_user_id: string;
  user_id?: string;
  message_type: 'user' | 'assistant';
  content: string;
  channel: ConversationChannel;
  ghl_message_id?: string;
  intent?: 'greeting' | 'availability_check' | 'booking_request' | 'general_inquiry' | 'amenities_question' | 'pricing_question' | 'other';
  has_dates_referenced: boolean;
  referenced_dates?: string[];
  created_at: string;
}

export interface ChatbotSettings {
  id: string;
  property_id: string;
  ai_model: string;
  system_prompt: string;
  max_response_length: number;
  enable_auto_responses: boolean;
  response_delay_ms: number;
  auto_booking_link_format: string;
  custom_amenities_description?: string;
  created_at: string;
  updated_at: string;
}

export interface GhlSettings {
  id: string;
  villa_id: string;
  api_key: string;
  location_id: string;
  webhook_secret: string;
  enable_instagram: boolean;
  enable_whatsapp: boolean;
  ghl_inbox_url: string;
  created_at: string;
  updated_at: string;
}

export interface LeadTimeBucket {
  label: string;
  count: number;
  percent: number;
}

export interface LOSBucket {
  label: string;
  range: string;
  count: number;
  percent: number;
  avgRate: number;
}

export interface DayOfWeekOccupancy {
  day: string;
  shortDay: string;
  occupancy: number;
}

export interface NationalityBreakdown {
  nationality: string;
  count: number;
  percent: number;
  revenue: number;
}

export interface MonthlyRevenueByChannel {
  month: string;
  label: string;
  [key: string]: number | string;
}

export interface ForwardOccupancy {
  period: string;
  days: number;
  bookedDays: number;
  occupancy: number;
}

export type ExpenseCategory =
  | 'mortgage'
  | 'insurance'
  | 'property_tax'
  | 'utilities'
  | 'maintenance'
  | 'cleaning_supplies'
  | 'staff'
  | 'marketing'
  | 'software'
  | 'internet_tv'
  | 'garden'
  | 'pool'
  | 'pest_control'
  | 'accounting'
  | 'legal'
  | 'furnishing'
  | 'depreciation'
  | 'custom';

export type ExpenseFrequency = 'monthly' | 'quarterly' | 'annual' | 'one_time';

export interface PropertyExpense {
  id: string;
  villa_id: string;
  category: ExpenseCategory;
  description: string;
  amount: number;
  frequency: ExpenseFrequency;
  effective_date: string;
  end_date: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface PropertySettings {
  id: string;
  villa_id: string;
  purchase_price: number;
  current_value: number;
  purchase_date: string | null;
  currency: string;
  created_at: string;
  updated_at: string;
}

export type ExpenseFormData = Omit<PropertyExpense, 'id' | 'created_at' | 'updated_at'>;

export const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  mortgage: 'Mortgage / Financing',
  insurance: 'Insurance',
  property_tax: 'Property Tax',
  utilities: 'Utilities',
  maintenance: 'Maintenance & Repairs',
  cleaning_supplies: 'Cleaning Supplies',
  staff: 'Staff & Payroll',
  marketing: 'Marketing',
  software: 'Software & Subscriptions',
  internet_tv: 'Internet & TV',
  garden: 'Garden & Landscaping',
  pool: 'Pool Maintenance',
  pest_control: 'Pest Control',
  accounting: 'Accounting',
  legal: 'Legal',
  furnishing: 'Furnishing & Decor',
  depreciation: 'Depreciation',
  custom: 'Custom',
};

export const EXPENSE_CATEGORY_GROUPS: Record<string, ExpenseCategory[]> = {
  'Financing & Tax': ['mortgage', 'insurance', 'property_tax'],
  'Property Upkeep': ['maintenance', 'cleaning_supplies', 'garden', 'pool', 'pest_control', 'furnishing'],
  'Operations': ['staff', 'utilities', 'internet_tv', 'software'],
  'Professional Services': ['accounting', 'legal', 'marketing'],
  'Other': ['depreciation', 'custom'],
};
