import { useMemo } from 'react';
import {
  Booking, ChannelMetrics, Alert, BookingSource,
  LeadTimeBucket, LOSBucket, DayOfWeekOccupancy,
  NationalityBreakdown, MonthlyRevenueByChannel, ForwardOccupancy,
} from '../lib/types';
import { diffDays, todayStr, addDays, CALENDAR_COLORS, SOURCE_CONFIG } from '../lib/utils';

function getOccupancy(bookings: Booking[], startDate: string, endDate: string): number {
  const totalDays = diffDays(startDate, endDate);
  if (totalDays <= 0) return 0;

  let occupiedDays = 0;
  for (let i = 0; i < totalDays; i++) {
    const d = addDays(startDate, i);
    const isOccupied = bookings.some(
      (b) =>
        b.status !== 'cancelled' &&
        b.source !== 'maintenance' &&
        b.check_in <= d &&
        b.check_out > d
    );
    if (isOccupied) occupiedDays++;
  }
  return (occupiedDays / totalDays) * 100;
}

function getMonthBounds(offsetMonths = 0): { start: string; end: string } {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth() + offsetMonths, 1);
  const start = d.toISOString().split('T')[0];
  const endDate = new Date(d.getFullYear(), d.getMonth() + 1, 0);
  const end = endDate.toISOString().split('T')[0];
  return { start, end };
}

