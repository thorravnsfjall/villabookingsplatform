import { useState } from 'react';
import { useBookings } from './hooks/useBookings';
import { useMetrics } from './hooks/useMetrics';
import { Booking, BookingFormData, ViewType, AddonType } from './lib/types';
import TopBar from './components/nav/TopBar';
import BottomNav from './components/nav/BottomNav';
import Dashboard from './components/dashboard/Dashboard';
import CalendarView from './components/calendar/CalendarView';
import BookingList from './components/bookings/BookingList';
import BookingDetail from './components/bookings/BookingDetail';
import BookingForm from './components/bookings/BookingForm';
import RevenueView from './components/revenue/RevenueView';
import AlertsView from './components/alerts/AlertsView';
import AnalyticsView from './components/analytics/AnalyticsView';
import IncomeStatementView from './components/pnl/IncomeStatementView';
import InstagramView from './components/instagram/InstagramView';
import { RefreshCw } from 'lucide-react';

export default function AdminApp() {
  const { bookings, loading, error, refetch, createBooking, updateBooking, deleteBooking, addAddon } = useBookings();
  const { alerts } = useMetrics(bookings);

  const [view, setView] = useState<ViewType>('dashboard');
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null);
  const [showDetail, setShowDetail] = useState(false);
  const [showForm, setShowForm] = useState(false);

  function openBookingDetail(b: Booking) {
    setSelectedBooking(b);
    setShowDetail(true);
  }

  function openNewBooking() {
    setEditingBooking(null);
    setShowForm(true);
  }

  function openEditBooking(b: Booking) {
    setEditingBooking(b);
    setShowDetail(false);
    setShowForm(true);
  }

  async function handleSave(data: BookingFormData) {
    if (editingBooking) {
      await updateBooking(editingBooking.id, data);
    } else {
      await createBooking(data);
    }
    setShowForm(false);
    setEditingBooking(null);
  }

  async function handleDelete() {
    if (!selectedBooking) return;
    await deleteBooking(selectedBooking.id);
    setShowDetail(false);
    setSelectedBooking(null);
  }

  async function handleAddAddon(type: AddonType, description: string, amount: number) {
    if (!selectedBooking) return;
    await addAddon(selectedBooking.id, { type, description, amount });
    const updated = bookings.find((b) => b.id === selectedBooking.id);
    if (updated) setSelectedBooking({ ...updated });
  }

  const alertCount = alerts.filter((a) => a.type === 'error' || a.type === 'warning').length;

  if (loading) {
    return (
      <div className="min-h-screen bg-sand-50 flex flex-col items-center justify-center gap-4">
        <div className="w-10 h-10 rounded-full border-2 border-sand-400 border-t-transparent animate-spin" />
        <p className="text-sand-400 text-sm">Loading bookings...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-sand-50 flex flex-col items-center justify-center gap-4 px-6">
        <div className="w-12 h-12 rounded-2xl bg-red-50 border border-red-200 flex items-center justify-center">
          <span className="text-red-500 text-xl font-bold">!</span>
        </div>
        <p className="text-sand-900 font-semibold text-center">Failed to load bookings</p>
        <p className="text-sand-500 text-sm text-center">{error}</p>
        <button
          onClick={refetch}
          className="mt-2 px-4 py-2 bg-sand-800 text-white rounded-xl text-sm font-semibold flex items-center gap-2 hover:bg-sand-900 transition-colors"
        >
          <RefreshCw size={14} />
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-sand-50 text-sand-900">
      <TopBar
        currentView={view}
        onAddBooking={openNewBooking}
        onRefresh={refetch}
        loading={loading}
      />

      <main className="w-full max-w-7xl mx-auto pt-4 pb-24 px-4 lg:px-8">
        {view === 'dashboard' && (
          <Dashboard
            bookings={bookings}
            onViewBooking={openBookingDetail}
            onViewAlerts={() => setView('alerts')}
          />
        )}
        {view === 'calendar' && (
          <CalendarView
            bookings={bookings}
            onViewBooking={openBookingDetail}
          />
        )}
        {view === 'bookings' && (
          <BookingList
            bookings={bookings}
            onViewBooking={openBookingDetail}
          />
        )}
        {view === 'revenue' && (
          <RevenueView bookings={bookings} />
        )}
        {view === 'pnl' && (
          <IncomeStatementView bookings={bookings} />
        )}
        {view === 'analytics' && (
          <AnalyticsView bookings={bookings} />
        )}
        {view === 'alerts' && (
          <AlertsView
            bookings={bookings}
            onViewBooking={openBookingDetail}
          />
        )}
        {view === 'instagram' && (
          <InstagramView />
        )}
      </main>

      <BottomNav
        current={view}
        onChange={setView}
        alertCount={alertCount}
      />

      {showDetail && selectedBooking && (
        <BookingDetail
          booking={selectedBooking}
          onClose={() => { setShowDetail(false); setSelectedBooking(null); }}
          onEdit={() => openEditBooking(selectedBooking)}
          onDelete={handleDelete}
          onAddAddon={handleAddAddon}
        />
      )}

      {showForm && (
        <BookingForm
          booking={editingBooking}
          onClose={() => { setShowForm(false); setEditingBooking(null); }}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
