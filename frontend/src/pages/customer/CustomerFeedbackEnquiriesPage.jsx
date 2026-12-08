import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, HelpCircle, MessageSquare, Star } from 'lucide-react';
import { customerApi } from '../../api/customerApi';
import { extractApiError } from '../../api/reportApi';
import { formatDateShort } from '../../utils/dashboardFormat';

const CRM_BADGES = {
  NEW: 'bg-sky-100 text-sky-800',
  IN_PROGRESS: 'bg-amber-100 text-amber-800',
  RESOLVED: 'bg-emerald-100 text-emerald-800',
  OPEN: 'bg-rose-100 text-rose-800',
  IN_REVIEW: 'bg-amber-100 text-amber-800',
  CLOSED: 'bg-stone-200 text-stone-700',
};

export default function CustomerFeedbackEnquiriesPage() {
  const [tab, setTab] = useState('enquiries');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [enquiries, setEnquiries] = useState([]);
  const [feedbacks, setFeedbacks] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [roomBookings, setRoomBookings] = useState([]);
  const [hallReservations, setHallReservations] = useState([]);

  const [enquiryForm, setEnquiryForm] = useState({ subject: '', message: '' });
  const [feedbackForm, setFeedbackForm] = useState({ rating: 5, comment: '', linkRef: '' });
  const [complaintForm, setComplaintForm] = useState({ subject: '', description: '', linkRef: '' });
  const [submitting, setSubmitting] = useState(false);

  const loadAll = useCallback(async () => {
    setError('');
    try {
      const [enqRes, fbRes, cmpRes, dashRes] = await Promise.all([
        customerApi.getMyEnquiries(),
        customerApi.getMyFeedback(),
        customerApi.getMyComplaints(),
        customerApi.getDashboard(),
      ]);
      setEnquiries(enqRes.data?.data?.enquiries || []);
      setFeedbacks(fbRes.data?.data?.feedbacks || []);
      setComplaints(cmpRes.data?.data?.complaints || []);
      setRoomBookings(dashRes.data?.data?.roomBookings || []);
      setHallReservations(dashRes.data?.data?.hallReservations || []);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load your enquiries, feedback, and complaints.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  function parseBookingRef(linkRef) {
    if (!linkRef) return {};
    const [kind, idStr] = linkRef.split(':');
    const id = Number(idStr);
    if (kind === 'room' && id) return { roomBookingId: id };
    if (kind === 'hall' && id) return { hallReservationId: id };
    return {};
  }

  async function handleSubmitEnquiry(e) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setNotice('');
    try {
      await customerApi.createEnquiry({
        subject: enquiryForm.subject.trim(),
        message: enquiryForm.message.trim(),
      });
      setEnquiryForm({ subject: '', message: '' });
      setNotice('Enquiry submitted successfully.');
      await loadAll();
    } catch (err) {
      setError(extractApiError(err, 'Failed to submit enquiry.'));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmitFeedback(e) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setNotice('');
    try {
      await customerApi.createFeedback({
        rating: Number(feedbackForm.rating),
        comment: feedbackForm.comment.trim(),
        ...parseBookingRef(feedbackForm.linkRef),
      });
      setFeedbackForm({ rating: 5, comment: '', linkRef: '' });
      setNotice('Thank you! Your feedback has been submitted.');
      await loadAll();
    } catch (err) {
      setError(extractApiError(err, 'Failed to submit feedback.'));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmitComplaint(e) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setNotice('');
    try {
      await customerApi.createComplaint({
        subject: complaintForm.subject.trim(),
        description: complaintForm.description.trim(),
        ...parseBookingRef(complaintForm.linkRef),
      });
      setComplaintForm({ subject: '', description: '', linkRef: '' });
      setNotice('Complaint lodged. Our management team will review it shortly.');
      await loadAll();
    } catch (err) {
      setError(extractApiError(err, 'Failed to submit complaint.'));
    } finally {
      setSubmitting(false);
    }
  }

  const bookingSelectOptions = (
    <>
      <option value="">Not linked to a specific booking</option>
      {roomBookings.map((b) => (
        <option key={`room-${b.id}`} value={`room:${b.id}`}>
          Room Booking: {b.bookingReference} ({b.room?.title || 'Room'})
        </option>
      ))}
      {hallReservations.map((r) => (
        <option key={`hall-${r.id}`} value={`hall:${r.id}`}>
          Hall Reservation: {r.reservationReference} ({r.hall?.name || 'Hall'})
        </option>
      ))}
    </>
  );

  if (loading) {
    return <p className="text-sm text-stone-600">Loading your CRM records...</p>;
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-stone-200 pb-4">
        <h1 className="text-2xl font-bold text-stone-900">Enquiries, Feedback &amp; Complaints</h1>
        <p className="mt-1 text-sm text-stone-500">
          Contact hotel staff, review your stay or event, and track any service complaints.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-stone-200 pb-3">
        {[
          { id: 'enquiries', label: `Enquiries (${enquiries.length})`, icon: HelpCircle },
          { id: 'feedback', label: `Feedback (${feedbacks.length})`, icon: Star },
          { id: 'complaints', label: `Complaints (${complaints.length})`, icon: AlertTriangle },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                setError('');
                setNotice('');
              }}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                active
                  ? 'bg-royal-700 text-white'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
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

      {/* Enquiries Tab */}
      {tab === 'enquiries' && (
        <div className="space-y-6">
          <form onSubmit={handleSubmitEnquiry} className="space-y-3 rounded-xl border border-stone-200 bg-stone-50 p-4">
            <h2 className="flex items-center gap-2 text-base font-semibold text-stone-900">
              <MessageSquare className="h-4 w-4 text-royal-700" />
              Submit a New Enquiry
            </h2>
            <div>
              <label className="block text-xs font-medium text-stone-700">Subject *</label>
              <input
                type="text"
                required
                minLength={3}
                value={enquiryForm.subject}
                onChange={(e) => setEnquiryForm((p) => ({ ...p, subject: e.target.value }))}
                placeholder="e.g., Airport pickup or custom wedding menu"
                className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700">Message *</label>
              <textarea
                required
                minLength={5}
                rows={3}
                value={enquiryForm.message}
                onChange={(e) => setEnquiryForm((p) => ({ ...p, message: e.target.value }))}
                placeholder="Write your question for our concierge team..."
                className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-royal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-royal-800 disabled:opacity-60"
            >
              {submitting ? 'Submitting...' : 'Send Enquiry'}
            </button>
          </form>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-stone-500">My Enquiry History</h3>
            {!enquiries.length ? (
              <p className="text-sm text-stone-500">You have not submitted any enquiries yet.</p>
            ) : (
              enquiries.map((enq) => (
                <article key={enq.id} className="rounded-xl border border-stone-200 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h4 className="font-semibold text-stone-900">{enq.subject}</h4>
                      <p className="text-xs text-stone-500">Submitted {formatDateShort(enq.createdAt)}</p>
                    </div>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${CRM_BADGES[enq.status] || 'bg-stone-100'}`}>
                      {enq.status.replaceAll('_', ' ')}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-stone-700">{enq.message}</p>
                  {enq.replyMessage && (
                    <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
                      <p className="text-xs font-semibold uppercase text-emerald-700">
                        Hotel Response {enq.repliedAt ? `(${formatDateShort(enq.repliedAt)})` : ''}
                      </p>
                      <p className="mt-1">{enq.replyMessage}</p>
                    </div>
                  )}
                </article>
              ))
            )}
          </div>
        </div>
      )}

      {/* Feedback Tab */}
      {tab === 'feedback' && (
        <div className="space-y-6">
          <form onSubmit={handleSubmitFeedback} className="space-y-3 rounded-xl border border-stone-200 bg-stone-50 p-4">
            <h2 className="flex items-center gap-2 text-base font-semibold text-stone-900">
              <Star className="h-4 w-4 text-royal-700" />
              Leave Feedback / Review
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-stone-700">Rating *</label>
                <select
                  value={feedbackForm.rating}
                  onChange={(e) => setFeedbackForm((p) => ({ ...p, rating: Number(e.target.value) }))}
                  className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
                >
                  {[5, 4, 3, 2, 1].map((r) => (
                    <option key={r} value={r}>
                      {r} Star{r > 1 ? 's' : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700">Related Booking (Optional)</label>
                <select
                  value={feedbackForm.linkRef}
                  onChange={(e) => setFeedbackForm((p) => ({ ...p, linkRef: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
                >
                  {bookingSelectOptions}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700">Your Review *</label>
              <textarea
                required
                minLength={5}
                rows={3}
                value={feedbackForm.comment}
                onChange={(e) => setFeedbackForm((p) => ({ ...p, comment: e.target.value }))}
                placeholder="Share your experience at Ruwanara Royal Majestry..."
                className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-royal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-royal-800 disabled:opacity-60"
            >
              {submitting ? 'Submitting...' : 'Submit Review'}
            </button>
          </form>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-stone-500">My Submitted Reviews</h3>
            {!feedbacks.length ? (
              <p className="text-sm text-stone-500">You have not submitted any feedback yet.</p>
            ) : (
              feedbacks.map((fb) => (
                <article key={fb.id} className="rounded-xl border border-stone-200 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-amber-600">{'★'.repeat(fb.rating)}{'☆'.repeat(5 - fb.rating)}</span>
                      <span className="text-xs text-stone-500">{formatDateShort(fb.createdAt)}</span>
                    </div>
                    <div className="flex gap-2">
                      {fb.isPublished && (
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                          Published
                        </span>
                      )}
                      {fb.isFeatured && (
                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                          Featured
                        </span>
                      )}
                      {!fb.isPublished && (
                        <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-semibold text-stone-600">
                          Pending Review
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="mt-2 text-sm text-stone-700">{fb.comment}</p>
                  {(fb.roomBooking || fb.hallReservation) && (
                    <p className="mt-1 text-xs text-stone-500">
                      Ref: {fb.roomBooking?.bookingReference || fb.hallReservation?.reservationReference}
                    </p>
                  )}
                </article>
              ))
            )}
          </div>
        </div>
      )}

      {/* Complaints Tab */}
      {tab === 'complaints' && (
        <div className="space-y-6">
          <form onSubmit={handleSubmitComplaint} className="space-y-3 rounded-xl border border-stone-200 bg-stone-50 p-4">
            <h2 className="flex items-center gap-2 text-base font-semibold text-stone-900">
              <AlertTriangle className="h-4 w-4 text-rose-700" />
              Lodge a Complaint
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-stone-700">Subject *</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={complaintForm.subject}
                  onChange={(e) => setComplaintForm((p) => ({ ...p, subject: e.target.value }))}
                  placeholder="Summary of the issue"
                  className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700">Related Booking (Optional)</label>
                <select
                  value={complaintForm.linkRef}
                  onChange={(e) => setComplaintForm((p) => ({ ...p, linkRef: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
                >
                  {bookingSelectOptions}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700">Details *</label>
              <textarea
                required
                minLength={10}
                rows={3}
                value={complaintForm.description}
                onChange={(e) => setComplaintForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="Please describe what happened so our team can resolve it..."
                className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-rose-700 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-800 disabled:opacity-60"
            >
              {submitting ? 'Submitting...' : 'Submit Complaint'}
            </button>
          </form>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-stone-500">My Complaints</h3>
            {!complaints.length ? (
              <p className="text-sm text-stone-500">No complaints submitted.</p>
            ) : (
              complaints.map((cmp) => (
                <article key={cmp.id} className="rounded-xl border border-stone-200 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h4 className="font-semibold text-stone-900">{cmp.subject}</h4>
                      <p className="text-xs text-stone-500">Filed {formatDateShort(cmp.createdAt)}</p>
                    </div>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${CRM_BADGES[cmp.status] || 'bg-stone-100'}`}>
                      {cmp.status.replaceAll('_', ' ')}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-stone-700">{cmp.description}</p>
                  {cmp.resolutionNotes && (
                    <div className="mt-3 rounded-lg border border-stone-200 bg-stone-50 p-3 text-sm text-stone-800">
                      <p className="text-xs font-semibold uppercase text-stone-500">Resolution Notes</p>
                      <p className="mt-1">{cmp.resolutionNotes}</p>
                    </div>
                  )}
                </article>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
