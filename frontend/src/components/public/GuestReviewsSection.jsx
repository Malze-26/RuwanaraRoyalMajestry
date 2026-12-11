import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquareQuote, Star } from 'lucide-react';
import { customerApi } from '../../api/customerApi';
import { formatDateShort } from '../../utils/dashboardFormat';

/**
 * Displays published guest reviews for a specific room or hall.
 * Supports full-card layout (RoomBookingPage, HallDetailsPage) and compact layout (RoomsPage modal).
 */
export default function GuestReviewsSection({
  roomId = null,
  hallId = null,
  subjectLabel = 'this space',
  compact = false,
}) {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!roomId && !hallId) {
      setReviews([]);
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    const params = roomId ? { roomId } : { hallId };

    customerApi
      .getPublicFeedback(params)
      .then((res) => {
        if (active) {
          setReviews(res.data?.data?.feedbacks || []);
        }
      })
      .catch(() => {
        if (active) setReviews([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [roomId, hallId]);

  const averageRating = useMemo(() => {
    if (!reviews.length) return null;
    const sum = reviews.reduce((acc, r) => acc + Number(r.rating || 0), 0);
    return (sum / reviews.length).toFixed(1);
  }, [reviews]);

  return (
    <section
      className={
        compact
          ? 'mt-5 border-t border-[#E8E2D6] pt-4'
          : 'rounded-2xl border border-[#E8E2D6] bg-white p-6 shadow-sm'
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <MessageSquareQuote className="h-5 w-5 text-[#C5A46D]" />
          <div>
            <h2
              className={
                compact
                  ? 'text-sm font-bold uppercase tracking-wide text-[#123D35]'
                  : 'text-lg font-bold text-[#123D35]'
              }
            >
              Guest Reviews
            </h2>
            {!compact && (
              <p className="text-xs text-[#26332F]/70">
                Verified feedback from guests who booked {subjectLabel}.
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
          {averageRating && (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#C5A46D]/50 bg-[#F7F4ED] px-3 py-1 text-xs font-semibold text-[#123D35]">
              <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
              <span>{averageRating}</span>
              <span className="text-[#26332F]/65">
                ({reviews.length} {reviews.length === 1 ? 'review' : 'reviews'})
              </span>
            </div>
          )}
          <Link
            to="/customer/feedback"
            className="text-xs font-semibold text-[#123D35] underline decoration-[#C5A46D] underline-offset-2 hover:text-[#0E2F29]"
          >
            Write a Review
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="mt-4 space-y-2.5">
          <div className="h-16 animate-pulse rounded-xl bg-[#F7F4ED]" />
        </div>
      ) : reviews.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-[#E8E2D6] bg-[#F7F4ED]/60 px-4 py-5 text-center text-xs text-[#26332F]/70">
          No guest reviews for {subjectLabel} yet. Stayed or celebrated here recently?{' '}
          <Link to="/customer/feedback" className="font-semibold text-[#123D35] underline">
            Share your experience
          </Link>
          .
        </div>
      ) : (
        <div className={`mt-4 grid gap-3 ${compact ? 'grid-cols-1' : 'sm:grid-cols-2'}`}>
          {reviews.map((review) => (
            <article
              key={review.id}
              className="flex flex-col justify-between rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/50 p-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1 text-amber-500" aria-label={`${review.rating} out of 5 stars`}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`h-3.5 w-3.5 ${
                          star <= review.rating
                            ? 'fill-amber-500 text-amber-500'
                            : 'text-stone-300'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[11px] text-[#26332F]/60">
                    {formatDateShort(review.createdAt)}
                  </span>
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-[#26332F]">
                  “{review.comment}”
                </p>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E8E2D6]/80 pt-2.5 text-xs">
                <span className="font-semibold text-[#123D35]">{review.guestName}</span>
                <div className="flex items-center gap-1.5">
                  {review.eventType && (
                    <span className="rounded-full bg-white px-2 py-0.5 text-[11px] text-[#26332F]/70 ring-1 ring-[#E8E2D6]">
                      {review.eventType}
                    </span>
                  )}
                  {review.isFeatured && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                      Featured
                    </span>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