export function useMetrics(bookings: Booking[]) {
  const today = todayStr();

  const activeBookings = useMemo(
    () => bookings.filter((b) => b.status !== 'cancelled' && b.source !== 'maintenance' && b.source !== 'owner'),
    [bookings]
  );

  const currentMonth = useMemo(() => getMonthBounds(0), []);
  const nextMonth = useMemo(() => getMonthBounds(1), []);

  const currentMonthOccupancy = useMemo(
    () => getOccupancy(bookings, currentMonth.start, currentMonth.end),
    [bookings, currentMonth]
  );

  const nextMonthOccupancy = useMemo(
    () => getOccupancy(bookings, nextMonth.start, nextMonth.end),
    [bookings, nextMonth]
  );

  const trailing30Occupancy = useMemo(
    () => getOccupancy(bookings, addDays(today, -30), today),
    [bookings, today]
  );

  const trailing90Occupancy = useMemo(
    () => getOccupancy(bookings, addDays(today, -90), today),
    [bookings, today]
  );

  const overallStats = useMemo(() => {
    const paid = activeBookings;
    const totalNights = paid.reduce((s, b) => s + b.num_nights, 0);
    const grossRevenue = paid.reduce((s, b) => s + b.gross_amount, 0);
    const netRevenue = paid.reduce((s, b) => s + b.net_revenue, 0);
    const totalFees = paid.reduce((s, b) => s + b.ota_fee_amount + b.payment_fee_amount, 0);
    const addonRevenue = paid.reduce((s, b) => s + b.addon_revenue, 0);
    const adr = totalNights > 0 ? grossRevenue / totalNights : 0;
    const revpar = currentMonthOccupancy > 0 ? adr * (currentMonthOccupancy / 100) : 0;
    const avgStay = paid.length > 0 ? totalNights / paid.length : 0;

    return {
      totalBookings: paid.length,
      occupancyRate: currentMonthOccupancy,
      adr,
      revpar,
      grossRevenue,
      netRevenue,
      totalFees,
      avgLengthOfStay: avgStay,
      totalNights,
      addonRevenue,
    };
  }, [activeBookings, currentMonthOccupancy]);

  const channelMetrics = useMemo((): ChannelMetrics[] => {
    const sources = [...new Set(bookings.map((b) => b.source))] as BookingSource[];
    const { start: mStart, end: mEnd } = getMonthBounds(0);
    const daysInMonth = diffDays(mStart, mEnd);

    return sources
      .filter((s) => s !== 'maintenance')
      .map((source) => {
        const src = activeBookings.filter((b) => b.source === source);
        const nights = src.reduce((s, b) => s + b.num_nights, 0);
        const gross = src.reduce((s, b) => s + b.gross_amount, 0);
        const net = src.reduce((s, b) => s + b.net_revenue, 0);
        const fees = src.reduce((s, b) => s + b.ota_fee_amount + b.payment_fee_amount, 0);
        const adr = nights > 0 ? gross / nights : 0;
        const occ = daysInMonth > 0 ? (nights / daysInMonth) * 100 : 0;
        return {
          source,
          bookings: src.length,
          nights,
          occupancy: Math.min(100, occ),
          grossRevenue: gross,
          netRevenue: net,
          adr,
          totalFees: fees,
        };
      })
      .sort((a, b) => b.grossRevenue - a.grossRevenue);
  }, [activeBookings]);

  const monthlyRevenue = useMemo(() => {
    const map = new Map<string, { gross: number; net: number; nights: number }>();
    activeBookings.forEach((b) => {
      const key = b.check_in.substring(0, 7);
      const existing = map.get(key) || { gross: 0, net: 0, nights: 0 };
      map.set(key, {
        gross: existing.gross + b.gross_amount,
        net: existing.net + b.net_revenue,
        nights: existing.nights + b.num_nights,
      });
    });
    return Array.from(map.entries())
      .map(([month, data]) => ({ month, ...data }))
      .sort((a, b) => a.month.localeCompare(b.month));
  }, [activeBookings]);

  const gapNights = useMemo(() => {
    const upcoming = bookings
      .filter((b) => b.status !== 'cancelled' && b.check_in >= today)
      .sort((a, b) => a.check_in.localeCompare(b.check_in));

    const gaps: Array<{ start: string; end: string; days: number; prevGuest: string; nextGuest: string }> = [];
    for (let i = 0; i < upcoming.length - 1; i++) {
      const curr = upcoming[i];
      const next = upcoming[i + 1];
      const gapDays = diffDays(curr.check_out, next.check_in);
      if (gapDays > 0 && gapDays <= 5) {
        gaps.push({
          start: curr.check_out,
          end: next.check_in,
          days: gapDays,
          prevGuest: curr.guest_name,
          nextGuest: next.guest_name,
        });
      }
    }
    return gaps;
  }, [bookings, today]);

  const alerts = useMemo((): Alert[] => {
    const result: Alert[] = [];

    bookings.forEach((b) => {
      if (b.status === 'cancelled' || b.status === 'blocked') return;

      if (b.payment_status === 'pending' && b.check_in <= addDays(today, 7)) {
        result.push({
          id: `pay-${b.id}`,
          type: 'error',
          category: 'Payment',
          message: `${b.guest_name} — payment pending, check-in ${b.check_in}`,
          bookingId: b.id,
          guestName: b.guest_name,
        });
      }

      if (b.payment_status === 'overdue') {
        result.push({
          id: `overdue-${b.id}`,
          type: 'error',
          category: 'Overdue',
          message: `${b.guest_name} — balance overdue ($${b.balance_remaining.toFixed(0)})`,
          bookingId: b.id,
          guestName: b.guest_name,
        });
      }

      if (!b.guest_email && !b.guest_phone && b.source === 'direct') {
        result.push({
          id: `contact-${b.id}`,
          type: 'warning',
          category: 'Missing Info',
          message: `${b.guest_name} — no contact details on file`,
          bookingId: b.id,
          guestName: b.guest_name,
        });
      }

      if (b.nightly_rate > 0 && b.nightly_rate < 150 && b.source !== 'owner' && b.source !== 'maintenance') {
        result.push({
          id: `rate-${b.id}`,
          type: 'warning',
          category: 'Low Rate',
          message: `${b.guest_name} — unusually low rate ($${b.nightly_rate}/night)`,
          bookingId: b.id,
          guestName: b.guest_name,
        });
      }

      if (b.payment_status === 'partial' && b.check_in <= addDays(today, 14)) {
        result.push({
          id: `partial-${b.id}`,
          type: 'warning',
          category: 'Balance Due',
          message: `${b.guest_name} — $${b.balance_remaining.toFixed(0)} balance due, arrives ${b.check_in}`,
          bookingId: b.id,
          guestName: b.guest_name,
        });
      }
    });

    gapNights.forEach((gap, i) => {
      result.push({
        id: `gap-${i}`,
        type: 'info',
        category: 'Gap Night',
        message: `${gap.days}-night gap: ${gap.start} → ${gap.end} (between ${gap.prevGuest} & ${gap.nextGuest})`,
      });
    });

    const nextVacantPeriod = (() => {
      const upcomingConfirmed = bookings
        .filter((b) => b.status !== 'cancelled' && b.check_in >= today)
        .sort((a, b) => a.check_in.localeCompare(b.check_in));
      if (upcomingConfirmed.length === 0) return 30;
      const daysUntilNext = diffDays(today, upcomingConfirmed[0].check_in);
      return daysUntilNext;
    })();

    if (nextVacantPeriod >= 14) {
      result.push({
        id: 'vacant-period',
        type: 'warning',
        category: 'Vacancy',
        message: `No bookings for ${nextVacantPeriod} days — consider promotions or last-minute offers`,
      });
    }

    return result;
  }, [bookings, gapNights, today]);

  const upcomingArrivals = useMemo(
    () =>
      bookings
        .filter(
          (b) =>
            b.status !== 'cancelled' &&
            b.check_in >= today &&
            b.check_in <= addDays(today, 7)
        )
        .sort((a, b) => a.check_in.localeCompare(b.check_in)),
    [bookings, today]
  );

  const upcomingDepartures = useMemo(
    () =>
      bookings
        .filter(
          (b) =>
            b.status !== 'cancelled' &&
            b.check_out >= today &&
            b.check_out <= addDays(today, 7)
        )
        .sort((a, b) => a.check_out.localeCompare(b.check_out)),
    [bookings, today]
  );

  const currentGuest = useMemo(
    () =>
      bookings.find(
        (b) => b.status !== 'cancelled' && b.check_in <= today && b.check_out > today
      ) || null,
    [bookings, today]
  );

  const leadTimeDistribution = useMemo((): LeadTimeBucket[] => {
    const buckets = [
      { label: '0-7 days', min: 0, max: 7, count: 0 },
      { label: '8-14 days', min: 8, max: 14, count: 0 },
      { label: '15-30 days', min: 15, max: 30, count: 0 },
      { label: '31-60 days', min: 31, max: 60, count: 0 },
      { label: '60+ days', min: 61, max: 9999, count: 0 },
    ];
    activeBookings.forEach((b) => {
      if (!b.created_at) return;
      const created = b.created_at.split('T')[0];
      const lead = diffDays(created, b.check_in);
      if (lead < 0) return;
      const bucket = buckets.find((bk) => lead >= bk.min && lead <= bk.max);
      if (bucket) bucket.count++;
    });
    const total = buckets.reduce((s, b) => s + b.count, 0);
    return buckets.map((b) => ({
      label: b.label,
      count: b.count,
      percent: total > 0 ? (b.count / total) * 100 : 0,
    }));
  }, [activeBookings]);

  const losDistribution = useMemo((): LOSBucket[] => {
    const buckets = [
      { label: '1-2', range: '1-2 nights', min: 1, max: 2, count: 0, totalRate: 0 },
      { label: '3-4', range: '3-4 nights', min: 3, max: 4, count: 0, totalRate: 0 },
      { label: '5-7', range: '5-7 nights', min: 5, max: 7, count: 0, totalRate: 0 },
      { label: '8-14', range: '8-14 nights', min: 8, max: 14, count: 0, totalRate: 0 },
      { label: '15+', range: '15+ nights', min: 15, max: 9999, count: 0, totalRate: 0 },
    ];
    activeBookings.forEach((b) => {
      const bucket = buckets.find((bk) => b.num_nights >= bk.min && b.num_nights <= bk.max);
      if (bucket) {
        bucket.count++;
        bucket.totalRate += b.nightly_rate;
      }
    });
    const total = buckets.reduce((s, b) => s + b.count, 0);
    return buckets.map((b) => ({
      label: b.label,
      range: b.range,
      count: b.count,
      percent: total > 0 ? (b.count / total) * 100 : 0,
      avgRate: b.count > 0 ? b.totalRate / b.count : 0,
    }));
  }, [activeBookings]);

  const dayOfWeekOccupancy = useMemo((): DayOfWeekOccupancy[] => {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const shortDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const counts = new Array(7).fill(0);
    const totals = new Array(7).fill(0);
    const start = addDays(today, -90);
    for (let i = 0; i < 90; i++) {
      const d = addDays(start, i);
      const dow = new Date(d + 'T00:00:00').getDay();
      totals[dow]++;
      const occupied = bookings.some(
        (b) => b.status !== 'cancelled' && b.source !== 'maintenance' && b.check_in <= d && b.check_out > d
      );
      if (occupied) counts[dow]++;
    }
    return days.map((day, i) => ({
      day,
      shortDay: shortDays[i],
      occupancy: totals[i] > 0 ? (counts[i] / totals[i]) * 100 : 0,
    }));
  }, [bookings, today]);

  const nationalityBreakdown = useMemo((): NationalityBreakdown[] => {
    const map = new Map<string, { count: number; revenue: number }>();
    activeBookings.forEach((b) => {
      const nat = b.guest_nationality?.trim() || 'Unknown';
      const existing = map.get(nat) || { count: 0, revenue: 0 };
      map.set(nat, { count: existing.count + 1, revenue: existing.revenue + b.gross_amount });
    });
    const total = activeBookings.length;
    return Array.from(map.entries())
      .map(([nationality, data]) => ({
        nationality,
        count: data.count,
        percent: total > 0 ? (data.count / total) * 100 : 0,
        revenue: data.revenue,
      }))
      .sort((a, b) => b.count - a.count);
  }, [activeBookings]);

  const repeatGuestRate = useMemo(() => {
    const repeatCount = activeBookings.filter((b) => b.source === 'repeat_guest').length;
    return activeBookings.length > 0 ? (repeatCount / activeBookings.length) * 100 : 0;
  }, [activeBookings]);

  const monthlyRevenueByChannel = useMemo((): MonthlyRevenueByChannel[] => {
    const map = new Map<string, Record<string, number>>();
    activeBookings.forEach((b) => {
      const key = b.check_in.substring(0, 7);
      const existing = map.get(key) || {};
      existing[b.source] = (existing[b.source] || 0) + b.net_revenue;
      existing['_total'] = (existing['_total'] || 0) + b.net_revenue;
      map.set(key, existing);
    });
    const sources = [...new Set(activeBookings.map((b) => b.source))];
    return Array.from(map.entries())
      .map(([month, data]) => {
        const label = new Date(month + '-01T00:00:00').toLocaleDateString('en-US', { month: 'short' });
        const entry: MonthlyRevenueByChannel = { month, label };
        sources.forEach((s) => {
          entry[s] = data[s] || 0;
        });
        entry['total'] = data['_total'] || 0;
        return entry;
      })
      .sort((a, b) => (a.month as string).localeCompare(b.month as string))
      .slice(-8);
  }, [activeBookings]);

  const forwardOccupancy = useMemo((): ForwardOccupancy[] => {
    const periods = [
      { period: 'Next 30 days', days: 30 },
      { period: 'Next 60 days', days: 60 },
      { period: 'Next 90 days', days: 90 },
    ];
    return periods.map(({ period, days }) => {
      let booked = 0;
      for (let i = 0; i < days; i++) {
        const d = addDays(today, i);
        const isOccupied = bookings.some(
          (b) => b.status !== 'cancelled' && b.source !== 'maintenance' && b.check_in <= d && b.check_out > d
        );
        if (isOccupied) booked++;
      }
      return { period, days, bookedDays: booked, occupancy: (booked / days) * 100 };
    });
  }, [bookings, today]);

  const momDeltas = useMemo(() => {
    const prevMonth = getMonthBounds(-1);
    const prev = bookings.filter(
      (b) => b.status !== 'cancelled' && b.source !== 'maintenance' && b.source !== 'owner'
        && b.check_in >= prevMonth.start && b.check_in < prevMonth.end
    );
    const curr = bookings.filter(
      (b) => b.status !== 'cancelled' && b.source !== 'maintenance' && b.source !== 'owner'
        && b.check_in >= currentMonth.start && b.check_in < currentMonth.end
    );
    const prevRev = prev.reduce((s, b) => s + b.net_revenue, 0);
    const currRev = curr.reduce((s, b) => s + b.net_revenue, 0);
    const prevNights = prev.reduce((s, b) => s + b.num_nights, 0);
    const currNights = curr.reduce((s, b) => s + b.num_nights, 0);
    const prevAdr = prevNights > 0 ? prev.reduce((s, b) => s + b.gross_amount, 0) / prevNights : 0;
    const currAdr = currNights > 0 ? curr.reduce((s, b) => s + b.gross_amount, 0) / currNights : 0;
    const prevOcc = getOccupancy(bookings, prevMonth.start, prevMonth.end);

    return {
      revenueDelta: prevRev > 0 ? ((currRev - prevRev) / prevRev) * 100 : 0,
      bookingsDelta: prev.length > 0 ? ((curr.length - prev.length) / prev.length) * 100 : 0,
      adrDelta: prevAdr > 0 ? ((currAdr - prevAdr) / prevAdr) * 100 : 0,
      occupancyDelta: currentMonthOccupancy - prevOcc,
      prevMonthRevenue: prevRev,
      prevMonthOccupancy: prevOcc,
    };
  }, [bookings, currentMonth, currentMonthOccupancy]);

  const pipelineSummary = useMemo(() => {
    const nonCancelled = bookings.filter((b) => b.status !== 'cancelled' && b.source !== 'maintenance');
    return {
      pending: nonCancelled.filter((b) => b.status === 'pending').length,
      confirmed: nonCancelled.filter((b) => b.status === 'confirmed' && b.check_in > today).length,
      inHouse: nonCancelled.filter((b) => b.check_in <= today && b.check_out > today).length,
      completed: nonCancelled.filter((b) => b.status === 'completed' || b.check_out <= today).length,
    };
  }, [bookings, today]);

  const channelSourcesForChart = useMemo(() => {
    return [...new Set(activeBookings.map((b) => b.source))].map((s) => ({
      source: s,
      color: CALENDAR_COLORS[s] || '#a1a1aa',
      label: SOURCE_CONFIG[s]?.label || s,
    }));
  }, [activeBookings]);

  const monthlyOccupancy = useMemo(() => {
    const result: { month: string; label: string; occupancy: number }[] = [];
    for (let i = 11; i >= 0; i--) {
      const bounds = getMonthBounds(-i);
      const label = new Date(bounds.start + 'T00:00:00').toLocaleDateString('en-US', { month: 'short' });
      const occ = getOccupancy(bookings, bounds.start, bounds.end);
      result.push({ month: bounds.start.substring(0, 7), label, occupancy: occ });
    }
    return result;
  }, [bookings]);

  return {
    overallStats,
    channelMetrics,
    monthlyRevenue,
    gapNights,
    alerts,
    upcomingArrivals,
    upcomingDepartures,
    currentGuest,
    currentMonthOccupancy,
    nextMonthOccupancy,
    trailing30Occupancy,
    trailing90Occupancy,
    leadTimeDistribution,
    losDistribution,
    dayOfWeekOccupancy,
    nationalityBreakdown,
    repeatGuestRate,
    monthlyRevenueByChannel,
    forwardOccupancy,
    momDeltas,
    pipelineSummary,
    channelSourcesForChart,
    monthlyOccupancy,
  };
}
