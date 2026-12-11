import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  BedDouble,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Search,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import roomApi from '../../api/roomApi';
import bookingApi, {
  calculateNights,
  formatLkr,
  formatUtcDate,
  resolveRoomImageUrl,
  todayIsoUtc,
} from '../../api/bookingApi';
import PromoCodeInput from '../../components/public/PromoCodeInput';
import GuestReviewsSection from '../../components/public/GuestReviewsSection';
import { useAuth } from '../../hooks/useAuth';

const FALLBACK_ROOM_IMAGE = '/images/hotel/guest-room.jpg';

function addDaysIso(isoDate, days) {
  const d = new Date(`${isoDate}T00:00:00.000Z`);
  if (Number.isNaN(d.getTime())) return '';
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export default function RoomBookingPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { isAuthenticated, loading: authLoading, user } = useAuth();

  const today = todayIsoUtc();
  const defaultCheckIn = searchParams.get('checkInDate') || addDaysIso(today, 1);
  const defaultCheckOut = searchParams.get('checkOutDate') || addDaysIso(today, 3);

  const [selectedRoomId, setSelectedRoomId] = useState(id ? Number(id) : null);
  const [room, setRoom] = useState(null);
  const [roomLoading, setRoomLoading] = useState(Boolean(id));
  const [roomError, setRoomError] = useState('');

  // Date search & available rooms
  const [searchCategory, setSearchCategory] = useState('ALL');
  const [availableRooms, setAvailableRooms] = useState(null);
  const [searchingRooms, setSearchingRooms] = useState(false);
  const [searchError, setSearchError] = useState('');

  // Booking form
  const [checkInDate, setCheckInDate] = useState(defaultCheckIn);
  const [checkOutDate, setCheckOutDate] = useState(defaultCheckOut);
  const [guestCount, setGuestCount] = useState(searchParams.get('guests') || '1');
  const [specialRequests, setSpecialRequests] = useState('');
  const [promo, setPromo] = useState(null);

  // Live availability check
  const [checkingAvailability, setCheckingAvailability] = useState(false);
  const [availability, setAvailability] = useState(null);
  const [availabilityError, setAvailabilityError] = useState('');

  // Submit state
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [createdBooking, setCreatedBooking] = useState(null);

  useEffect(() => {
    if (id) {
      setSelectedRoomId(Number(id));
    }
  }, [id]);

  // Load selected room details
  useEffect(() => {
    let active = true;
    async function loadRoom() {
      if (!selectedRoomId) {
        setRoom(null);
        setRoomLoading(false);
        return;
      }
      setRoomLoading(true);
      setRoomError('');
      try {
        const res = await roomApi.getRoomById(selectedRoomId);
        if (active) {
          const loaded = res?.data || null;
          setRoom(loaded);
          if (loaded?.capacity && Number(guestCount) > loaded.capacity) {
            setGuestCount(String(loaded.capacity));
          }
        }
      } catch (err) {
        if (active) {
          setRoomError(err.response?.data?.message || 'Unable to load the selected room.');
          setRoom(null);
        }
      } finally {
        if (active) setRoomLoading(false);
      }
    }
    loadRoom();
    return () => {
      active = false;
    };
  }, [selectedRoomId]);

  const checkSelectedRoomAvailability = useCallback(
    async (roomIdToCheck, checkIn, checkOut) => {
      if (!roomIdToCheck || !checkIn || !checkOut) return;
      if (checkOut <= checkIn) {
        setAvailability(null);
        setAvailabilityError('Check-out date must be after check-in date.');
        return;
      }
      setCheckingAvailability(true);
      setAvailabilityError('');
      try {
        const data = await bookingApi.checkAvailability({
          roomId: roomIdToCheck,
          checkInDate: checkIn,
          checkOutDate: checkOut,
        });
        setAvailability(data);
      } catch (err) {
        setAvailability(null);
        setAvailabilityError(
          err.response?.data?.message || 'Could not verify room availability for these dates.'
        );
      } finally {
        setCheckingAvailability(false);
      }
    },
    []
  );

  // Auto-search available rooms when arriving from the Home quick-planner bar
  useEffect(() => {
    if (id || searchParams.get('autoSearch') !== '1') return;
    if (!defaultCheckIn || !defaultCheckOut || defaultCheckOut <= defaultCheckIn) return;
    let active = true;
    setSearchingRooms(true);
    setSearchError('');
    bookingApi
      .searchAvailableRooms({
        checkInDate: defaultCheckIn,
        checkOutDate: defaultCheckOut,
        guestCount: searchParams.get('guests') || 1,
      })
      .then((data) => {
        if (active) setAvailableRooms(data?.rooms || []);
      })
      .catch((err) => {
        if (active) {
          setSearchError(err.response?.data?.message || 'Failed to search available rooms.');
        }
      })
      .finally(() => {
        if (active) setSearchingRooms(false);
      });
    return () => {
      active = false;
    };
  }, [id, defaultCheckIn, defaultCheckOut, searchParams]);

  // Auto-check availability when room or valid dates change
  useEffect(() => {
    if (selectedRoomId && checkInDate && checkOutDate) {
      checkSelectedRoomAvailability(selectedRoomId, checkInDate, checkOutDate);
    }
  }, [selectedRoomId, checkInDate, checkOutDate, checkSelectedRoomAvailability]);

  async function handleSearchAvailableRooms(e) {
    if (e) e.preventDefault();
    setSearchError('');
    if (!checkInDate || !checkOutDate) {
      setSearchError('Please select both check-in and check-out dates.');
      return;
    }
    if (checkOutDate <= checkInDate) {
      setSearchError('Check-out date must be after check-in date.');
      return;
    }
    setSearchingRooms(true);
    try {
      const data = await bookingApi.searchAvailableRooms({
        checkInDate,
        checkOutDate,
        guestCount: guestCount || 1,
        ...(searchCategory !== 'ALL' ? { category: searchCategory } : {}),
      });
      setAvailableRooms(data?.rooms || []);
    } catch (err) {
      setSearchError(err.response?.data?.message || 'Failed to search available rooms.');
    } finally {
      setSearchingRooms(false);
    }
  }

  const nights = useMemo(
    () => calculateNights(checkInDate, checkOutDate),
    [checkInDate, checkOutDate]
  );

  const pricing = useMemo(() => {
    const rate = Number(room?.pricePerNight || 0);
    const subtotal = rate * nights;
    const discount = promo ? Number(promo.discountAmount || 0) : 0;
    const total = Math.max(0, subtotal - discount);
    return { rate, subtotal, discount, total };
  }, [room, nights, promo]);

  // Reset promo when subtotal changes meaningfully
  useEffect(() => {
    setPromo(null);
  }, [selectedRoomId, checkInDate, checkOutDate]);

  const primaryImage = useMemo(() => {
    const images = Array.isArray(room?.images) ? room.images : [];
    const primary = images.find((img) => img.isPrimary) || images[0];
    return resolveRoomImageUrl(primary?.imageUrl);
  }, [room]);

  async function handleSubmitBooking(event) {
    event.preventDefault();
    setSubmitError('');

    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/rooms/${selectedRoomId || ''}/book` } });
      return;
    }
    if (!selectedRoomId || !room) {
      setSubmitError('Please select an available room first.');
      return;
    }
    if (!checkInDate || !checkOutDate || checkOutDate <= checkInDate) {
      setSubmitError('Check-out date must be after check-in date.');
      return;
    }
    if (Number(guestCount) > Number(room.capacity)) {
      setSubmitError(`This room accommodates a maximum of ${room.capacity} guests.`);
      return;
    }
    if (availability && !availability.available) {
      setSubmitError(
        availability.unavailableReason || 'This room is unavailable for the selected dates.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const booking = await bookingApi.createBooking({
        roomId: Number(selectedRoomId),
        checkInDate,
        checkOutDate,
        guestCount: Number(guestCount),
        specialRequests: specialRequests.trim() || undefined,
        ...(promo?.promoCode ? { promoCode: promo.promoCode } : {}),
      });
      setCreatedBooking(booking);
    } catch (err) {
      setSubmitError(
        err.response?.data?.message || 'Could not submit the room booking request.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F4ED] pb-14 text-[#26332F]">
      {/* Luxury Hero Banner */}
      <header className="relative overflow-hidden bg-[#123D35] text-white">
        <img
          src="/images/hotel/exterior-facade-signage.jpg"
          alt="Ruwanara Royal Majestry"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
          className="absolute inset-0 h-full w-full object-cover opacity-30"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0E2F29]/95 via-[#123D35]/85 to-[#123D35]/65" />
        <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <Link
                to="/rooms"
                className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#C5A46D] hover:underline"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Back to Rooms &amp; Suites
              </Link>
              <p className="mt-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#C5A46D]">
                Ruwanara Royal Majestry
              </p>
              <h1 className="mt-1 font-serif text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Room Search &amp; Booking Request
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-white/80">
                Check room availability for your stay dates, compare options, and submit a booking
                request for front desk confirmation.
              </p>
            </div>
            {isAuthenticated && user?.role?.name === 'CUSTOMER' && (
              <Link
                to="/customer/room-bookings"
                className="inline-flex items-center gap-2 rounded-xl border border-[#C5A46D]/60 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
              >
                <CalendarCheck className="h-4 w-4 text-[#C5A46D]" />
                My Room Bookings
              </Link>
            )}
          </div>
        </div>
      </header>

      <div className="mx-auto -mt-5 max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Step 1: Date & Guest Availability Search Bar */}
        <form
          onSubmit={handleSearchAvailableRooms}
          className="relative z-10 mb-8 rounded-2xl border border-[#E8E2D6] bg-white p-5 shadow-md"
        >
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-[#123D35]">
              <Search className="h-4 w-4 text-[#C5A46D]" />
              Find Available Rooms for Your Dates
            </h2>
            {nights > 0 && (
              <span className="rounded-full bg-[#123D35]/10 px-3 py-0.5 text-xs font-semibold text-[#123D35]">
                {nights} {nights === 1 ? 'Night' : 'Nights'}
              </span>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label className="block text-xs font-semibold text-[#26332F]/75">
                Check-in Date
              </label>
              <input
                type="date"
                min={today}
                value={checkInDate}
                onChange={(e) => {
                  const val = e.target.value;
                  setCheckInDate(val);
                  if (checkOutDate && val >= checkOutDate) {
                    setCheckOutDate(addDaysIso(val, 1));
                  }
                }}
                required
                className="mt-1 w-full rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/50 px-3 py-2 text-sm focus:border-[#123D35] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#26332F]/75">
                Check-out Date
              </label>
              <input
                type="date"
                min={checkInDate ? addDaysIso(checkInDate, 1) : addDaysIso(today, 1)}
                value={checkOutDate}
                onChange={(e) => setCheckOutDate(e.target.value)}
                required
                className="mt-1 w-full rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/50 px-3 py-2 text-sm focus:border-[#123D35] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#26332F]/75">Guests</label>
              <input
                type="number"
                min="1"
                max={room?.capacity || 10}
                value={guestCount}
                onChange={(e) => setGuestCount(e.target.value)}
                required
                className="mt-1 w-full rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/50 px-3 py-2 text-sm focus:border-[#123D35] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#26332F]/75">Category</label>
              <select
                value={searchCategory}
                onChange={(e) => setSearchCategory(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/50 px-3 py-2 text-sm focus:border-[#123D35] focus:bg-white focus:outline-none"
              >
                <option value="ALL">All Categories</option>
                <option value="Standard">Standard</option>
                <option value="Deluxe">Deluxe</option>
                <option value="Suite">Suite</option>
                <option value="Family">Family</option>
              </select>
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                disabled={searchingRooms}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#123D35] px-4 py-2.5 text-sm font-semibold text-[#F7F4ED] transition hover:bg-[#0E2F29] disabled:opacity-60"
              >
                <Search className="h-4 w-4" />
                {searchingRooms ? 'Searching...' : 'Search Rooms'}
              </button>
            </div>
          </div>

          {searchError && (
            <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {searchError}
            </p>
          )}
        </form>

        {/* Available Rooms Search Results (when searched or no room pre-selected) */}
        {availableRooms !== null && (
          <div className="mb-8 rounded-2xl border border-[#E8E2D6] bg-white p-5 shadow-sm">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-[#123D35]">
                  Available Room Options ({availableRooms.length})
                </h2>
                <p className="text-xs text-[#26332F]/70">
                  Showing rooms free from {formatUtcDate(checkInDate)} to{' '}
                  {formatUtcDate(checkOutDate)} for {guestCount} guest(s).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAvailableRooms(null)}
                className="text-xs font-semibold text-[#123D35] hover:underline"
              >
                Hide Results
              </button>
            </div>

            {availableRooms.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#E8E2D6] bg-[#F7F4ED]/60 p-6 text-center text-sm text-[#26332F]/75">
                No rooms match your selected dates and guest count. Try adjusting your dates or
                splitting guests across rooms.
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {availableRooms.map((item) => {
                  const active = Number(selectedRoomId) === Number(item.id);
                  const imgUrl = resolveRoomImageUrl(
                    item.images?.find((i) => i.isPrimary)?.imageUrl || item.images?.[0]?.imageUrl
                  );
                  return (
                    <div
                      key={item.id}
                      className={`flex flex-col justify-between overflow-hidden rounded-xl border transition ${
                        active
                          ? 'border-[#123D35] bg-[#F7F4ED]/60 ring-2 ring-[#123D35]'
                          : 'border-[#E8E2D6] bg-white hover:border-[#C5A46D]'
                      }`}
                    >
                      <div>
                        <div className="relative h-36 w-full bg-[#F7F4ED]">
                          <img
                            src={imgUrl}
                            alt={item.title}
                            onError={(e) => {
                              e.currentTarget.src = FALLBACK_ROOM_IMAGE;
                            }}
                            className="h-full w-full object-cover"
                          />
                          <span className="absolute right-2.5 top-2.5 rounded-full bg-[#123D35]/90 px-2.5 py-0.5 text-[11px] font-semibold text-[#F7F4ED]">
                            {item.category}
                          </span>
                        </div>
                        <div className="p-4">
                          <p className="text-xs font-medium text-[#26332F]/65">
                            Room #{item.roomNumber} · Up to {item.capacity} Guests
                          </p>
                          <h3 className="mt-0.5 font-bold text-[#123D35]">{item.title}</h3>
                          <p className="mt-1 text-xs text-[#26332F]/75">
                            {formatLkr(item.pricePerNight)} / night · Est.{' '}
                            <strong className="text-[#123D35]">
                              {formatLkr(item.estimatedTotal)}
                            </strong>
                          </p>
                          {item.pendingRequestsCount > 0 && (
                            <p className="mt-1 text-[11px] font-medium text-amber-700">
                              {item.pendingRequestsCount} pending request(s) awaiting staff review
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="border-t border-[#E8E2D6] px-4 py-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedRoomId(item.id);
                            setCreatedBooking(null);
                            navigate(`/rooms/${item.id}/book`, { replace: true });
                          }}
                          className={`w-full rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                            active
                              ? 'bg-[#C5A46D] text-[#26332F]'
                              : 'bg-[#123D35] text-[#F7F4ED] hover:bg-[#0E2F29]'
                          }`}
                        >
                          {active ? 'Selected for Booking' : 'Select This Room'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Booking Confirmation Banner */}
        {createdBooking ? (
          <div className="mx-auto max-w-2xl rounded-2xl border border-emerald-200 bg-white p-8 shadow-md">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                  Request Received · Pending Staff Review
                </p>
                <h2 className="font-serif text-2xl font-bold text-[#123D35]">
                  Booking Request Submitted!
                </h2>
              </div>
            </div>

            <div className="mt-6 grid gap-4 rounded-xl border border-[#E8E2D6] bg-[#F7F4ED] p-5 sm:grid-cols-2">
              <div>
                <p className="text-xs text-[#26332F]/65">Booking Reference</p>
                <p className="mt-0.5 font-mono text-lg font-bold text-[#123D35]">
                  {createdBooking.bookingReference}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#26332F]/65">Status</p>
                <span className="mt-1 inline-flex rounded-full border border-amber-200 bg-amber-50 px-3 py-0.5 text-xs font-semibold text-amber-800">
                  {createdBooking.status}
                </span>
              </div>
              <div>
                <p className="text-xs text-[#26332F]/65">Room</p>
                <p className="mt-0.5 text-sm font-semibold text-[#26332F]">
                  #{createdBooking.room?.roomNumber} · {createdBooking.room?.title}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#26332F]/65">Stay Dates</p>
                <p className="mt-0.5 text-sm font-semibold text-[#26332F]">
                  {formatUtcDate(createdBooking.checkInDate)} →{' '}
                  {formatUtcDate(createdBooking.checkOutDate)} ({createdBooking.nights} nights)
                </p>
              </div>
              <div>
                <p className="text-xs text-[#26332F]/65">Guests</p>
                <p className="mt-0.5 text-sm font-semibold text-[#26332F]">
                  {createdBooking.guestCount} Guest(s)
                </p>
              </div>
              <div>
                <p className="text-xs text-[#26332F]/65">Estimated Total</p>
                <p className="mt-0.5 text-base font-bold text-[#123D35]">
                  {formatLkr(createdBooking.totalPrice)}
                </p>
              </div>
            </div>

            <p className="mt-4 text-xs leading-relaxed text-[#26332F]/75">
              Our reservations team will verify availability and confirm your booking shortly. You
              will receive an in-app notification and email once confirmed.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/customer/room-bookings"
                className="rounded-xl bg-[#123D35] px-5 py-2.5 text-sm font-semibold text-[#F7F4ED] transition hover:bg-[#0E2F29]"
              >
                Track Booking Status
              </Link>
              <button
                type="button"
                onClick={() => setCreatedBooking(null)}
                className="rounded-xl border border-[#E8E2D6] bg-white px-5 py-2.5 text-sm font-semibold text-[#26332F] hover:bg-[#F7F4ED]"
              >
                Book Another Stay
              </button>
            </div>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-12">
            {/* Left 7 Cols: Selected Room Showcase + Guest & Booking Form */}
            <div className="space-y-6 lg:col-span-7">
              {/* Room Details Card */}
              {roomLoading ? (
                <div className="h-72 animate-pulse rounded-2xl border border-[#E8E2D6] bg-white" />
              ) : roomError || !room ? (
                <div className="rounded-2xl border border-amber-200 bg-white p-6 shadow-sm">
                  <p className="font-semibold text-[#123D35]">
                    {roomError || 'No specific room selected yet.'}
                  </p>
                  <p className="mt-1 text-sm text-[#26332F]/75">
                    Use the availability search bar above to find and select an available room, or{' '}
                    <Link to="/rooms" className="font-semibold text-[#123D35] underline">
                      browse all rooms
                    </Link>
                    .
                  </p>
                  <button
                    type="button"
                    onClick={() => handleSearchAvailableRooms()}
                    className="mt-4 rounded-xl bg-[#123D35] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0E2F29]"
                  >
                    Show Available Rooms for Selected Dates
                  </button>
                </div>
              ) : (
                <div className="overflow-hidden rounded-2xl border border-[#E8E2D6] bg-white shadow-sm">
                  <div className="grid sm:grid-cols-5">
                    <div className="relative h-56 bg-[#F7F4ED] sm:col-span-2 sm:h-auto">
                      <img
                        src={primaryImage}
                        alt={room.title}
                        onError={(e) => {
                          e.currentTarget.src = FALLBACK_ROOM_IMAGE;
                        }}
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute left-3 top-3 rounded-full bg-[#123D35]/90 px-3 py-1 text-xs font-semibold text-[#F7F4ED]">
                        {room.category}
                      </span>
                    </div>
                    <div className="p-5 sm:col-span-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wider text-[#C5A46D]">
                            Room #{room.roomNumber}
                          </p>
                          <h2 className="mt-0.5 font-serif text-xl font-bold text-[#123D35]">
                            {room.title}
                          </h2>
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-[#26332F]/60">Nightly Rate</p>
                          <p className="text-lg font-bold text-[#123D35]">
                            {formatLkr(room.pricePerNight)}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-3 text-xs text-[#26332F]/75">
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5 text-[#123D35]" />
                          Max {room.capacity} Guests
                        </span>
                        {room.bedType && (
                          <span className="inline-flex items-center gap-1">
                            <BedDouble className="h-3.5 w-3.5 text-[#123D35]" />
                            {room.bedType}
                          </span>
                        )}
                      </div>

                      <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-[#26332F]/80">
                        {room.description}
                      </p>

                      {Array.isArray(room.amenities) && room.amenities.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {room.amenities.slice(0, 6).map((a, idx) => (
                            <span
                              key={`${a}-${idx}`}
                              className="rounded-md border border-[#E8E2D6] bg-[#F7F4ED] px-2 py-0.5 text-[11px] font-medium text-[#26332F]"
                            >
                              {a}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Live Availability Status Strip */}
              {room && (
                <div className="rounded-2xl border border-[#E8E2D6] bg-white p-5 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="flex items-center gap-2 text-sm font-bold text-[#123D35]">
                      <Clock className="h-4 w-4 text-[#C5A46D]" />
                      Live Availability Status
                    </h3>
                    <button
                      type="button"
                      onClick={() =>
                        checkSelectedRoomAvailability(selectedRoomId, checkInDate, checkOutDate)
                      }
                      disabled={checkingAvailability}
                      className="text-xs font-semibold text-[#123D35] hover:underline disabled:opacity-50"
                    >
                      {checkingAvailability ? 'Checking...' : 'Re-check Dates'}
                    </button>
                  </div>

                  {availabilityError && (
                    <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
                      {availabilityError}
                    </div>
                  )}

                  {availability && !availabilityError && (
                    <div
                      className={`mt-3 rounded-xl border p-4 text-xs ${
                        availability.available
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                          : 'border-rose-200 bg-rose-50 text-rose-900'
                      }`}
                    >
                      {availability.available ? (
                        <div className="flex items-start gap-2.5">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                          <div>
                            <p className="font-semibold">
                              Available for {formatUtcDate(availability.checkInDate)} –{' '}
                              {formatUtcDate(availability.checkOutDate)} ({availability.nights}{' '}
                              {availability.nights === 1 ? 'night' : 'nights'})
                            </p>
                            {availability.pendingRequestsCount > 0 && (
                              <p className="mt-1 text-emerald-800/80">
                                Note: {availability.pendingRequestsCount} other pending request(s)
                                exist for overlapping dates. Staff confirm requests in order of
                                review.
                              </p>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-start gap-2.5">
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" />
                          <div>
                            <p className="font-semibold">Not Available for Selected Dates</p>
                            <p className="mt-1">{availability.unavailableReason}</p>
                            {availability.conflictingDates?.length > 0 && (
                              <ul className="mt-1.5 list-disc pl-4">
                                {availability.conflictingDates.map((c, idx) => (
                                  <li key={idx}>
                                    Reserved: {formatUtcDate(c.checkInDate)} –{' '}
                                    {formatUtcDate(c.checkOutDate)}
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Guest Details & Booking Request Form */}
              <div className="rounded-2xl border border-[#E8E2D6] bg-white p-6 shadow-sm">
                <h3 className="font-serif text-xl font-bold text-[#123D35]">
                  Guest Details &amp; Stay Preferences
                </h3>
                <p className="mt-1 text-xs text-[#26332F]/70">
                  Your booking request starts as <strong>PENDING</strong> to prevent double-booking
                  until hotel staff confirm it.
                </p>

                {authLoading ? (
                  <p className="mt-5 text-sm text-[#26332F]/70">Checking your session...</p>
                ) : !isAuthenticated ? (
                  <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                    <p className="font-semibold">Customer Sign-In Required</p>
                    <p className="mt-1 text-xs">
                      Please log in with a customer account to submit your booking request and
                      track status updates.
                    </p>
                    <Link
                      to="/login"
                      state={{ from: `/rooms/${selectedRoomId || 1}/book` }}
                      className="mt-3 inline-flex rounded-xl bg-[#123D35] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0E2F29]"
                    >
                      Sign In to Continue
                    </Link>
                  </div>
                ) : user?.role?.name !== 'CUSTOMER' ? (
                  <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                    Signed in as <strong>{user?.role?.name}</strong>. Customer room booking
                    requests must be submitted using a Customer account.
                  </div>
                ) : (
                  <form onSubmit={handleSubmitBooking} className="mt-5 space-y-5">
                    {/* Guest Account Snapshot */}
                    <div className="rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/70 p-4">
                      <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#123D35]">
                        <UserCheck className="h-3.5 w-3.5 text-[#C5A46D]" />
                        Primary Guest Information
                      </p>
                      <div className="mt-2 grid gap-2 text-xs sm:grid-cols-2">
                        <div>
                          <span className="text-[#26332F]/60">Guest Name:</span>{' '}
                          <strong className="text-[#26332F]">
                            {user?.customer
                              ? `${user.customer.firstName} ${user.customer.lastName}`
                              : user?.email}
                          </strong>
                        </div>
                        <div>
                          <span className="text-[#26332F]/60">Email:</span>{' '}
                          <strong className="text-[#26332F]">{user?.email}</strong>
                        </div>
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-3">
                      <label className="block text-xs font-semibold text-[#26332F]/80">
                        Check-in Date
                        <input
                          required
                          type="date"
                          min={today}
                          value={checkInDate}
                          onChange={(e) => {
                            const val = e.target.value;
                            setCheckInDate(val);
                            if (checkOutDate && val >= checkOutDate) {
                              setCheckOutDate(addDaysIso(val, 1));
                            }
                          }}
                          className="mt-1 block w-full rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/50 px-3 py-2 text-sm focus:border-[#123D35] focus:bg-white focus:outline-none"
                        />
                      </label>

                      <label className="block text-xs font-semibold text-[#26332F]/80">
                        Check-out Date
                        <input
                          required
                          type="date"
                          min={checkInDate ? addDaysIso(checkInDate, 1) : addDaysIso(today, 1)}
                          value={checkOutDate}
                          onChange={(e) => setCheckOutDate(e.target.value)}
                          className="mt-1 block w-full rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/50 px-3 py-2 text-sm focus:border-[#123D35] focus:bg-white focus:outline-none"
                        />
                      </label>

                      <label className="block text-xs font-semibold text-[#26332F]/80">
                        Number of Guests {room?.capacity ? `(Max ${room.capacity})` : ''}
                        <input
                          required
                          min="1"
                          max={room?.capacity || 10}
                          type="number"
                          value={guestCount}
                          onChange={(e) => setGuestCount(e.target.value)}
                          className="mt-1 block w-full rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/50 px-3 py-2 text-sm focus:border-[#123D35] focus:bg-white focus:outline-none"
                        />
                      </label>
                    </div>

                    {/* Promo Code (Member 8 Integration) */}
                    <div>
                      <p className="mb-1.5 text-xs font-semibold text-[#26332F]/80">
                        Promotional Code (Optional)
                      </p>
                      <PromoCodeInput
                        service="ROOMS"
                        amount={pricing.subtotal}
                        onChange={setPromo}
                      />
                    </div>

                    <label className="block text-xs font-semibold text-[#26332F]/80">
                      Special Requests / Arrival Notes (Optional)
                      <textarea
                        rows="3"
                        maxLength="2000"
                        placeholder="Early check-in request, airport pickup, extra pillows, dietary notes..."
                        value={specialRequests}
                        onChange={(e) => setSpecialRequests(e.target.value)}
                        className="mt-1 block w-full rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/50 px-3 py-2 text-sm focus:border-[#123D35] focus:bg-white focus:outline-none"
                      />
                    </label>

                    {submitError && (
                      <div
                        role="alert"
                        className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700"
                      >
                        {submitError}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={submitting || !room || (availability && !availability.available)}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#123D35] px-5 py-3 text-sm font-semibold text-[#F7F4ED] shadow-sm transition hover:bg-[#0E2F29] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <CalendarCheck className="h-4 w-4 text-[#C5A46D]" />
                      {submitting ? 'Submitting Booking Request...' : 'Submit Booking Request'}
                    </button>
                  </form>
                )}
              </div>
            </div>

            {/* Right 5 Cols: Luxury Quotation Summary */}
            <div className="lg:col-span-5">
              <div className="sticky top-6 space-y-4">
                <div className="overflow-hidden rounded-2xl bg-[#123D35] p-6 text-[#F7F4ED] shadow-lg">
                  <div className="flex items-center justify-between border-b border-white/15 pb-4">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C5A46D]">
                        Reservation Summary
                      </p>
                      <h3 className="mt-1 font-serif text-xl font-bold text-white">
                        {room ? room.title : 'Select a Room'}
                      </h3>
                    </div>
                    <BedDouble className="h-5 w-5 text-[#C5A46D]" />
                  </div>

                  <div className="mt-4 space-y-3 text-sm">
                    <div className="flex items-center justify-between text-white/80">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-4 w-4 text-[#C5A46D]" />
                        Check-in
                      </span>
                      <span className="font-semibold text-white">
                        {checkInDate ? formatUtcDate(checkInDate) : '—'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-white/80">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-4 w-4 text-[#C5A46D]" />
                        Check-out
                      </span>
                      <span className="font-semibold text-white">
                        {checkOutDate ? formatUtcDate(checkOutDate) : '—'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-white/80">
                      <span>Duration</span>
                      <span className="font-semibold text-white">
                        {nights} {nights === 1 ? 'Night' : 'Nights'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-white/80">
                      <span>Guests</span>
                      <span className="font-semibold text-white">{guestCount} Guest(s)</span>
                    </div>
                  </div>

                  <div className="mt-5 space-y-2 border-t border-white/15 pt-4 text-sm">
                    <div className="flex justify-between text-white/80">
                      <span>
                        {formatLkr(pricing.rate)} × {nights} night(s)
                      </span>
                      <span>{formatLkr(pricing.subtotal)}</span>
                    </div>
                    {promo && (
                      <div className="flex justify-between text-emerald-300">
                        <span>Promo ({promo.promoCode})</span>
                        <span>-{formatLkr(pricing.discount)}</span>
                      </div>
                    )}
                    <div className="flex items-baseline justify-between border-t border-white/15 pt-3">
                      <span className="text-sm font-semibold text-white">Estimated Total</span>
                      <span className="text-2xl font-bold text-[#C5A46D]">
                        {formatLkr(pricing.total)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 rounded-xl bg-white/10 p-3.5 text-xs leading-relaxed text-white/85">
                    <p className="flex items-center gap-1.5 font-semibold text-[#C5A46D]">
                      <ShieldCheck className="h-4 w-4" />
                      Availability Verified by Front Desk
                    </p>
                    <p className="mt-1">
                      Your request starts as <strong>PENDING</strong>. Our front desk verifies room
                      availability and confirms your stay before payment is required.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Guest Reviews for the Selected Room */}
        {room?.id && (
          <div className="mt-8">
            <GuestReviewsSection roomId={room.id} subjectLabel={room.title} />
          </div>
        )}
      </div>
    </div>
  );
}
