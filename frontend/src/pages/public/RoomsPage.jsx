import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import roomApi from '../../api/roomApi';
import RoomCard from '../../components/rooms/RoomCard';
import GuestReviewsSection from '../../components/public/GuestReviewsSection';
import PageBanner from '../../components/public/PageBanner';

const API_ORIGIN = (
  import.meta.env.VITE_API_BASE_URL || (import.meta.env.PROD ? '/api/v1' : 'http://localhost:5000/api/v1')
).replace(/\/api\/v1\/?$/, '');

function resolveImageUrl(url) {
  if (!url) return 'https://placehold.co/800x500?text=Ruwanara+Room';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  if (url.startsWith('/images/') || url.startsWith('/assets/')) return url;
  return `${API_ORIGIN}${url.startsWith('/') ? '' : '/'}${url}`;
}

export default function RoomsPage() {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');
  const [status, setStatus] = useState('ALL');

  const [selectedRoom, setSelectedRoom] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const fetchRooms = async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (category !== 'ALL') params.category = category;
      if (status !== 'ALL') params.status = status;
      if (search.trim()) params.search = search.trim();

      const res = await roomApi.getRooms(params);
      const list = Array.isArray(res?.data)
        ? res.data
        : Array.isArray(res?.data?.rooms)
        ? res.data.rooms
        : Array.isArray(res)
        ? res
        : [];
      setRooms(list);
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to load rooms at the moment.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRooms();
  }, [category, status]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchRooms();
  };

  const handleOpenRoomDetail = async (room) => {
    setSelectedRoom(room);
    setDetailLoading(true);
    try {
      const res = await roomApi.getRoomById(room.id);
      if (res?.data) {
        setSelectedRoom(res.data);
      }
    } catch {
      // Keep basic room data if detail fetch fails
    } finally {
      setDetailLoading(false);
    }
  };

  const categories = useMemo(() => {
    const unique = new Set(['ALL']);
    rooms.forEach((r) => {
      if (r.category) unique.add(r.category);
    });
    unique.add('Deluxe');
    unique.add('Standard');
    unique.add('Suite');
    return Array.from(unique);
  }, [rooms]);

  const visibleRooms = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rooms.filter((r) => {
      const matchesCategory =
        category === 'ALL' ||
        (r.category || '').toLowerCase() === category.toLowerCase();
      const matchesStatus = status === 'ALL' || r.status === status;
      const matchesSearch =
        !q ||
        (r.title || '').toLowerCase().includes(q) ||
        (r.roomNumber || '').toLowerCase().includes(q) ||
        (r.description || '').toLowerCase().includes(q);
      return matchesCategory && matchesStatus && matchesSearch;
    });
  }, [rooms, category, status, search]);

  return (
    <div className="min-h-screen bg-[#F7F4ED] text-[#26332F]">
      <PageBanner
        eyebrow="Accommodations"
        title="Rooms & Suites"
        subtitle="Explore our accommodations, amenities and nightly rates, then book the room that suits your stay."
        image="/images/hotel/suite-lounge-living-area.jpg"
      />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">

        {/* Filters */}
        <form
          onSubmit={handleSearchSubmit}
          className="mb-8 grid grid-cols-1 gap-4 rounded-2xl border border-[#E8E2D6] bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-4"
        >
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search room #, title, or keyword..."
            className="rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/50 px-3.5 py-2 text-sm text-[#26332F] placeholder-[#26332F]/50 focus:border-[#123D35] focus:bg-white focus:outline-none"
          />

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/50 px-3.5 py-2 text-sm text-[#26332F] focus:border-[#123D35] focus:bg-white focus:outline-none"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'ALL' ? 'All Categories' : cat}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/50 px-3.5 py-2 text-sm text-[#26332F] focus:border-[#123D35] focus:bg-white focus:outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="AVAILABLE">AVAILABLE</option>
            <option value="OCCUPIED">OCCUPIED</option>
            <option value="CLEANING">CLEANING</option>
            <option value="MAINTENANCE">MAINTENANCE</option>
            <option value="OUT_OF_SERVICE">OUT_OF_SERVICE</option>
            <option value="INACTIVE">INACTIVE</option>
          </select>

          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 rounded-xl bg-[#123D35] px-4 py-2 text-sm font-semibold text-[#F7F4ED] transition hover:bg-[#123D35]/90"
            >
              Filter
            </button>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCategory('ALL');
                setStatus('ALL');
              }}
              className="rounded-xl border border-[#E8E2D6] bg-white px-3 py-2 text-sm font-medium text-[#26332F] transition hover:bg-[#F7F4ED]"
            >
              Reset
            </button>
          </div>
        </form>

        {/* States */}
        {loading ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-80 animate-pulse rounded-2xl border border-[#E8E2D6] bg-white"
              />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-sm text-rose-700">
            {error}
          </div>
        ) : visibleRooms.length === 0 ? (
          <div className="rounded-2xl border border-[#E8E2D6] bg-white p-10 text-center text-sm text-[#26332F]/75">
            No matching rooms found.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {visibleRooms.map((room) => (
              <RoomCard
                key={room.id}
                room={room}
                onSelect={handleOpenRoomDetail}
              />
            ))}
          </div>
        )}
      </div>

      {/* Room Detail Modal */}
      {selectedRoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#26332F]/60 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#E8E2D6] bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-[#E8E2D6] pb-4">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-[#C5A46D]">
                  Room #{selectedRoom.roomNumber} • {selectedRoom.category}
                </span>
                <h2 className="mt-1 font-display text-2xl font-semibold text-[#123D35] sm:text-3xl">
                  {selectedRoom.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRoom(null)}
                className="rounded-lg border border-[#E8E2D6] bg-[#F7F4ED] px-3 py-1 text-sm font-medium text-[#26332F] hover:bg-[#E8E2D6]/60"
              >
                Close
              </button>
            </div>

            {detailLoading ? (
              <p className="py-8 text-sm text-[#26332F]/70">Loading details...</p>
            ) : (
              <>
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {(selectedRoom.images && selectedRoom.images.length > 0
                    ? selectedRoom.images
                    : [{ imageUrl: null, caption: selectedRoom.title }]
                  ).map((img, i) => (
                    <div
                      key={img.id || i}
                      className="overflow-hidden rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]"
                    >
                      <img
                        src={resolveImageUrl(img.imageUrl)}
                        alt={img.caption || selectedRoom.title}
                        className="h-48 w-full object-cover"
                      />
                      {img.caption && (
                        <p className="px-3 py-1.5 text-xs text-[#26332F]/75">
                          {img.caption}
                        </p>
                      )}
                    </div>
                  ))}
                </div>

                <p className="mt-4 text-sm leading-relaxed text-[#26332F]/85">
                  {selectedRoom.description}
                </p>

                <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-[#E8E2D6] bg-[#F7F4ED] p-4 text-sm sm:grid-cols-3">
                  <div>
                    <span className="text-xs text-[#26332F]/65">Rate</span>
                    <p className="font-semibold text-[#123D35]">
                      LKR {Number(selectedRoom.pricePerNight || 0).toLocaleString()} / night
                    </p>
                  </div>
                  <div>
                    <span className="text-xs text-[#26332F]/65">Capacity</span>
                    <p className="font-semibold text-[#26332F]">
                      {selectedRoom.capacity} Guests
                    </p>
                  </div>
                  <div>
                    <span className="text-xs text-[#26332F]/65">Status</span>
                    <p className="font-semibold text-[#123D35]">
                      {selectedRoom.status}
                    </p>
                  </div>
                </div>

                {Array.isArray(selectedRoom.amenities) &&
                  selectedRoom.amenities.length > 0 && (
                    <div className="mt-4">
                      <h4 className="text-xs font-semibold uppercase tracking-wide text-[#26332F]/65">
                        Amenities
                      </h4>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {selectedRoom.amenities.map((a, idx) => (
                          <span
                            key={`${a}-${idx}`}
                            className="rounded-full border border-[#C5A46D]/50 bg-[#F7F4ED] px-3 py-1 text-xs font-medium text-[#123D35]"
                          >
                            {a}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                <GuestReviewsSection
                  roomId={selectedRoom.id}
                  subjectLabel={selectedRoom.title}
                  compact
                />

                <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-[#E8E2D6] pt-4">
                  <button
                    type="button"
                    onClick={() => setSelectedRoom(null)}
                    className="rounded-xl border border-[#E8E2D6] bg-white px-4 py-2 text-sm font-medium text-[#26332F] hover:bg-[#F7F4ED]"
                  >
                    Close
                  </button>
                  <Link
                    to={`/rooms/${selectedRoom.id}/book`}
                    className="rounded-xl bg-[#123D35] px-5 py-2 text-sm font-semibold text-[#F7F4ED] transition hover:bg-[#123D35]/90"
                  >
                    Check Dates &amp; Book Room
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}