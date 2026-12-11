import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Mail,
  MessageSquare,
  Search,
  Star,
  Users,
} from 'lucide-react';
import { customerApi } from '../../api/customerApi';
import { extractApiError } from '../../api/reportApi';
import { formatDateShort } from '../../utils/dashboardFormat';

const STATUS_BADGE = {
  NEW: 'bg-sky-100 text-sky-800',
  IN_PROGRESS: 'bg-amber-100 text-amber-800',
  RESOLVED: 'bg-emerald-100 text-emerald-800',
  OPEN: 'bg-rose-100 text-rose-800',
  IN_REVIEW: 'bg-amber-100 text-amber-800',
  CLOSED: 'bg-stone-200 text-stone-700',
};

export default function ManageEnquiriesPage() {
  const [tab, setTab] = useState('enquiries');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [enquiries, setEnquiries] = useState([]);
  const [feedbacks, setFeedbacks] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [customers, setCustomers] = useState([]);

  const [enquiryFilter, setEnquiryFilter] = useState('');
  const [complaintFilter, setComplaintFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Reply / Resolution modals
  const [activeEnquiry, setActiveEnquiry] = useState(null);
  const [enquiryReply, setEnquiryReply] = useState({ status: 'RESOLVED', replyMessage: '' });

  const [activeComplaint, setActiveComplaint] = useState(null);
  const [complaintUpdate, setComplaintUpdate] = useState({ status: 'RESOLVED', resolutionNotes: '' });

  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setError('');
    try {
      const [enqRes, fbRes, cmpRes, custRes] = await Promise.all([
        customerApi.getAllEnquiries({
          ...(enquiryFilter ? { status: enquiryFilter } : {}),
          ...(searchQuery.trim() ? { search: searchQuery.trim() } : {}),
        }),
        customerApi.getAllFeedback(),
        customerApi.getAllComplaints({
          ...(complaintFilter ? { status: complaintFilter } : {}),
          ...(searchQuery.trim() ? { search: searchQuery.trim() } : {}),
        }),
        customerApi.listCustomers(searchQuery.trim() ? { search: searchQuery.trim() } : {}),
      ]);

      setEnquiries(enqRes.data?.data?.enquiries || []);
      setFeedbacks(fbRes.data?.data?.feedbacks || []);
      setComplaints(cmpRes.data?.data?.complaints || []);
      setCustomers(custRes.data?.data?.customers || []);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load CRM records.'));
    } finally {
      setLoading(false);
    }
  }, [enquiryFilter, complaintFilter, searchQuery]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleSaveEnquiryReply(e) {
    e.preventDefault();
    if (!activeEnquiry) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await customerApi.respondEnquiry(activeEnquiry.id, {
        status: enquiryReply.status,
        replyMessage: enquiryReply.replyMessage.trim(),
      });
      setActiveEnquiry(null);
      setNotice('Enquiry response saved.');
      await loadData();
    } catch (err) {
      setError(extractApiError(err, 'Failed to update enquiry.'));
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleFeedback(fb, patch) {
    setError('');
    setNotice('');
    try {
      await customerApi.moderateFeedback(fb.id, patch);
      setNotice('Feedback visibility updated.');
      await loadData();
    } catch (err) {
      setError(extractApiError(err, 'Failed to update feedback visibility.'));
    }
  }

  async function handleDeleteFeedback(fb) {
    if (!window.confirm('Permanently remove this guest review? This cannot be undone.')) {
      return;
    }
    setError('');
    setNotice('');
    try {
      await customerApi.deleteFeedback(fb.id);
      setNotice('Review removed.');
      await loadData();
    } catch (err) {
      setError(extractApiError(err, 'Failed to remove feedback.'));
    }
  }

  async function handleSaveComplaint(e) {
    e.preventDefault();
    if (!activeComplaint) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await customerApi.updateComplaint(activeComplaint.id, {
        status: complaintUpdate.status,
        resolutionNotes: complaintUpdate.resolutionNotes.trim(),
      });
      setActiveComplaint(null);
      setNotice('Complaint updated and customer notified.');
      await loadData();
    } catch (err) {
      setError(extractApiError(err, 'Failed to update complaint.'));
    } finally {
      setSaving(false);
    }
  }

  async function openCustomerDetail(id) {
    setError('');
    try {
      const res = await customerApi.getCustomerById(id);
      setSelectedCustomer(res.data?.data?.customer || null);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load customer details.'));
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Customer CRM, Enquiries &amp; Feedback</h1>
          <p className="mt-1 text-sm text-stone-500">
            Respond to guest enquiries, moderate published testimonials, resolve complaints, and view customer profiles.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search name, email, subject..."
            className="w-full rounded-lg border border-stone-300 bg-white py-2 pl-9 pr-3 text-sm"
          />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'enquiries', label: `Enquiries (${enquiries.length})`, icon: MessageSquare },
          { id: 'feedback', label: `Feedback (${feedbacks.length})`, icon: Star },
          { id: 'complaints', label: `Complaints (${complaints.length})`, icon: AlertTriangle },
          { id: 'customers', label: `Customers (${customers.length})`, icon: Users },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                active
                  ? 'bg-royal-700 text-white'
                  : 'bg-white text-stone-700 ring-1 ring-stone-200 hover:bg-stone-50'
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {notice && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {notice}
        </div>
      )}
      {error && (
        <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-stone-600">Loading CRM workspace...</p>
      ) : (
        <>
          {/* ENQUIRIES TAB */}
          {tab === 'enquiries' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <label className="text-xs font-medium text-stone-600">Status:</label>
                <select
                  value={enquiryFilter}
                  onChange={(e) => setEnquiryFilter(e.target.value)}
                  className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm"
                >
                  <option value="">All</option>
                  <option value="NEW">New</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="RESOLVED">Resolved</option>
                </select>
              </div>

              {!enquiries.length ? (
                <div className="rounded-xl border border-stone-200 bg-white p-6 text-sm text-stone-500">
                  No enquiries match your filter.
                </div>
              ) : (
                <div className="space-y-3">
                  {enquiries.map((enq) => (
                    <article key={enq.id} className="rounded-xl border border-stone-200 bg-white p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h3 className="font-semibold text-stone-900">{enq.subject}</h3>
                          <p className="text-xs text-stone-500">
                            From: {enq.name} ({enq.email}) {enq.phone ? `· ${enq.phone}` : ''} ·{' '}
                            {formatDateShort(enq.createdAt)}
                          </p>
                        </div>
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_BADGE[enq.status] || 'bg-stone-100'}`}>
                          {enq.status.replaceAll('_', ' ')}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-stone-700">{enq.message}</p>
                      {enq.replyMessage && (
                        <div className="mt-3 rounded-lg bg-stone-50 p-3 text-xs text-stone-700">
                          <strong>Reply:</strong> {enq.replyMessage}
                        </div>
                      )}
                      <div className="mt-3 flex justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveEnquiry(enq);
                            setEnquiryReply({
                              status: enq.status === 'NEW' ? 'RESOLVED' : enq.status,
                              replyMessage: enq.replyMessage || '',
                            });
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-royal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-royal-800"
                        >
                          <Mail className="h-3.5 w-3.5" />
                          {enq.replyMessage ? 'Update Response' : 'Respond'}
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* FEEDBACK TAB */}
          {tab === 'feedback' && (
            <div className="space-y-3">
              {!feedbacks.length ? (
                <div className="rounded-xl border border-stone-200 bg-white p-6 text-sm text-stone-500">
                  No customer feedback submitted yet.
                </div>
              ) : (
                feedbacks.map((fb) => (
                  <article key={fb.id} className="rounded-xl border border-stone-200 bg-white p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-stone-900">
                          {fb.customer?.firstName} {fb.customer?.lastName}{' '}
                          <span className="ml-2 text-amber-600">{'★'.repeat(fb.rating)}{'☆'.repeat(5 - fb.rating)}</span>
                        </p>
                        <p className="text-xs text-stone-500">
                          {fb.customer?.user?.email} · {formatDateShort(fb.createdAt)}
                          {fb.roomBooking ? ` · Room Ref: ${fb.roomBooking.bookingReference}` : ''}
                          {fb.hallReservation ? ` · Hall Ref: ${fb.hallReservation.reservationReference}` : ''}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleFeedback(fb, { isPublished: !fb.isPublished })}
                          className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                            fb.isPublished
                              ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                              : 'border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                          }`}
                        >
                          {fb.isPublished ? 'Published · Hide' : 'Hidden · Restore'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleFeedback(fb, { isFeatured: !fb.isFeatured })}
                          className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                            fb.isFeatured
                              ? 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                              : 'border border-stone-300 bg-white text-stone-700 hover:bg-stone-50'
                          }`}
                        >
                          {fb.isFeatured ? 'Featured on Home ★' : 'Feature on Home'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteFeedback(fb)}
                          className="rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                    <p className="mt-2 text-sm text-stone-700">{fb.comment}</p>
                  </article>
                ))
              )}
            </div>
          )}

          {/* COMPLAINTS TAB */}
          {tab === 'complaints' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <label className="text-xs font-medium text-stone-600">Status:</label>
                <select
                  value={complaintFilter}
                  onChange={(e) => setComplaintFilter(e.target.value)}
                  className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm"
                >
                  <option value="">All</option>
                  <option value="OPEN">Open</option>
                  <option value="IN_REVIEW">In Review</option>
                  <option value="RESOLVED">Resolved</option>
                  <option value="CLOSED">Closed</option>
                </select>
              </div>

              {!complaints.length ? (
                <div className="rounded-xl border border-stone-200 bg-white p-6 text-sm text-stone-500">
                  No complaints match your filter.
                </div>
              ) : (
                <div className="space-y-3">
                  {complaints.map((cmp) => (
                    <article key={cmp.id} className="rounded-xl border border-stone-200 bg-white p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h3 className="font-semibold text-stone-900">{cmp.subject}</h3>
                          <p className="text-xs text-stone-500">
                            Customer: {cmp.customer?.firstName} {cmp.customer?.lastName} ({cmp.customer?.phone}) ·{' '}
                            {formatDateShort(cmp.createdAt)}
                          </p>
                        </div>
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_BADGE[cmp.status] || 'bg-stone-100'}`}>
                          {cmp.status.replaceAll('_', ' ')}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-stone-700">{cmp.description}</p>
                      {cmp.resolutionNotes && (
                        <div className="mt-3 rounded-lg bg-stone-50 p-3 text-xs text-stone-700">
                          <strong>Resolution:</strong> {cmp.resolutionNotes}
                        </div>
                      )}
                      <div className="mt-3 flex justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveComplaint(cmp);
                            setComplaintUpdate({
                              status: cmp.status === 'OPEN' ? 'IN_REVIEW' : cmp.status,
                              resolutionNotes: cmp.resolutionNotes || '',
                            });
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-royal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-royal-800"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Update Status
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* CUSTOMERS TAB */}
          {tab === 'customers' && (
            <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
              <table className="min-w-full divide-y divide-stone-200 text-sm">
                <thead className="bg-stone-50 text-left text-xs font-semibold uppercase text-stone-500">
                  <tr>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Contact</th>
                    <th className="px-4 py-3">Country</th>
                    <th className="px-4 py-3">Marketing</th>
                    <th className="px-4 py-3">Activity</th>
                    <th className="px-4 py-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {!customers.length ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-6 text-center text-stone-500">
                        No registered customers found.
                      </td>
                    </tr>
                  ) : (
                    customers.map((c) => (
                      <tr key={c.id} className="hover:bg-stone-50">
                        <td className="px-4 py-3 font-medium text-stone-900">
                          {c.firstName} {c.lastName}
                        </td>
                        <td className="px-4 py-3 text-stone-600">
                          <div>{c.user?.email}</div>
                          <div className="text-xs text-stone-400">{c.phone}</div>
                        </td>
                        <td className="px-4 py-3 text-stone-600">{c.country || '-'}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                              c.marketingOptIn ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-100 text-stone-600'
                            }`}
                          >
                            {c.marketingOptIn ? 'Opted-in' : 'No'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-stone-600">
                          {c._count?.roomBookings ?? 0} rooms · {c._count?.hallReservations ?? 0} halls ·{' '}
                          {c._count?.enquiries ?? 0} enquiries
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => openCustomerDetail(c.id)}
                            className="rounded-md border border-stone-300 px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-100"
                          >
                            View Profile
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {/* Enquiry Response Modal */}
      {activeEnquiry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-stone-900">Respond to Enquiry</h3>
            <p className="mt-1 text-xs text-stone-500">
              {activeEnquiry.subject} — {activeEnquiry.name} ({activeEnquiry.email})
            </p>
            <form onSubmit={handleSaveEnquiryReply} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-medium text-stone-700">Status</label>
                <select
                  value={enquiryReply.status}
                  onChange={(e) => setEnquiryReply((p) => ({ ...p, status: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                >
                  <option value="NEW">New</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="RESOLVED">Resolved</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700">Reply Message</label>
                <textarea
                  rows={4}
                  required={enquiryReply.status === 'RESOLVED'}
                  value={enquiryReply.replyMessage}
                  onChange={(e) => setEnquiryReply((p) => ({ ...p, replyMessage: e.target.value }))}
                  placeholder="Write your reply to the customer..."
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveEnquiry(null)}
                  className="rounded-lg border border-stone-300 px-4 py-2 text-sm text-stone-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-royal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-royal-800 disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Send & Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Complaint Update Modal */}
      {activeComplaint && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-stone-900">Update Complaint</h3>
            <p className="mt-1 text-xs text-stone-500">{activeComplaint.subject}</p>
            <form onSubmit={handleSaveComplaint} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-medium text-stone-700">Status</label>
                <select
                  value={complaintUpdate.status}
                  onChange={(e) => setComplaintUpdate((p) => ({ ...p, status: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                >
                  <option value="OPEN">Open</option>
                  <option value="IN_REVIEW">In Review</option>
                  <option value="RESOLVED">Resolved</option>
                  <option value="CLOSED">Closed</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700">Resolution Notes</label>
                <textarea
                  rows={4}
                  value={complaintUpdate.resolutionNotes}
                  onChange={(e) => setComplaintUpdate((p) => ({ ...p, resolutionNotes: e.target.value }))}
                  placeholder="Describe the action taken to resolve this complaint..."
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveComplaint(null)}
                  className="rounded-lg border border-stone-300 px-4 py-2 text-sm text-stone-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-royal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-royal-800 disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Customer CRM Detail Modal */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-stone-900">
              {selectedCustomer.firstName} {selectedCustomer.lastName}
            </h3>
            <div className="mt-3 space-y-1.5 text-sm text-stone-700">
              <p><strong>Email:</strong> {selectedCustomer.user?.email}</p>
              <p><strong>Phone:</strong> {selectedCustomer.phone}</p>
              <p><strong>Country:</strong> {selectedCustomer.country || '-'}</p>
              <p><strong>Address:</strong> {selectedCustomer.address || '-'}</p>
              <p><strong>Passport / NIC:</strong> {selectedCustomer.passportOrNic || '-'}</p>
              <p><strong>Marketing Opt-In:</strong> {selectedCustomer.marketingOptIn ? 'Yes' : 'No'}</p>
              <p>
                <strong>Totals:</strong> {selectedCustomer._count?.roomBookings ?? 0} room bookings,{' '}
                {selectedCustomer._count?.hallReservations ?? 0} hall reservations,{' '}
                {selectedCustomer._count?.enquiries ?? 0} enquiries,{' '}
                {selectedCustomer._count?.feedbacks ?? 0} reviews,{' '}
                {selectedCustomer._count?.complaints ?? 0} complaints
              </p>
            </div>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                className="rounded-lg bg-royal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-royal-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
