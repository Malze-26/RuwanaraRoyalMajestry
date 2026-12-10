import { useState } from 'react';
import { Waves, Sparkles, Dumbbell, Car, Gamepad2, Building2 } from 'lucide-react';

const LABELS = {
  POOL: 'Swimming Pool',
  SPA: 'Spa',
  GYM: 'Gym',
  PARKING: 'Parking',
  RECREATION: 'Recreation',
  OTHER: 'Other',
};

const ICONS = {
  POOL: Waves,
  SPA: Sparkles,
  GYM: Dumbbell,
  PARKING: Car,
  RECREATION: Gamepad2,
  OTHER: Building2,
};

export default function FacilityCard({ facility }) {
  const [imgFailed, setImgFailed] = useState(false);
  const Icon = ICONS[facility.category] || Building2;
  const showImage = facility.imageUrl && !imgFailed;

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-brand-line bg-white shadow-xs transition duration-300 hover:-translate-y-1 hover:border-brand-accent hover:shadow-soft">
      {showImage ? (
        <img
          src={facility.imageUrl}
          alt={facility.name}
          onError={() => setImgFailed(true)}
          className="h-48 w-full object-cover transition duration-500 group-hover:scale-105"
        />
      ) : (
        <div className="relative flex h-44 items-center justify-center overflow-hidden bg-gradient-to-br from-brand-primary via-[#1B5247] to-[#0E2F29]">
          <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-brand-accent/10" />
          <div className="absolute -bottom-10 -left-6 h-28 w-28 rounded-full bg-brand-accent/10" />
          <div className="relative flex h-20 w-20 items-center justify-center rounded-full border border-brand-accent/60 bg-white/5">
            <Icon className="h-9 w-9 text-brand-accent" strokeWidth={1.5} />
          </div>
        </div>
      )}
      <div className="relative flex-1 border-t-2 border-brand-accent p-5">
        <span className="text-xs font-semibold uppercase tracking-wider text-brand-primary">
          {LABELS[facility.category] || facility.category}
        </span>
        <h3 className="mt-1 font-serif text-xl font-semibold text-brand-ink">{facility.name}</h3>
        <p className="mt-2 text-sm text-brand-ink/70">{facility.description}</p>
        <dl className="mt-3 space-y-1 text-sm text-brand-ink">
          {facility.openingHours && (
            <div>
              <dt className="inline font-medium">Hours: </dt>
              <dd className="inline">{facility.openingHours}</dd>
            </div>
          )}
          {facility.location && (
            <div>
              <dt className="inline font-medium">Location: </dt>
              <dd className="inline">{facility.location}</dd>
            </div>
          )}
        </dl>
      </div>
    </div>
  );
}

export { LABELS as FACILITY_LABELS };
