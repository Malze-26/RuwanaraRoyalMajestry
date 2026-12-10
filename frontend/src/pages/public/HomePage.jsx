import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BedDouble,
  CalendarDays,
  CheckCircle2,
  Clock,
  MapPin,
  Phone,
  Sparkles,
  Tag,
  Users,
  Utensils,
  Waves,
} from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import { getFaqs, getHome } from '../../api/publicApi';
import roomApi from '../../api/roomApi';
import HeroSlider from '../../components/public/HeroSlider';
import Highlights from '../../components/public/Highlights';
import Testimonials from '../../components/public/Testimonials';
import FacilityPreviewCard from '../../components/public/FacilityPreviewCard';
import OfferBanner from '../../components/public/OfferBanner';
import FaqAccordion from '../../components/public/FaqAccordion';
import SectionTitle from '../../components/public/SectionTitle';
import { Loader, ErrorMessage } from '../../components/public/StatusViews';

const EXPERIENCE_TABS = [
  {
    id: 'weddings',
    label: 'Grand Weddings',
    icon: Sparkles,
    eyebrow: 'King’s Court & Queen’s Court',
    title: 'Iconic Sri Lankan Weddings & Corporate Galas',
    description:
      'Celebrate in our pillarless air-conditioned banquet halls with Silver, Gold, and Platinum per-plate packages, bespoke floral staging, and traditional Poruwa ceremony coordination.',
    image: '/images/hotel/ballroom-gold-chandeliers.jpg',
    bullets: [
      'Up to 350+ guests with live date & time slot availability',
      'Curated Poruwa, Ashtaka & Wes Dancers add-on services',
      'Dedicated banquet team with tailored quotations',
    ],
    ctaLabel: 'Explore Halls & Packages',
    ctaTo: '/halls',
  },
  {
    id: 'dining',
    label: 'Fine Dining & Bar',
    icon: Utensils,
    eyebrow: 'The Royal Pavilion & Poolside Bar',
    title: 'Local Sri Lankan, Indian, Asian & Seafood Cuisine',
    description:
      'Enjoy family-friendly indoor or terrace dining serving continental, à la carte & Asian breakfasts, Sri Lankan rice & curry, Indian classics, fresh seafood, and pool bar refreshments.',
    image: '/images/hotel/banquet-table-setting.jpg',
    bullets: [
      'Continental, à la carte & Asian breakfast options',
      'Local, Indian, Asian & fresh seafood specialties',
      'Poolside bar, 24-hour room service & special diet menus',
    ],
    ctaLabel: 'View Restaurant & Bar Menus',
    ctaTo: '/dining',
  },
  {
    id: 'wellness',
    label: 'Pool & Courtyard',
    icon: Waves,
    eyebrow: 'Central Pool Deck & Garden Terrace',
    title: 'Year-Round Outdoor Pool, Kids’ Pool & Fireplace Lounge',
    description:
      'Relax beside our central outdoor swimming pool and dedicated kids’ pool, unwind on the sun terrace or garden lounge, and gather by the outdoor fireplace at dusk.',
    image: '/images/hotel/pool-deck-balconies.jpg',
    bullets: [
      'Year-round outdoor swimming pool & kids’ pool',
      'Garden, sun terrace, shared lounge & outdoor fireplace',
      'Free Wi-Fi, free private parking & airport shuttle (50 km to CMB)',
    ],
    ctaLabel: 'Discover All Facilities',
    ctaTo: '/facilities',
  },
  {
    id: 'offers',
    label: 'Seasonal Offers',
    icon: Tag,
    eyebrow: 'Exclusive Deals & Promo Codes',
    title: 'Celebrate Every Sri Lankan Season With Special Savings',
    description:
      'Enjoy curated discounts for Christmas, New Year’s Eve, Avurudu getaways, batch reunions, buffet nights, and wedding hall reservations with instant promo codes.',
    image: '/images/hotel/exterior-night-illuminated.jpg',
    bullets: [
      'Verified seasonal promo codes ready to copy',
      'Exclusive room, hall, and dining discounts',
      'Opt in for early-access seasonal promotions',
    ],
    ctaLabel: 'Browse All Offers',
    ctaTo: '/offers',
  },
];

