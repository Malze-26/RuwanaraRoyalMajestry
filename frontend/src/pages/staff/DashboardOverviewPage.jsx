import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BedDouble,
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
  Clock3,
  DoorOpen,
  MessageSquare,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { reportApi, extractApiError } from '../../api/reportApi';
import { useAuth } from '../../hooks/useAuth';
import { hasStaffPermission } from '../../routes/RoleGuard';
import {
  STATUS_BADGE_MAP,
  formatCurrencyLkr,
  formatDateShort,
  formatTimeShort,
} from '../../utils/dashboardFormat';

function KpiCard({ title, value, subtitle, icon: Icon, accentClass = 'bg-stone-900 text-white' }) {
  return (
    <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-stone-500">{title}</p>
          <p className="mt-1.5 text-2xl font-bold text-stone-900">{value}</p>
          {subtitle && <p className="mt-1 text-xs text-stone-500">{subtitle}</p>}
        </div>
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${accentClass}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}

function StatusPill({ status }) {
  const cls = STATUS_BADGE_MAP[status] || 'bg-stone-100 text-stone-700 border-stone-200';
  return (
    <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cls}`}>
      {status}
    </span>
  );
}

export default function DashboardOverviewPage() {
  const { user } = useAuth();
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [bookingTab, setBookingTab] = useState('PENDING');

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await reportApi.getOverview();
      setOverview(res.data?.data || null);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load dashboard overview.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const kpis = overview?.kpis || {};
  const bookingList =
    bookingTab === 'PENDING'
      ? overview?.pendingRoomBookings || []
      : overview?.confirmedRoomBookings || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Staff Dashboard Overview</h1>
          <p className="text-sm text-stone-500">
            Daily operations snapshot {overview?.date ? `for ${overview.date}` : ''}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {hasStaffPermission(user, 'viewReports') && (
            <Link
              to="/staff/reports"
              className="rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
            >
              View Reports
            </Link>
          )}
          <button
            type="button"
            onClick={loadOverview}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-royal-700 px-3.5 py-2 text-sm font-medium text-white hover:bg-royal-800 disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading && !overview ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-28 animate-pulse rounded-xl border border-stone-200 bg-white" />
          ))}
        </div>
      ) : (
        <>
          {/* KPI Grid */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              title="Pending Room Bookings"
              value={kpis.pendingRoomBookings ?? 0}
              subtitle="Waiting for the guest's payment"
              icon={Clock3}
              accentClass="bg-amber-100 text-amber-800"
            />
            <KpiCard
              title="Confirmed Room Bookings"
              value={kpis.confirmedRoomBookings ?? 0}
              subtitle={`${kpis.checkedInBookings ?? 0} currently checked in`}
              icon={CheckCircle2}
              accentClass="bg-emerald-100 text-emerald-800"
            />
            <KpiCard
              title="Today's Check-Ins / Outs"
              value={`${kpis.todayCheckInsCount ?? 0} / ${kpis.todayCheckOutsCount ?? 0}`}
              subtitle="Arrivals / departures today"
              icon={DoorOpen}
              accentClass="bg-sky-100 text-sky-800"
            />
            <KpiCard
              title="Upcoming Hall Events"
              value={kpis.upcomingHallEventsCount ?? 0}
              subtitle={`${kpis.pendingHallReservations ?? 0} pending hall requests`}
              icon={Sparkles}
              accentClass="bg-purple-100 text-purple-800"
            />
          </div>

          {/* Room Inventory & CRM Strip */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {['AVAILABLE', 'OCCUPIED', 'MAINTENANCE', 'INACTIVE'].map((status) => (
              <div
                key={status}
                className="flex items-center justify-between rounded-xl border border-stone-200 bg-white px-4 py-3"
              >
                <div className="flex items-center gap-2">
                  <BedDouble className="h-4 w-4 text-stone-400" />
                  <span className="text-xs font-medium text-stone-600">{status}</span>
                </div>
                <span className="text-lg font-bold text-stone-900">
                  {overview?.roomStatusCounts?.[status] ?? 0}
                </span>
              </div>
            ))}
            <div className="flex items-center justify-between rounded-xl border border-stone-200 bg-white px-4 py-3">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-stone-400" />
                <span className="text-xs font-medium text-stone-600">Open Enquiries / Complaints</span>
              </div>
              <span className="text-lg font-bold text-stone-900">
                {(kpis.openEnquiries ?? 0) + (kpis.openComplaints ?? 0)}
              </span>
            </div>
          </div>

          {/* Today's Check-ins & Check-outs */}
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-xl border border-stone-200 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-stone-200 px-5 py-3.5">
                <div className="flex items-center gap-2">
                  <CalendarCheck className="h-4 w-4 text-emerald-700" />
                  <h2 className="text-base font-semibold text-stone-900">Today&apos;s Check-Ins</h2>
                </div>
                <Link to="/staff/room-bookings" className="text-xs font-medium text-royal-700 hover:underline">
                  Manage Bookings
                </Link>
              </div>
              <div className="divide-y divide-stone-100">
                {(overview?.todayCheckIns || []).length === 0 ? (
                  <p className="p-5 text-sm text-stone-500">No room check-ins scheduled for today.</p>
                ) : (
                  overview.todayCheckIns.map((b) => (
                    <div key={b.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                      <div>
                        <p className="font-medium text-stone-900">
                          {b.customer?.firstName} {b.customer?.lastName}
                        </p>
                        <p className="text-xs text-stone-500">
                          Ref {b.bookingReference} · Room {b.room?.roomNumber} ({b.room?.title})
                        </p>
                      </div>
                      <StatusPill status={b.status} />
                    </div>
                  ))
                )}
              </div>
            </section>

            <section className="rounded-xl border border-stone-200 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-stone-200 px-5 py-3.5">
                <div className="flex items-center gap-2">
                  <CalendarClock className="h-4 w-4 text-sky-700" />
                  <h2 className="text-base font-semibold text-stone-900">Today&apos;s Check-Outs</h2>
                </div>
                <Link to="/staff/room-bookings" className="text-xs font-medium text-royal-700 hover:underline">
                  Manage Bookings
                </Link>
              </div>
              <div className="divide-y divide-stone-100">
                {(overview?.todayCheckOuts || []).length === 0 ? (
                  <p className="p-5 text-sm text-stone-500">No room check-outs scheduled for today.</p>
                ) : (
                  overview.todayCheckOuts.map((b) => (
                    <div key={b.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                      <div>
                        <p className="font-medium text-stone-900">
                          {b.customer?.firstName} {b.customer?.lastName}
                        </p>
                        <p className="text-xs text-stone-500">
                          Ref {b.bookingReference} · Room {b.room?.roomNumber} ({b.room?.title})
                        </p>
                      </div>
                      <StatusPill status={b.status} />
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>

          {/* Pending & Confirmed Room Bookings */}
          <section className="rounded-xl border border-stone-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-stone-900">Room Bookings</h2>
                <div className="ml-2 inline-flex rounded-lg bg-stone-100 p-0.5 text-xs font-medium">
                  <button
                    type="button"
                    onClick={() => setBookingTab('PENDING')}
                    className={`rounded-md px-3 py-1 transition ${
                      bookingTab === 'PENDING' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600'
                    }`}
                  >
                    Pending ({overview?.pendingRoomBookings?.length ?? 0})
                  </button>
                  <button
                    type="button"
                    onClick={() => setBookingTab('CONFIRMED')}
                    className={`rounded-md px-3 py-1 transition ${
                      bookingTab === 'CONFIRMED' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600'
                    }`}
                  >
                    Confirmed ({overview?.confirmedRoomBookings?.length ?? 0})
                  </button>
                </div>
              </div>
              <Link to="/staff/room-bookings" className="text-xs font-medium text-royal-700 hover:underline">
                Open Full Booking Manager
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-stone-50 text-xs uppercase text-stone-500">
                  <tr>
                    <th className="px-5 py-3 font-medium">Reference</th>
                    <th className="px-5 py-3 font-medium">Guest</th>
                    <th className="px-5 py-3 font-medium">Room</th>
                    <th className="px-5 py-3 font-medium">Dates</th>
                    <th className="px-5 py-3 font-medium">Total</th>
                    <th className="px-5 py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {bookingList.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-6 text-center text-stone-500">
                        No {bookingTab.toLowerCase()} room bookings found.
                      </td>
                    </tr>
                  ) : (
                    bookingList.map((b) => (
                      <tr key={b.id} className="hover:bg-stone-50">
                        <td className="px-5 py-3 font-mono text-xs font-semibold text-stone-800">
                          {b.bookingReference}
                        </td>
                        <td className="px-5 py-3">
                          <p className="font-medium text-stone-900">
                            {b.customer?.firstName} {b.customer?.lastName}
                          </p>
                          <p className="text-xs text-stone-500">{b.customer?.phone}</p>
                        </td>
                        <td className="px-5 py-3 text-stone-700">
                          #{b.room?.roomNumber} · {b.room?.title}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3 text-stone-600">
                          {formatDateShort(b.checkInDate)} → {formatDateShort(b.checkOutDate)}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3 font-medium text-stone-900">
                          {formatCurrencyLkr(b.totalPrice)}
                        </td>
                        <td className="px-5 py-3">
                          <StatusPill status={b.status} />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Upcoming Hall Events & Pending Hall Requests */}
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-xl border border-stone-200 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-stone-200 px-5 py-3.5">
                <h2 className="text-base font-semibold text-stone-900">Upcoming Confirmed Events</h2>
                <Link to="/staff/hall-reservations" className="text-xs font-medium text-royal-700 hover:underline">
                  Manage Events
                </Link>
              </div>
              <div className="divide-y divide-stone-100">
                {(overview?.upcomingHallEvents || []).length === 0 ? (
                  <p className="p-5 text-sm text-stone-500">No upcoming confirmed hall events.</p>
                ) : (
                  overview.upcomingHallEvents.map((ev) => (
                    <div key={ev.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                      <div>
                        <p className="font-medium text-stone-900">
                          {ev.eventType} · {ev.hall?.name}
                        </p>
                        <p className="text-xs text-stone-500">
                          {formatDateShort(ev.eventDate)} ({formatTimeShort(ev.startTime)}–{formatTimeShort(ev.endTime)}) ·{' '}
                          {ev.customer?.firstName} {ev.customer?.lastName} ({ev.guestCount} guests)
                        </p>
                      </div>
                      <StatusPill status={ev.status} />
                    </div>
                  ))
                )}
              </div>
            </section>

            <section className="rounded-xl border border-stone-200 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-stone-200 px-5 py-3.5">
                <h2 className="text-base font-semibold text-stone-900">Pending Hall Reservation Requests</h2>
                <Link to="/staff/hall-reservations" className="text-xs font-medium text-royal-700 hover:underline">
                  Review Requests
                </Link>
              </div>
              <div className="divide-y divide-stone-100">
                {(overview?.pendingHallReservations || []).length === 0 ? (
                  <p className="p-5 text-sm text-stone-500">No pending hall reservation requests.</p>
                ) : (
                  overview.pendingHallReservations.map((ev) => (
                    <div key={ev.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                      <div>
                        <p className="font-medium text-stone-900">
                          {ev.reservationReference} · {ev.hall?.name}
                        </p>
                        <p className="text-xs text-stone-500">
                          {ev.eventType} on {formatDateShort(ev.eventDate)} · {ev.customer?.firstName}{' '}
                          {ev.customer?.lastName}
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-stone-800">
                        {formatCurrencyLkr(ev.totalPrice)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
