import { useState } from 'react';
import { Booking } from '../../lib/types';
import { useMetrics } from '../../hooks/useMetrics';
import BookingAnalytics from './BookingAnalytics';
import OccupancyAnalytics from './OccupancyAnalytics';

interface Props {
  bookings: Booking[];
}

type AnalyticsTab = 'bookings' | 'occupancy';

export default function AnalyticsView({ bookings }: Props) {
  const [tab, setTab] = useState<AnalyticsTab>('bookings');

  const {
    leadTimeDistribution,
    losDistribution,
    nationalityBreakdown,
    repeatGuestRate,
    overallStats,
    dayOfWeekOccupancy,
    monthlyOccupancy,
    forwardOccupancy,
    currentMonthOccupancy,
    trailing30Occupancy,
    trailing90Occupancy,
  } = useMetrics(bookings);

  const tabs: { id: AnalyticsTab; label: string }[] = [
    { id: 'bookings', label: 'Booking Insights' },
    { id: 'occupancy', label: 'Occupancy' },
  ];

  return (
    <div className="space-y-4 pb-2">
      <div className="px-4">
        <div className="flex gap-1 bg-sand-100 rounded-xl p-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all duration-200 ${
                tab === t.id
                  ? 'bg-white text-sand-900 shadow-sm'
                  : 'text-sand-500 hover:text-sand-700'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'bookings' && (
        <BookingAnalytics
          leadTimeDistribution={leadTimeDistribution}
          losDistribution={losDistribution}
          nationalityBreakdown={nationalityBreakdown}
          repeatGuestRate={repeatGuestRate}
          totalBookings={overallStats.totalBookings}
        />
      )}

      {tab === 'occupancy' && (
        <OccupancyAnalytics
          dayOfWeekOccupancy={dayOfWeekOccupancy}
          monthlyOccupancy={monthlyOccupancy}
          forwardOccupancy={forwardOccupancy}
          currentMonthOccupancy={currentMonthOccupancy}
          trailing30Occupancy={trailing30Occupancy}
          trailing90Occupancy={trailing90Occupancy}
        />
      )}
    </div>
  );
}
