import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { Booking, BookingAddon, BookingFormData } from '../lib/types';

export function useBookings() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [bookingsRes, addonsRes] = await Promise.all([
        supabase
          .from('bookings')
          .select('*')
          .eq('villa_id', 'villa-1')
          .order('check_in', { ascending: true }),
        supabase
          .from('booking_addons')
          .select('*'),
      ]);

      if (bookingsRes.error) throw bookingsRes.error;

      const allAddons: BookingAddon[] = addonsRes.data || [];
      const bookingsWithAddons = (bookingsRes.data || []).map((booking) => ({
        ...booking,
        addons: allAddons.filter((a) => a.booking_id === booking.id),
      }));

      setBookings(bookingsWithAddons);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to fetch bookings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const createBooking = async (formData: BookingFormData): Promise<Booking | null> => {
    try {
      const nights = Math.max(
        1,
        Math.round(
          (new Date(formData.check_out + 'T00:00:00').getTime() -
            new Date(formData.check_in + 'T00:00:00').getTime()) /
            (1000 * 60 * 60 * 24)
        )
      );
      const gross = formData.nightly_rate * nights + formData.cleaning_fee;
      const otaFee = (gross * formData.ota_fee_percent) / 100;
      const payFee = (gross * formData.payment_fee_percent) / 100;
      const net = gross - otaFee - payFee - formData.discount_amount;
      const balance = gross - formData.deposit_paid;

      const payload = {
        ...formData,
        villa_id: 'villa-1',
        num_nights: nights,
        gross_amount: gross,
        ota_fee_amount: otaFee,
        payment_fee_amount: payFee,
        net_revenue: net,
        balance_remaining: Math.max(0, balance),
      };

      const { data, error: err } = await supabase
        .from('bookings')
        .insert([payload])
        .select()
        .single();
      if (err) throw err;
      await fetchBookings();
      return data;
    } catch (e: unknown) {
      console.error('Create booking error:', e);
      return null;
    }
  };

  const updateBooking = async (id: string, updates: Partial<BookingFormData>): Promise<boolean> => {
    try {
      const existing = bookings.find((b) => b.id === id);
      if (!existing) return false;

      const merged = { ...existing, ...updates };
      const checkIn = updates.check_in || existing.check_in;
      const checkOut = updates.check_out || existing.check_out;
      const nights = Math.max(
        1,
        Math.round(
          (new Date(checkOut + 'T00:00:00').getTime() -
            new Date(checkIn + 'T00:00:00').getTime()) /
            (1000 * 60 * 60 * 24)
        )
      );
      const rate = updates.nightly_rate ?? existing.nightly_rate;
      const cleaning = updates.cleaning_fee ?? existing.cleaning_fee;
      const gross = rate * nights + cleaning;
      const otaPct = updates.ota_fee_percent ?? existing.ota_fee_percent;
      const payPct = updates.payment_fee_percent ?? existing.payment_fee_percent;
      const discount = updates.discount_amount ?? existing.discount_amount;
      const deposit = updates.deposit_paid ?? existing.deposit_paid;
      const otaFee = (gross * otaPct) / 100;
      const payFee = (gross * payPct) / 100;
      const net = gross - otaFee - payFee - discount;
      const balance = Math.max(0, gross - deposit);

      const payload = {
        ...merged,
        num_nights: nights,
        gross_amount: gross,
        ota_fee_amount: otaFee,
        payment_fee_amount: payFee,
        net_revenue: net,
        balance_remaining: balance,
      };

      const { error: err } = await supabase.from('bookings').update(payload).eq('id', id);
      if (err) throw err;
      await fetchBookings();
      return true;
    } catch (e: unknown) {
      console.error('Update booking error:', e);
      return false;
    }
  };

  const deleteBooking = async (id: string): Promise<boolean> => {
    try {
      const { error: err } = await supabase.from('bookings').delete().eq('id', id);
      if (err) throw err;
      await fetchBookings();
      return true;
    } catch (e: unknown) {
      console.error('Delete booking error:', e);
      return false;
    }
  };

  const addAddon = async (bookingId: string, addon: Omit<BookingAddon, 'id' | 'booking_id' | 'created_at'>): Promise<boolean> => {
    try {
      const { error: err } = await supabase
        .from('booking_addons')
        .insert([{ ...addon, booking_id: bookingId }]);
      if (err) throw err;

      const { data: allAddons } = await supabase
        .from('booking_addons')
        .select('amount')
        .eq('booking_id', bookingId);
      const total = (allAddons || []).reduce((s, a) => s + a.amount, 0);
      await supabase.from('bookings').update({ addon_revenue: total }).eq('id', bookingId);
      await fetchBookings();
      return true;
    } catch (e: unknown) {
      console.error('Add addon error:', e);
      return false;
    }
  };

  return {
    bookings,
    loading,
    error,
    refetch: fetchBookings,
    createBooking,
    updateBooking,
    deleteBooking,
    addAddon,
  };
}
