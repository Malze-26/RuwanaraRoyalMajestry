import React from 'react';
import { Link } from 'react-router-dom';

const STATUS_STYLES = {
  AVAILABLE: 'bg-[#123D35]/10 text-[#123D35] border-[#123D35]/25',
  OCCUPIED: 'bg-[#C5A46D]/20 text-[#26332F] border-[#C5A46D]/50',
  CLEANING: 'bg-[#F7F4ED] text-[#123D35] border-[#C5A46D]',
  MAINTENANCE: 'bg-rose-100 text-rose-800 border-rose-200',
  OUT_OF_SERVICE: 'bg-rose-100 text-rose-800 border-rose-200',
  INACTIVE: 'bg-[#F7F4ED] text-[#26332F]/60 border-[#E8E2D6]',
};

const API_ORIGIN = (
  import.meta.env.VITE_API_BASE_URL || (import.meta.env.PROD ? '/api/v1' : 'http://localhost:5000/api/v1')
).replace(/\/api\/v1\/?$/, '');

function resolveImageUrl(url) {
  if (!url) return 'https://placehold.co/600x400?text=Ruwanara+Room';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  if (url.startsWith('/images/') || url.startsWith('/assets/')) return url;
  return `${API_ORIGIN}${url.startsWith('/') ? '' : '/'}${url}`;
}

export default function RoomCard({ room, onSelect }) {
  const images = Array.isArray(room.images) ? room.images : [];
  const primaryImage =
    images.find((img) => img.isPrimary) || images[0] || null;
  const amenities = Array.isArray(room.amenities) ? room.amenities : [];
  const statusStyle =
    STATUS_STYLES[room.status] ||
    'bg-[#F7F4ED] text-[#26332F] border-[#E8E2D6]';

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-[#E8E2D6] bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-[#C5A46D] hover:shadow-md">
      <div className="relative h-52 w-full overflow-hidden bg-[#F7F4ED]">
        <img
          src={resolveImageUrl(primaryImage?.imageUrl)}
          alt={primaryImage?.caption || room.title}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          onError={(e) => {
            e.currentTarget.src = 'https://placehold.co/600x400?text=Ruwanara+Room';
          }}
        />
        <span
          className={`absolute left-3 top-3 rounded-full border px-2.5 py-0.5 text-xs font-semibold backdrop-blur-xs ${statusStyle}`}
        >
          {room.status || 'AVAILABLE'}
        </span>
        {room.category && (
          <span className="absolute right-3 top-3 rounded-full bg-[#123D35]/90 px-2.5 py-0.5 text-xs font-medium text-[#F7F4ED]">
            {room.category}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#26332F]/70">
            <span>Room #{room.roomNumber}</span>
            <span>
              Up to {room.capacity} {room.capacity === 1 ? 'Guest' : 'Guests'}
              {room.bedType ? ` • ${room.bedType}` : ''}
            </span>
          </div>

          <h3 className="mt-1 font-display text-xl font-semibold text-[#123D35]">
            {room.title}
          </h3>

          {room.description && (
            <p className="mt-1.5 line-clamp-2 text-sm text-[#26332F]/75">
              {room.description}
            </p>
          )}

          {amenities.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {amenities.slice(0, 4).map((item, idx) => (
                <span
                  key={`${item}-${idx}`}
                  className="rounded-md border border-[#E8E2D6] bg-[#F7F4ED] px-2 py-0.5 text-xs text-[#26332F]"
                >
                  {item}
                </span>
              ))}
              {amenities.length > 4 && (
                <span className="rounded-md border border-[#E8E2D6] bg-[#F7F4ED] px-2 py-0.5 text-xs text-[#26332F]/65">
                  +{amenities.length - 4} more
                </span>
              )}
            </div>
          )}
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-[#E8E2D6] pt-4">
          <div>
            <span className="text-xs text-[#26332F]/65">From</span>
            <p className="text-base font-bold text-[#123D35]">
              LKR {Number(room.pricePerNight || 0).toLocaleString()}
              <span className="text-xs font-normal text-[#26332F]/65"> / night</span>
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onSelect?.(room)}
              className="rounded-xl border border-[#E8E2D6] bg-white px-3 py-2 text-xs font-semibold text-[#123D35] transition hover:bg-[#F7F4ED]"
            >
              Details
            </button>
            <Link
              to={`/rooms/${room.id}/book`}
              className="rounded-xl bg-[#123D35] px-3.5 py-2 text-xs font-semibold text-[#F7F4ED] transition hover:bg-[#123D35]/90 focus:outline-none focus:ring-2 focus:ring-[#C5A46D] focus:ring-offset-1"
            >
              Book Now
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}