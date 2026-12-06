import { Link } from 'react-router-dom';
import { BedDouble, CalendarDays, Utensils, Tag } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import { getHome } from '../../api/publicApi';
import HeroSlider from '../../components/public/HeroSlider';
import Highlights from '../../components/public/Highlights';
import Testimonials from '../../components/public/Testimonials';
import FacilityPreviewCard from '../../components/public/FacilityPreviewCard';
import SectionTitle from '../../components/public/SectionTitle';
import { Loader, ErrorMessage } from '../../components/public/StatusViews';

const QUICK_LINKS = [
  { title: 'Rooms & Suites', desc: 'Browse categories and availability', to: '/rooms', Icon: BedDouble },
  { title: 'Wedding & Conference Halls', desc: 'View halls, packages and services', to: '/halls', Icon: CalendarDays },
  { title: 'Restaurant & Bar', desc: 'Explore menus and dining hours', to: '/dining', Icon: Utensils },
  { title: 'Offers & Promotions', desc: 'Seasonal hotel and event deals', to: '/offers', Icon: Tag },
];

export default function HomePage() {
  const { data, loading, error } = useFetch(getHome, []);

  if (loading) return <Loader fullPage />;
  if (error) return <ErrorMessage message={error} />;

  const { hotelInfo, heroSlides, highlights, testimonials, facilities } = data;

  return (
    <div>
      <HeroSlider slides={heroSlides} hotelInfo={hotelInfo} />

      {hotelInfo && (
        <section className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6">
          <SectionTitle
            eyebrow="Welcome"
            title={`Welcome to ${hotelInfo.name}`}
            subtitle={hotelInfo.tagline}
          />
          {(hotelInfo.checkInTime || hotelInfo.checkOutTime) && (
            <div className="mt-6 flex flex-wrap justify-center gap-3 text-sm">
              {hotelInfo.checkInTime && (
                <span className="rounded-full border border-hotel-beige bg-white px-4 py-1.5">
                  Check-in from <strong>{hotelInfo.checkInTime}</strong>
                </span>
              )}
              {hotelInfo.checkOutTime && (
                <span className="rounded-full border border-hotel-beige bg-white px-4 py-1.5">
                  Check-out by <strong>{hotelInfo.checkOutTime}</strong>
                </span>
              )}
            </div>
          )}
        </section>
      )}

      <Highlights items={highlights} />

      {facilities.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <SectionTitle
            eyebrow="Facilities"
            title="Relax and Enjoy"
            subtitle="Everything you need for a comfortable stay."
          />
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {facilities.map((facility) => (
              <FacilityPreviewCard key={facility.id} facility={facility} />
            ))}
          </div>
          <div className="mt-8 text-center">
            <Link
              to="/facilities"
              className="inline-block rounded-md border border-hotel-emerald px-5 py-2.5 text-sm font-semibold text-hotel-emerald transition hover:bg-hotel-emerald hover:text-white"
            >
              View All Facilities
            </Link>
          </div>
        </section>
      )}

      <Testimonials items={testimonials} />

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <SectionTitle eyebrow="Plan Your Stay" title="Explore the Hotel" />
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {QUICK_LINKS.map(({ title, desc, to, Icon }) => (
            <Link
              key={to}
              to={to}
              className="rounded-lg border border-hotel-beige bg-white p-5 transition hover:border-hotel-gold hover:shadow-md"
            >
              <Icon className="h-6 w-6 text-hotel-gold" aria-hidden="true" />
              <h3 className="mt-3 font-semibold text-hotel-charcoal">{title}</h3>
              <p className="mt-1 text-sm text-hotel-charcoal/70">{desc}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="bg-hotel-emerald py-14 text-center text-white">
        <div className="mx-auto max-w-3xl px-4">
          <h2 className="font-display text-3xl font-semibold">Ready for an Unforgettable Stay?</h2>
          <p className="mt-3 text-white/80">Book a room or get in touch with our team today.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-4">
            <Link
              to="/rooms"
              className="rounded-md bg-hotel-gold px-6 py-2.5 text-sm font-semibold text-hotel-emerald transition hover:bg-hotel-gold-dark"
            >
              Book a Room
            </Link>
            <Link
              to="/contact"
              className="rounded-md border border-white/60 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              Contact Us
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