function getTodayIso(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

export default function HomePage() {
  const navigate = useNavigate();
  const { data, loading, error } = useFetch(getHome, []);
  const { data: faqs } = useFetch(getFaqs, []);

  // Live rooms preview for interactive room showcase
  const [rooms, setRooms] = useState([]);
  const [roomFilter, setRoomFilter] = useState('ALL');

  // Interactive quick-planner widget state
  const [plannerMode, setPlannerMode] = useState('room'); // 'room' | 'hall'
  const [checkIn, setCheckIn] = useState(() => getTodayIso(1));
  const [checkOut, setCheckOut] = useState(() => getTodayIso(3));
  const [roomGuests, setRoomGuests] = useState('2');
  const [eventType, setEventType] = useState('WEDDING');
  const [eventDate, setEventDate] = useState(() => getTodayIso(30));
  const [hallGuests, setHallGuests] = useState('200');

  // Interactive experience tab state
  const [activeExperienceId, setActiveExperienceId] = useState('weddings');

  useEffect(() => {
    let active = true;
    roomApi
      .getRooms()
      .then((res) => {
        const list = Array.isArray(res?.data)
          ? res.data
          : Array.isArray(res?.data?.rooms)
          ? res.data.rooms
          : [];
        if (active) setRooms(list);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const roomCategories = useMemo(() => {
    const set = new Set(['ALL']);
    rooms.forEach((r) => {
      if (r.category) set.add(r.category);
    });
    return Array.from(set);
  }, [rooms]);

  const filteredRooms = useMemo(() => {
    const list =
      roomFilter === 'ALL'
        ? rooms
        : rooms.filter((r) => (r.category || '').toLowerCase() === roomFilter.toLowerCase());
    return list.slice(0, 3);
  }, [rooms, roomFilter]);

  const nightCount = useMemo(() => {
    const a = new Date(checkIn);
    const b = new Date(checkOut);
    const diff = Math.round((b - a) / 86400000);
    return Number.isFinite(diff) && diff > 0 ? diff : 0;
  }, [checkIn, checkOut]);

  const activeExperience =
    EXPERIENCE_TABS.find((t) => t.id === activeExperienceId) || EXPERIENCE_TABS[0];

  const handlePlannerSubmit = (e) => {
    e.preventDefault();
    if (plannerMode === 'room') {
      const params = new URLSearchParams({
        checkInDate: checkIn,
        checkOutDate: checkOut,
        guests: String(roomGuests || 1),
        autoSearch: '1',
      });
      navigate(`/rooms/book?${params.toString()}`);
    } else {
      navigate('/halls', { state: { eventType, eventDate, guests: Number(hallGuests) } });
    }
  };

  if (loading) return <Loader fullPage />;
  if (error) return <ErrorMessage message={error} />;

  const { hotelInfo, heroSlides = [], highlights = [], testimonials = [], facilities = [] } = data || {};
  const previewFaqs = Array.isArray(faqs) ? faqs.slice(0, 4) : [];

  return (
    <div className="bg-[#F7F4ED] text-[#26332F]">
      {/* 1. Full-Bleed Interactive Hero Slider */}
      <HeroSlider slides={heroSlides} hotelInfo={hotelInfo} />

      {/* 2. Floating Interactive Quick-Booking & Event Planner Bar */}
      <section className="relative z-20 mx-auto -mt-10 max-w-6xl px-4 sm:px-6">
        <div className="overflow-hidden rounded-2xl border border-[#E8E2D6] bg-white shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8E2D6] bg-[#123D35] px-4 py-2.5 sm:px-6">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPlannerMode('room')}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold uppercase tracking-wider transition sm:text-sm ${
                  plannerMode === 'room'
                    ? 'bg-[#C5A46D] text-[#123D35] shadow-sm'
                    : 'text-[#F7F4ED]/80 hover:bg-white/10 hover:text-white'
                }`}
              >
                <BedDouble className="h-4 w-4" />
                <span>Book a Room</span>
              </button>
              <button
                type="button"
                onClick={() => setPlannerMode('hall')}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold uppercase tracking-wider transition sm:text-sm ${
                  plannerMode === 'hall'
                    ? 'bg-[#C5A46D] text-[#123D35] shadow-sm'
                    : 'text-[#F7F4ED]/80 hover:bg-white/10 hover:text-white'
                }`}
              >
                <CalendarDays className="h-4 w-4" />
                <span>Reserve a Hall</span>
              </button>
            </div>
            {plannerMode === 'room' && nightCount > 0 && (
              <span className="rounded-full border border-[#C5A46D]/50 bg-[#0E2F29] px-3 py-1 text-xs font-medium text-[#C5A46D]">
                {nightCount} {nightCount === 1 ? 'Night' : 'Nights'} Stay
              </span>
            )}
          </div>

          <form onSubmit={handlePlannerSubmit} className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
            {plannerMode === 'room' ? (
              <>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#123D35]">
                  Check-In Date
                  <input
                    type="date"
                    value={checkIn}
                    min={getTodayIso(0)}
                    onChange={(e) => setCheckIn(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/60 px-3.5 py-2.5 text-sm font-normal text-[#26332F] focus:border-[#123D35] focus:bg-white focus:outline-none"
                  />
                </label>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#123D35]">
                  Check-Out Date
                  <input
                    type="date"
                    value={checkOut}
                    min={checkIn}
                    onChange={(e) => setCheckOut(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/60 px-3.5 py-2.5 text-sm font-normal text-[#26332F] focus:border-[#123D35] focus:bg-white focus:outline-none"
                  />
                </label>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#123D35]">
                  Guests
                  <select
                    value={roomGuests}
                    onChange={(e) => setRoomGuests(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/60 px-3.5 py-2.5 text-sm font-normal text-[#26332F] focus:border-[#123D35] focus:bg-white focus:outline-none"
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>
                        {n} {n === 1 ? 'Guest' : 'Guests'}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#123D35] px-5 py-2.5 text-sm font-semibold text-[#F7F4ED] shadow-sm transition hover:bg-[#0E2F29]"
                >
                  <span>Explore Available Rooms</span>
                  <ArrowRight className="h-4 w-4 text-[#C5A46D]" />
                </button>
              </>
            ) : (
              <>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#123D35]">
                  Event Type
                  <select
                    value={eventType}
                    onChange={(e) => setEventType(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/60 px-3.5 py-2.5 text-sm font-normal text-[#26332F] focus:border-[#123D35] focus:bg-white focus:outline-none"
                  >
                    <option value="WEDDING">Wedding &amp; Reception</option>
                    <option value="CONFERENCE">Corporate Conference</option>
                    <option value="BANQUET">Grand Banquet / Gala</option>
                    <option value="MULTI_PURPOSE">Homecoming / Private Event</option>
                  </select>
                </label>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#123D35]">
                  Preferred Event Date
                  <input
                    type="date"
                    value={eventDate}
                    min={getTodayIso(0)}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/60 px-3.5 py-2.5 text-sm font-normal text-[#26332F] focus:border-[#123D35] focus:bg-white focus:outline-none"
                  />
                </label>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#123D35]">
                  Expected Guests
                  <input
                    type="number"
                    min="20"
                    max="600"
                    step="10"
                    value={hallGuests}
                    onChange={(e) => setHallGuests(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/60 px-3.5 py-2.5 text-sm font-normal text-[#26332F] focus:border-[#123D35] focus:bg-white focus:outline-none"
                  />
                </label>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#123D35] px-5 py-2.5 text-sm font-semibold text-[#F7F4ED] shadow-sm transition hover:bg-[#0E2F29]"
                >
                  <span>Check Hall Availability</span>
                  <ArrowRight className="h-4 w-4 text-[#C5A46D]" />
                </button>
              </>
            )}
          </form>
        </div>
      </section>

      {/* 3. Welcome & Live Resort Snapshot */}
      {hotelInfo && (
        <section className="mx-auto max-w-6xl px-4 pb-10 pt-16 text-center sm:px-6">
          <SectionTitle
            eyebrow="Welcome to Sanctuary"
            title={hotelInfo.name}
            subtitle={hotelInfo.tagline}
          />
          <div className="mt-6 flex flex-wrap justify-center gap-3 text-xs font-medium text-[#26332F] sm:text-sm">
            {hotelInfo.checkInTime && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E2D6] bg-white px-4 py-1.5 shadow-xs">
                <Clock className="h-4 w-4 text-[#C5A46D]" />
                Check-in from <strong className="text-[#123D35]">{hotelInfo.checkInTime}</strong>
              </span>
            )}
            {hotelInfo.checkOutTime && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E2D6] bg-white px-4 py-1.5 shadow-xs">
                <Clock className="h-4 w-4 text-[#C5A46D]" />
                Check-out by <strong className="text-[#123D35]">{hotelInfo.checkOutTime}</strong>
              </span>
            )}
            {hotelInfo.city && (
              <Link
                to="/contact"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E2D6] bg-white px-4 py-1.5 shadow-xs transition hover:border-[#C5A46D]"
              >
                <MapPin className="h-4 w-4 text-[#C5A46D]" />
                <span>
                  {hotelInfo.city}, {hotelInfo.country}
                </span>
              </Link>
            )}
            {hotelInfo.phone1 && (
              <a
                href={`tel:${hotelInfo.phone1.replace(/\s+/g, '')}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E2D6] bg-white px-4 py-1.5 shadow-xs transition hover:border-[#C5A46D]"
              >
                <Phone className="h-4 w-4 text-[#C5A46D]" />
                <span>{hotelInfo.phone1}</span>
              </a>
            )}
          </div>
        </section>
      )}

      {/* 4. Interactive Featured Rooms Showcase (Live from DB) */}
      {rooms.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[#C5A46D]">
                Accommodations
              </p>
              <h2 className="mt-1 font-display text-3xl font-semibold text-[#123D35]">
                Featured Rooms &amp; Suites
              </h2>
            </div>

            <div className="flex flex-wrap gap-2">
              {roomCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setRoomFilter(cat)}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                    roomFilter === cat
                      ? 'bg-[#123D35] text-[#F7F4ED] shadow-sm'
                      : 'border border-[#E8E2D6] bg-white text-[#26332F] hover:border-[#C5A46D]'
                  }`}
                >
                  {cat === 'ALL' ? 'All Rooms' : cat}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredRooms.map((room) => {
              const img =
                room.images?.find((i) => i.isPrimary)?.imageUrl ||
                room.images?.[0]?.imageUrl ||
                '/images/hotel/deluxe-room-bed.jpg';
              return (
                <div
                  key={room.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-[#E8E2D6] bg-white shadow-sm transition hover:-translate-y-1 hover:border-[#C5A46D] hover:shadow-lg"
                >
                  <div className="relative h-56 overflow-hidden bg-[#F7F4ED]">
                    <img
                      src={img}
                      alt={room.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    <span className="absolute left-3 top-3 rounded-full bg-[#123D35]/90 px-3 py-1 text-xs font-semibold text-[#F7F4ED]">
                      {room.category}
                    </span>
                    <span className="absolute right-3 top-3 rounded-full border border-[#C5A46D]/60 bg-white/95 px-2.5 py-0.5 text-xs font-semibold text-[#123D35]">
                      {room.status}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="flex items-center justify-between text-xs text-[#26332F]/70">
                        <span>Room #{room.roomNumber}</span>
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5 text-[#C5A46D]" />
                          Up to {room.capacity} Guests
                        </span>
                      </div>
                      <h3 className="mt-1.5 font-display text-xl font-semibold text-[#123D35]">
                        {room.title}
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-sm text-[#26332F]/75">
                        {room.description}
                      </p>
                    </div>
                    <div className="mt-5 flex items-center justify-between border-t border-[#E8E2D6] pt-4">
                      <div>
                        <span className="text-xs text-[#26332F]/60">Nightly Rate</span>
                        <p className="text-base font-bold text-[#123D35]">
                          LKR {Number(room.pricePerNight || 0).toLocaleString()}
                        </p>
                      </div>
                      <Link
                        to={`/rooms/${room.id}/book`}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#123D35] px-4 py-2 text-xs font-semibold text-[#F7F4ED] transition hover:bg-[#0E2F29]"
                      >
                        <span>Book Now</span>
                        <ArrowRight className="h-3.5 w-3.5 text-[#C5A46D]" />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-8 text-center">
            <Link
              to="/rooms"
              className="inline-flex items-center gap-2 rounded-xl border border-[#123D35] px-6 py-2.5 text-sm font-semibold text-[#123D35] transition hover:bg-[#123D35] hover:text-[#F7F4ED]"
            >
              <span>View All {rooms.length} Rooms &amp; Suites</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      )}

      {/* 5. Interactive Signature Experiences Switcher */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionTitle
            eyebrow="Curated Experiences"
            title="Discover Ruwanara Royal Majestry"
            subtitle="Switch between our signature offerings to explore stays, celebrations, dining, and wellness."
          />

          <div className="mt-8 flex flex-wrap justify-center gap-2.5">
            {EXPERIENCE_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = tab.id === activeExperience.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveExperienceId(tab.id)}
                  className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition ${
                    isActive
                      ? 'bg-[#123D35] text-[#F7F4ED] shadow-md ring-2 ring-[#C5A46D]/60'
                      : 'border border-[#E8E2D6] bg-[#F7F4ED] text-[#26332F] hover:border-[#C5A46D]'
                  }`}
                >
                  <Icon className={`h-4 w-4 ${isActive ? 'text-[#C5A46D]' : 'text-[#123D35]'}`} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-8 grid overflow-hidden rounded-3xl border border-[#E8E2D6] bg-[#F7F4ED] shadow-sm lg:grid-cols-2">
            <div className="relative h-72 lg:h-auto">
              <img
                src={activeExperience.image}
                alt={activeExperience.title}
                className="h-full w-full object-cover transition duration-500"
              />
            </div>
            <div className="flex flex-col justify-center p-8 lg:p-12">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#C5A46D]">
                {activeExperience.eyebrow}
              </p>
              <h3 className="mt-2 font-display text-2xl font-semibold text-[#123D35] sm:text-3xl">
                {activeExperience.title}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#26332F]/80 sm:text-base">
                {activeExperience.description}
              </p>
              <ul className="mt-5 space-y-2.5">
                {activeExperience.bullets.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-[#26332F]">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#C5A46D]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-7">
                <Link
                  to={activeExperience.ctaTo}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#123D35] px-6 py-3 text-sm font-semibold text-[#F7F4ED] transition hover:bg-[#0E2F29]"
                >
                  <span>{activeExperience.ctaLabel}</span>
                  <ArrowRight className="h-4 w-4 text-[#C5A46D]" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Live Seasonal Offers Carousel (Member 8) */}
      <OfferBanner />

      {/* 7. Facilities Preview */}
      {facilities.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <SectionTitle
            eyebrow="Facilities"
            title="Relax &amp; Enjoy"
            subtitle="Everything you need for a comfortable and restorative stay."
          />
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {facilities.map((facility) => (
              <FacilityPreviewCard key={facility.id} facility={facility} />
            ))}
          </div>
          <div className="mt-8 text-center">
            <Link
              to="/facilities"
              className="inline-flex items-center gap-2 rounded-xl border border-[#123D35] px-5 py-2.5 text-sm font-semibold text-[#123D35] transition hover:bg-[#123D35] hover:text-[#F7F4ED]"
            >
              <span>View All Facilities</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      )}

      {/* 8. Why Stay With Us Highlights */}
      <Highlights items={highlights} />

      {/* 9. Guest Reviews */}
      <Testimonials items={testimonials} />

      {/* 10. Interactive Quick FAQs Preview */}
      {previewFaqs.length > 0 && (
        <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
          <SectionTitle
            eyebrow="Helpful Answers"
            title="Frequently Asked Questions"
            subtitle="Everything you should know about booking rooms, halls, and seasonal offers."
          />
          <div className="mt-8">
            <FaqAccordion items={previewFaqs} />
          </div>
          <div className="mt-6 text-center">
            <Link
              to="/faqs"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#123D35] transition hover:text-[#C5A46D]"
            >
              <span>Read all FAQs</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      )}

      {/* 11. Closing Luxury CTA Banner */}
      <section className="bg-gradient-to-r from-[#0E2F29] via-[#123D35] to-[#1B5247] py-16 text-center text-[#F7F4ED]">
        <div className="mx-auto max-w-3xl px-4">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#C5A46D]">
            Begin Your Journey
          </p>
          <h2 className="mt-2 font-display text-3xl font-semibold text-white sm:text-4xl">
            Ready for an Unforgettable Stay or Celebration?
          </h2>
          <p className="mt-3 text-[#F7F4ED]/80">
            Reserve a luxury room, request a custom wedding quotation, or speak directly with our
            hospitality team today.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-4">
            <Link
              to="/rooms"
              className="rounded-xl bg-[#C5A46D] px-6 py-3 text-sm font-semibold text-[#123D35] shadow-sm transition hover:bg-[#d4b782]"
            >
              Book a Room
            </Link>
            <Link
              to="/halls"
              className="rounded-xl border border-[#C5A46D]/70 px-6 py-3 text-sm font-semibold text-[#F7F4ED] transition hover:bg-white/10"
            >
              Reserve a Hall
            </Link>
            <Link
              to="/contact"
              className="rounded-xl border border-white/40 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              Contact Us
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
