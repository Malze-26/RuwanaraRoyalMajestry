import { useCallback, useEffect, useState } from 'react';
import { BarChart3, Download, FileDown, Filter, RotateCcw } from 'lucide-react';
import { reportApi, extractApiError } from '../../api/reportApi';
import { formatCurrencyLkr } from '../../utils/dashboardFormat';
import { downloadBusinessReportPdf } from '../../utils/pdfReport';
import DonutChart from '../../components/dashboard/DonutChart';

const BOOKING_STATUS_COLORS = {
  PENDING: '#d97706',
  CONFIRMED: '#059669',
  CHECKED_IN: '#0284c7',
  CHECKED_OUT: '#57534e',
  REJECTED: '#e11d48',
  CANCELLED: '#a8a29e',
};

const HALL_TYPE_COLORS = {
  WEDDING: '#123D35',
  CONFERENCE: '#0284c7',
  BANQUET: '#C5A46D',
  MULTI_PURPOSE: '#7c3aed',
};

const METHOD_COLORS = {
  CASH: '#059669',
  CARD: '#123D35',
  BANK_TRANSFER: '#C5A46D',
  ONLINE: '#0284c7',
};

const TYPE_COLORS = {
  DEPOSIT: '#C5A46D',
  PARTIAL: '#0284c7',
  FULL: '#059669',
  REFUND: '#e11d48',
};

const TABS = [
  { id: 'bookings', label: 'Bookings' },
  { id: 'occupancy', label: 'Occupancy' },
  { id: 'revenue', label: 'Revenue' },
  { id: 'reservations', label: 'Hall Reservations' },
  { id: 'customers', label: 'Customers' },
];

