import { ArrowRight, BarChart3, Calendar } from 'lucide-react';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-stone-50 via-white to-amber-50 flex items-center justify-center px-5 py-12">
      <div className="w-full max-w-md">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-stone-900 mb-3 leading-tight">Villa Serenity</h1>
          <p className="text-stone-500 text-lg">Bali Luxury Retreat Management</p>
        </div>

        <div className="space-y-4">
          <a
            href="/booking"
            className="block group"
          >
            <div className="relative bg-white rounded-2xl border-2 border-stone-200 overflow-hidden p-6 transition-all duration-300 hover:border-amber-400 hover:shadow-lg hover:shadow-amber-100">
              <div className="absolute -right-8 -top-8 w-32 h-32 bg-amber-500/5 rounded-full group-hover:bg-amber-500/10 transition-colors duration-300" />
              <div className="relative">
                <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center mb-4 group-hover:bg-amber-200 transition-colors">
                  <Calendar size={24} className="text-amber-600" />
                </div>
                <h2 className="text-xl font-bold text-stone-900 mb-2">Guest Booking</h2>
                <p className="text-sm text-stone-500 mb-4 leading-relaxed">
                  Allow guests to check availability, select dates, add extras, and pay securely online.
                </p>
                <div className="flex items-center gap-2 text-amber-600 font-semibold text-sm group-hover:gap-3 transition-all">
                  <span>Open Booking Page</span>
                  <ArrowRight size={16} />
                </div>
              </div>
            </div>
          </a>

          <a
            href="/admin"
            className="block group"
          >
            <div className="relative bg-white rounded-2xl border-2 border-stone-200 overflow-hidden p-6 transition-all duration-300 hover:border-emerald-400 hover:shadow-lg hover:shadow-emerald-100">
              <div className="absolute -right-8 -top-8 w-32 h-32 bg-emerald-500/5 rounded-full group-hover:bg-emerald-500/10 transition-colors duration-300" />
              <div className="relative">
                <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center mb-4 group-hover:bg-emerald-200 transition-colors">
                  <BarChart3 size={24} className="text-emerald-600" />
                </div>
                <h2 className="text-xl font-bold text-stone-900 mb-2">Admin Dashboard</h2>
                <p className="text-sm text-stone-500 mb-4 leading-relaxed">
                  View bookings, manage dates, track revenue, expenses, occupancy, and property settings.
                </p>
                <div className="flex items-center gap-2 text-emerald-600 font-semibold text-sm group-hover:gap-3 transition-all">
                  <span>Open Dashboard</span>
                  <ArrowRight size={16} />
                </div>
              </div>
            </div>
          </a>
        </div>

        <div className="mt-12 pt-8 border-t border-stone-200 text-center">
          <p className="text-xs text-stone-400 mb-2">Villa Serenity Management Platform</p>
          <p className="text-xs text-stone-400">Canggu, Bali, Indonesia</p>
        </div>
      </div>
    </div>
  );
}