export default function ReportsPage() {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [activeTab, setActiveTab] = useState('bookings');
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadSummary = useCallback(async (fromDate, toDate) => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (fromDate) params.from = fromDate;
      if (toDate) params.to = toDate;
      const res = await reportApi.getSummary(params);
      setSummary(res.data?.data || null);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load business reports.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSummary('', '');
  }, [loadSummary]);

  const handleApplyFilter = (e) => {
    e.preventDefault();
    loadSummary(from, to);
  };

  const handleReset = () => {
    setFrom('');
    setTo('');
    loadSummary('', '');
  };

  const handleExportCsv = () => {
    if (!summary) return;
    const rows = [
      ['Report Period', summary.period?.isAllTime ? 'All Time' : `${summary.period?.from || '...'} to ${summary.period?.to || '...'}`],
      ['Total Room Bookings', summary.bookings?.totalCount ?? 0],
      ['Total Room Booking Value', summary.bookings?.totalValue ?? '0.00'],
      ['Active Rooms', summary.occupancy?.activeRooms ?? 0],
      ['Occupancy Rate (%)', summary.occupancy?.occupancyRatePercent ?? 0],
      ['Net Revenue (LKR)', summary.revenue?.netRevenue ?? '0.00'],
      ['Total Outstanding Balance (LKR)', summary.revenue?.totalOutstandingBalance ?? '0.00'],
      ['Total Hall Reservations', summary.reservations?.totalCount ?? 0],
      ['Total Hall Reservation Value', summary.reservations?.totalValue ?? '0.00'],
      ['Total Registered Customers', summary.customers?.totalCustomers ?? 0],
      ['Repeat Customers', summary.customers?.repeatCustomersCount ?? 0],
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ruwanara-report-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Business Reports</h1>
          <p className="text-sm text-stone-500">
            Booking, occupancy, revenue, hall reservation, and customer summaries
          </p>
        </div>

        <div className="flex items-center gap-2 print:hidden">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={!summary}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => downloadBusinessReportPdf(summary)}
            disabled={!summary}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#123D35] px-3.5 py-2 text-sm font-medium text-white hover:bg-[#0E2F29] disabled:opacity-50"
          >
            <FileDown className="h-4 w-4 text-[#C5A46D]" />
            <span>Download Report (PDF)</span>
          </button>
        </div>
      </div>

      {/* Date Range Filter */}
      <form
        onSubmit={handleApplyFilter}
        className="flex flex-wrap items-end gap-3 rounded-xl border border-stone-200 bg-white p-4 shadow-sm print:hidden"
      >
        <div>
          <label className="block text-xs font-medium text-stone-600">From Date</label>
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="mt-1 rounded-lg border border-stone-300 px-3 py-1.5 text-sm text-stone-800"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-stone-600">To Date</label>
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="mt-1 rounded-lg border border-stone-300 px-3 py-1.5 text-sm text-stone-800"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg bg-royal-700 px-4 py-2 text-sm font-medium text-white hover:bg-royal-800 disabled:opacity-60"
        >
          <Filter className="h-4 w-4" />
          <span>Apply Filter</span>
        </button>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 px-3.5 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
        >
          <RotateCcw className="h-4 w-4" />
          <span>All Time</span>
        </button>
      </form>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading && !summary ? (
        <div className="h-64 animate-pulse rounded-xl border border-stone-200 bg-white" />
      ) : (
        summary && (
          <>
            {/* Top Summary Strip */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
              <div className="rounded-xl border border-stone-200 bg-white p-4">
                <p className="text-xs font-medium uppercase text-stone-500">Room Bookings</p>
                <p className="mt-1 text-2xl font-bold text-stone-900">{summary.bookings.totalCount}</p>
                <p className="mt-0.5 text-xs text-stone-500">
                  Value {formatCurrencyLkr(summary.bookings.totalValue)}
                </p>
              </div>
              <div className="rounded-xl border border-stone-200 bg-white p-4">
                <p className="text-xs font-medium uppercase text-stone-500">Occupancy Rate</p>
                <p className="mt-1 text-2xl font-bold text-stone-900">
                  {summary.occupancy.occupancyRatePercent}%
                </p>
                <p className="mt-0.5 text-xs text-stone-500">
                  {summary.occupancy.occupiedRoomNights} / {summary.occupancy.availableRoomNights} room-nights
                </p>
              </div>
              <div className="rounded-xl border border-stone-200 bg-white p-4">
                <p className="text-xs font-medium uppercase text-stone-500">Net Revenue</p>
                <p className="mt-1 text-2xl font-bold text-emerald-700">
                  {formatCurrencyLkr(summary.revenue.netRevenue)}
                </p>
                <p className="mt-0.5 text-xs text-stone-500">
                  Outstanding {formatCurrencyLkr(summary.revenue.totalOutstandingBalance)}
                </p>
              </div>
              <div className="rounded-xl border border-stone-200 bg-white p-4">
                <p className="text-xs font-medium uppercase text-stone-500">Hall Reservations</p>
                <p className="mt-1 text-2xl font-bold text-stone-900">{summary.reservations.totalCount}</p>
                <p className="mt-0.5 text-xs text-stone-500">
                  Value {formatCurrencyLkr(summary.reservations.totalValue)}
                </p>
              </div>
              <div className="rounded-xl border border-stone-200 bg-white p-4">
                <p className="text-xs font-medium uppercase text-stone-500">Customers</p>
                <p className="mt-1 text-2xl font-bold text-stone-900">{summary.customers.totalCustomers}</p>
                <p className="mt-0.5 text-xs text-stone-500">
                  {summary.customers.repeatCustomersCount} repeat customers
                </p>
              </div>
            </div>

            {/* Complete Business Visual Overview (Donut Charts) */}
            <div className="grid gap-6 lg:grid-cols-2">
              <DonutChart
                title="Revenue & Outstanding Mix"
                subtitle="Room vs. Hall collected revenue and remaining balances"
                centerLabel="Net Revenue"
                centerValue={formatCurrencyLkr(summary.revenue.netRevenue)}
                formatValue={formatCurrencyLkr}
                data={[
                  { label: 'Room Revenue', value: summary.revenue.roomBookingRevenue, color: '#123D35' },
                  { label: 'Hall Revenue', value: summary.revenue.hallReservationRevenue, color: '#C5A46D' },
                  { label: 'Outstanding', value: summary.revenue.totalOutstandingBalance, color: '#d97706' },
                ]}
              />

              <DonutChart
                title="Room Bookings by Status"
                subtitle="Distribution across all booking lifecycle states"
                centerLabel="Total Bookings"
                centerValue={String(summary.bookings.totalCount)}
                data={(summary.bookings.byStatus || []).map((row) => ({
                  label: row.status,
                  value: row.count,
                  color: BOOKING_STATUS_COLORS[row.status] || '#78716c',
                }))}
              />

              <DonutChart
                title="Room Occupancy & Availability"
                subtitle={`${summary.occupancy.windowFrom} to ${summary.occupancy.windowTo} (${summary.occupancy.days} days)`}
                centerLabel="Occupancy"
                centerValue={`${summary.occupancy.occupancyRatePercent}%`}
                data={[
                  { label: 'Occupied Nights', value: summary.occupancy.occupiedRoomNights, color: '#123D35' },
                  {
                    label: 'Unoccupied Nights',
                    value: Math.max(
                      0,
                      (summary.occupancy.availableRoomNights || 0) -
                        (summary.occupancy.occupiedRoomNights || 0)
                    ),
                    color: '#d6d3d1',
                  },
                ]}
              />

              <DonutChart
                title="Hall Reservations by Event Type"
                subtitle="Share of wedding, conference, banquet, and multi-purpose halls"
                centerLabel="Reservations"
                centerValue={String(summary.reservations.totalCount)}
                data={(summary.reservations.byHallType || []).map((row) => ({
                  label: row.hallType,
                  value: row.count,
                  color: HALL_TYPE_COLORS[row.hallType] || '#78716c',
                }))}
              />
            </div>

            {/* Report Category Tabs */}
            <div className="flex flex-wrap gap-2 border-b border-stone-200 pb-2 print:hidden">
              {TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium transition ${
                    activeTab === tab.id
                      ? 'bg-stone-900 text-white'
                      : 'bg-white text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  <BarChart3 className="h-4 w-4" />
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>

            {/* Tab Content */}
            {activeTab === 'bookings' && (
              <section className="rounded-xl border border-stone-200 bg-white shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 px-5 py-4">
                  <h2 className="text-base font-semibold text-stone-900">Room Booking Report</h2>
                  <p className="text-sm text-stone-600">
                    Average Booking Value:{' '}
                    <strong>{formatCurrencyLkr(summary.bookings.averageValue)}</strong>
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-stone-50 text-xs uppercase text-stone-500">
                      <tr>
                        <th className="px-5 py-3 font-medium">Booking Status</th>
                        <th className="px-5 py-3 font-medium">Count</th>
                        <th className="px-5 py-3 font-medium">Total Value</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {summary.bookings.byStatus.map((row) => (
                        <tr key={row.status}>
                          <td className="px-5 py-3 font-medium text-stone-900">{row.status}</td>
                          <td className="px-5 py-3 text-stone-700">{row.count}</td>
                          <td className="px-5 py-3 font-medium text-stone-900">
                            {formatCurrencyLkr(row.totalValue)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {activeTab === 'occupancy' && (
              <section className="space-y-4 rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-stone-900">Room Occupancy Report</h2>
                    <p className="text-xs text-stone-500">
                      Window: {summary.occupancy.windowFrom} to {summary.occupancy.windowTo} ({summary.occupancy.days}{' '}
                      days)
                    </p>
                  </div>
                  <span className="text-xl font-bold text-royal-700">
                    {summary.occupancy.occupancyRatePercent}% Occupied
                  </span>
                </div>

                <div className="h-3 w-full overflow-hidden rounded-full bg-stone-200">
                  <div
                    className="h-full rounded-full bg-royal-700 transition-all"
                    style={{ width: `${Math.min(100, summary.occupancy.occupancyRatePercent)}%` }}
                  />
                </div>

                <div className="grid gap-4 pt-2 sm:grid-cols-4">
                  <div className="rounded-lg bg-stone-50 p-3">
                    <p className="text-xs text-stone-500">Active Rooms</p>
                    <p className="text-lg font-bold text-stone-900">{summary.occupancy.activeRooms}</p>
                  </div>
                  <div className="rounded-lg bg-stone-50 p-3">
                    <p className="text-xs text-stone-500">Available Room-Nights</p>
                    <p className="text-lg font-bold text-stone-900">{summary.occupancy.availableRoomNights}</p>
                  </div>
                  <div className="rounded-lg bg-stone-50 p-3">
                    <p className="text-xs text-stone-500">Occupied Room-Nights</p>
                    <p className="text-lg font-bold text-stone-900">{summary.occupancy.occupiedRoomNights}</p>
                  </div>
                  <div className="rounded-lg bg-stone-50 p-3">
                    <p className="text-xs text-stone-500">Rooms in Maintenance</p>
                    <p className="text-lg font-bold text-stone-900">
                      {summary.occupancy.roomsByStatus?.MAINTENANCE ?? 0}
                    </p>
                  </div>
                </div>

                <div className="pt-2">
                  <DonutChart
                    title="Room Inventory by Current Status"
                    subtitle="Live distribution of active rooms"
                    centerLabel="Active Rooms"
                    centerValue={String(summary.occupancy.activeRooms)}
                    data={[
                      { label: 'AVAILABLE', value: summary.occupancy.roomsByStatus?.AVAILABLE ?? 0, color: '#059669' },
                      { label: 'OCCUPIED', value: summary.occupancy.roomsByStatus?.OCCUPIED ?? 0, color: '#0284c7' },
                      { label: 'MAINTENANCE', value: summary.occupancy.roomsByStatus?.MAINTENANCE ?? 0, color: '#d97706' },
                      { label: 'INACTIVE', value: summary.occupancy.roomsByStatus?.INACTIVE ?? 0, color: '#a8a29e' },
                    ]}
                  />
                </div>
              </section>
            )}

            {activeTab === 'revenue' && (
              <div className="grid gap-6 lg:grid-cols-2">
                <section className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
                  <h2 className="text-base font-semibold text-stone-900">Revenue &amp; Balance Summary</h2>
                  <dl className="mt-4 space-y-2.5 text-sm">
                    <div className="flex justify-between">
                      <dt className="text-stone-600">Gross Completed Payments</dt>
                      <dd className="font-semibold text-stone-900">
                        {formatCurrencyLkr(summary.revenue.grossCompletedPayments)}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-stone-600">Total Refunds</dt>
                      <dd className="font-semibold text-rose-700">
                        -{formatCurrencyLkr(summary.revenue.totalRefunds)}
                      </dd>
                    </div>
                    <div className="flex justify-between border-t border-stone-200 pt-2">
                      <dt className="font-semibold text-stone-900">Net Collected Revenue</dt>
                      <dd className="font-bold text-emerald-700">
                        {formatCurrencyLkr(summary.revenue.netRevenue)}
                      </dd>
                    </div>
                    <div className="flex justify-between pt-2">
                      <dt className="text-stone-600">Room Booking Revenue</dt>
                      <dd className="font-medium text-stone-900">
                        {formatCurrencyLkr(summary.revenue.roomBookingRevenue)}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-stone-600">Hall Reservation Revenue</dt>
                      <dd className="font-medium text-stone-900">
                        {formatCurrencyLkr(summary.revenue.hallReservationRevenue)}
                      </dd>
                    </div>
                    <div className="flex justify-between border-t border-stone-200 pt-2">
                      <dt className="text-stone-600">Outstanding Room Balances</dt>
                      <dd className="font-semibold text-amber-700">
                        {formatCurrencyLkr(summary.revenue.outstandingRoomBalance)}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-stone-600">Outstanding Hall Balances</dt>
                      <dd className="font-semibold text-amber-700">
                        {formatCurrencyLkr(summary.revenue.outstandingHallBalance)}
                      </dd>
                    </div>
                  </dl>
                </section>

                <section className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
                  <h2 className="text-base font-semibold text-stone-900">Breakdown by Method &amp; Type</h2>
                  <div className="mt-4 space-y-4">
                    <div>
                      <h3 className="text-xs font-semibold uppercase text-stone-500">By Payment Method</h3>
                      <div className="mt-2 space-y-1.5 text-sm">
                        {summary.revenue.byMethod.map((m) => (
                          <div key={m.method} className="flex justify-between">
                            <span className="text-stone-600">{m.method}</span>
                            <span className="font-medium text-stone-900">{formatCurrencyLkr(m.total)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="border-t border-stone-200 pt-3">
                      <h3 className="text-xs font-semibold uppercase text-stone-500">By Payment Type</h3>
                      <div className="mt-2 space-y-1.5 text-sm">
                        {summary.revenue.byType.map((t) => (
                          <div key={t.type} className="flex justify-between">
                            <span className="text-stone-600">{t.type}</span>
                            <span className="font-medium text-stone-900">{formatCurrencyLkr(t.total)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </section>

                <DonutChart
                  title="Completed Revenue by Payment Method"
                  subtitle="Share of Cash, Card, Bank Transfer, and Online payments"
                  centerLabel="Gross Paid"
                  centerValue={formatCurrencyLkr(summary.revenue.grossCompletedPayments)}
                  formatValue={formatCurrencyLkr}
                  data={(summary.revenue.byMethod || []).map((m) => ({
                    label: m.method,
                    value: m.total,
                    color: METHOD_COLORS[m.method] || '#78716c',
                  }))}
                />

                <DonutChart
                  title="Payments by Transaction Type"
                  subtitle="Deposits, partial payments, full settlements, and refunds"
                  centerLabel="Net Revenue"
                  centerValue={formatCurrencyLkr(summary.revenue.netRevenue)}
                  formatValue={formatCurrencyLkr}
                  data={(summary.revenue.byType || []).map((t) => ({
                    label: t.type,
                    value: t.total,
                    color: TYPE_COLORS[t.type] || '#78716c',
                  }))}
                />
              </div>
            )}

            {activeTab === 'reservations' && (
              <div className="grid gap-6 lg:grid-cols-2">
                <section className="rounded-xl border border-stone-200 bg-white shadow-sm">
                  <div className="border-b border-stone-200 px-5 py-4">
                    <h2 className="text-base font-semibold text-stone-900">Hall Reservations by Status</h2>
                  </div>
                  <table className="w-full text-left text-sm">
                    <thead className="bg-stone-50 text-xs uppercase text-stone-500">
                      <tr>
                        <th className="px-5 py-3 font-medium">Status</th>
                        <th className="px-5 py-3 font-medium">Count</th>
                        <th className="px-5 py-3 font-medium">Total Value</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {summary.reservations.byStatus.map((row) => (
                        <tr key={row.status}>
                          <td className="px-5 py-3 font-medium text-stone-900">{row.status}</td>
                          <td className="px-5 py-3 text-stone-700">{row.count}</td>
                          <td className="px-5 py-3 font-medium text-stone-900">
                            {formatCurrencyLkr(row.totalValue)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>

                <section className="rounded-xl border border-stone-200 bg-white shadow-sm">
                  <div className="border-b border-stone-200 px-5 py-4">
                    <h2 className="text-base font-semibold text-stone-900">Hall Reservations by Hall Type</h2>
                  </div>
                  <table className="w-full text-left text-sm">
                    <thead className="bg-stone-50 text-xs uppercase text-stone-500">
                      <tr>
                        <th className="px-5 py-3 font-medium">Hall Type</th>
                        <th className="px-5 py-3 font-medium">Reservations</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {summary.reservations.byHallType.map((row) => (
                        <tr key={row.hallType}>
                          <td className="px-5 py-3 font-medium text-stone-900">{row.hallType}</td>
                          <td className="px-5 py-3 text-stone-700">{row.count}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>
              </div>
            )}

            {activeTab === 'customers' && (
              <section className="space-y-4 rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
                <div className="grid gap-4 sm:grid-cols-4">
                  <div className="rounded-lg bg-stone-50 p-3">
                    <p className="text-xs text-stone-500">Total Registered Customers</p>
                    <p className="text-xl font-bold text-stone-900">{summary.customers.totalCustomers}</p>
                  </div>
                  <div className="rounded-lg bg-stone-50 p-3">
                    <p className="text-xs text-stone-500">New in Period</p>
                    <p className="text-xl font-bold text-stone-900">{summary.customers.newCustomersInPeriod}</p>
                  </div>
                  <div className="rounded-lg bg-stone-50 p-3">
                    <p className="text-xs text-stone-500">Marketing Opt-In</p>
                    <p className="text-xl font-bold text-stone-900">{summary.customers.marketingOptInCount}</p>
                  </div>
                  <div className="rounded-lg bg-stone-50 p-3">
                    <p className="text-xs text-stone-500">Repeat Customers</p>
                    <p className="text-xl font-bold text-stone-900">{summary.customers.repeatCustomersCount}</p>
                  </div>
                </div>

                <div>
                  <h2 className="mb-3 text-base font-semibold text-stone-900">Top Customers by Confirmed Spend</h2>
                  <div className="overflow-x-auto rounded-lg border border-stone-200">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-stone-50 text-xs uppercase text-stone-500">
                        <tr>
                          <th className="px-4 py-3 font-medium">Customer</th>
                          <th className="px-4 py-3 font-medium">Country</th>
                          <th className="px-4 py-3 font-medium">Room Bookings</th>
                          <th className="px-4 py-3 font-medium">Hall Reservations</th>
                          <th className="px-4 py-3 font-medium">Confirmed Spend</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100">
                        {(summary.customers.topCustomers || []).length === 0 ? (
                          <tr>
                            <td colSpan={5} className="px-4 py-6 text-center text-stone-500">
                              No customer booking activity recorded yet.
                            </td>
                          </tr>
                        ) : (
                          summary.customers.topCustomers.map((c) => (
                            <tr key={c.id}>
                              <td className="px-4 py-3">
                                <p className="font-medium text-stone-900">{c.name}</p>
                                <p className="text-xs text-stone-500">{c.email}</p>
                              </td>
                              <td className="px-4 py-3 text-stone-600">{c.country}</td>
                              <td className="px-4 py-3 text-stone-700">{c.roomBookingsCount}</td>
                              <td className="px-4 py-3 text-stone-700">{c.hallReservationsCount}</td>
                              <td className="px-4 py-3 font-semibold text-stone-900">
                                {formatCurrencyLkr(c.confirmedValue)}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </section>
            )}
          </>
        )
      )}
    </div>
  );
}
