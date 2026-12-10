import React, { useEffect, useState } from 'react';
import roomApi from '../../api/roomApi';
import ImageUploader from '../../components/common/ImageUploader';

const ROOM_STATUSES = [
  'AVAILABLE',
  'OCCUPIED',
  'CLEANING',
  'MAINTENANCE',
  'OUT_OF_SERVICE',
  'INACTIVE',
];

const ROOM_CATEGORIES = [
  'Standard',
  'Deluxe',
  'Super Deluxe',
  'Luxury',
  'Suite',
  'Family',
];
const BED_TYPES = [
  'Single Bed',
  'Twin Beds',
  'Double Bed',
  'Queen Bed',
  'King Bed',
  'King Bed + Sofa Bed',
];

const STATUS_BADGES = {
  AVAILABLE: 'bg-[#123D35]/10 text-[#123D35] border-[#123D35]/25',
  OCCUPIED: 'bg-[#C5A46D]/20 text-[#26332F] border-[#C5A46D]/50',
  CLEANING: 'bg-[#F7F4ED] text-[#123D35] border-[#C5A46D]',
  MAINTENANCE: 'bg-rose-100 text-rose-800 border-rose-200',
  OUT_OF_SERVICE: 'bg-rose-100 text-rose-800 border-rose-200',
  INACTIVE: 'bg-[#F7F4ED] text-[#26332F]/60 border-[#E8E2D6]',
};

const EMPTY_ROOM_FORM = {
  roomNumber: '',
  title: '',
  category: 'Deluxe',
  capacity: 2,
  bedType: 'King Bed',
  pricePerNight: '',
  description: '',
  amenitiesText: '',
  status: 'AVAILABLE',
};

const API_ORIGIN = (
  import.meta.env.VITE_API_BASE_URL || (import.meta.env.PROD ? '/api/v1' : 'http://localhost:5000/api/v1')
).replace(/\/api\/v1\/?$/, '');

function resolveImageUrl(url) {
  if (!url) return 'https://placehold.co/300x200?text=Room+Image';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  if (url.startsWith('/images/') || url.startsWith('/assets/')) return url;
  return `${API_ORIGIN}${url.startsWith('/') ? '' : '/'}${url}`;
}

export default function RoomManagementPage() {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  // Create / Edit form state
  const [editingRoomId, setEditingRoomId] = useState(null);
  const [form, setForm] = useState(EMPTY_ROOM_FORM);
  const [submitting, setSubmitting] = useState(false);

  // Selected room for Status Audit & Image Management
  const [activeRoom, setActiveRoom] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [auditLoading, setAuditLoading] = useState(false);

  // Status change form
  const [nextStatus, setNextStatus] = useState('AVAILABLE');
  const [statusReason, setStatusReason] = useState('');
  const [statusUpdating, setStatusUpdating] = useState(false);

  // Add image form
  const [imageUrl, setImageUrl] = useState('');
  const [imageCaption, setImageCaption] = useState('');
  const [isPrimary, setIsPrimary] = useState(false);
  const [imageAdding, setImageAdding] = useState(false);

  // Photos chosen while creating a new room (attached right after the room is created)
  const [newRoomPhotos, setNewRoomPhotos] = useState([]);

  const showMessage = (type, message) => {
    setFeedback({ type, message });
  };

  const loadRooms = async () => {
    setLoading(true);
    try {
      const res = await roomApi.getRooms();
      const list = Array.isArray(res?.data)
        ? res.data
        : Array.isArray(res?.data?.rooms)
        ? res.data.rooms
        : Array.isArray(res)
        ? res
        : [];
      setRooms(list);
    } catch (err) {
      showMessage(
        'error',
        err.response?.data?.message || 'Failed to load rooms.'
      );
    } finally {
      setLoading(false);
    }
  };

  const loadRoomDetailsAndAudit = async (roomId) => {
    setAuditLoading(true);
    try {
      const [detailRes, historyRes] = await Promise.all([
        roomApi.getRoomById(roomId),
        roomApi.getRoomStatusHistory(roomId).catch(() => null),
      ]);

      const roomData = detailRes?.data || null;
      if (roomData) {
        setActiveRoom(roomData);
        setNextStatus(roomData.status || 'AVAILABLE');
      }

      const historyData = Array.isArray(historyRes?.data)
        ? historyRes.data
        : Array.isArray(roomData?.statusAuditLogs)
        ? roomData.statusAuditLogs
        : Array.isArray(roomData?.auditLogs)
        ? roomData.auditLogs
        : [];
      setAuditLogs(historyData);
    } catch (err) {
      showMessage(
        'error',
        err.response?.data?.message || 'Failed to load room details & audit log.'
      );
    } finally {
      setAuditLoading(false);
    }
  };

  useEffect(() => {
    loadRooms();
  }, []);

  const resetRoomForm = () => {
    setEditingRoomId(null);
    setForm(EMPTY_ROOM_FORM);
    setNewRoomPhotos([]);
  };

  // Attach photo URLs to a room in order; the first becomes the primary (cover) photo when asked
  const attachRoomPhotos = async (roomId, urls, { firstIsPrimary = false, startOrder = 0 } = {}) => {
    for (let i = 0; i < urls.length; i += 1) {
      // Sequential so the sort order stays the order the admin chose
      // eslint-disable-next-line no-await-in-loop
      await roomApi.addRoomImage(roomId, {
        imageUrl: urls[i],
        isPrimary: firstIsPrimary && i === 0,
        sortOrder: startOrder + i,
      });
    }
  };

  const handleEditClick = (room) => {
    setEditingRoomId(room.id);
    setForm({
      roomNumber: room.roomNumber || '',
      title: room.title || '',
      category: room.category || 'Deluxe',
      capacity: room.capacity ?? 2,
      bedType: room.bedType || 'King Bed',
      pricePerNight: room.pricePerNight ?? '',
      description: room.description || '',
      amenitiesText: Array.isArray(room.amenities)
        ? room.amenities.join(', ')
        : '',
      status: room.status || 'AVAILABLE',
    });
    showMessage('', '');
  };

  const handleRoomSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    showMessage('', '');

    const amenities = form.amenitiesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      roomNumber: form.roomNumber.trim(),
      title: form.title.trim(),
      category: form.category.trim(),
      capacity: Number(form.capacity),
      bedType: form.bedType.trim(),
      pricePerNight: Number(form.pricePerNight),
      description: form.description.trim(),
      amenities,
    };

    if (!editingRoomId) {
      payload.status = form.status;
    }

    try {
      if (editingRoomId) {
        await roomApi.updateRoom(editingRoomId, payload);
        showMessage('success', 'Room updated successfully.');
      } else {
        const created = await roomApi.createRoom(payload);
        const newRoomId = created?.data?.id;
        if (newRoomId && newRoomPhotos.length > 0) {
          await attachRoomPhotos(newRoomId, newRoomPhotos, { firstIsPrimary: true });
          showMessage('success', `New room created with ${newRoomPhotos.length} photo${newRoomPhotos.length === 1 ? '' : 's'}.`);
        } else {
          showMessage('success', 'New room created successfully.');
        }
      }
      resetRoomForm();
      await loadRooms();
      if (activeRoom?.id === editingRoomId) {
        await loadRoomDetailsAndAudit(editingRoomId);
      }
    } catch (err) {
      showMessage(
        'error',
        err.response?.data?.message || 'Failed to save room.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    if (!activeRoom) return;
    setStatusUpdating(true);
    showMessage('', '');

    try {
      await roomApi.updateRoomStatus(activeRoom.id, {
        status: nextStatus,
        reason: statusReason.trim() || undefined,
      });
      setStatusReason('');
      showMessage('success', `Room status updated to ${nextStatus}.`);
      await Promise.all([
        loadRooms(),
        loadRoomDetailsAndAudit(activeRoom.id),
      ]);
    } catch (err) {
      showMessage(
        'error',
        err.response?.data?.message || 'Failed to update room status.'
      );
    } finally {
      setStatusUpdating(false);
    }
  };

  const handleAddImage = async (e) => {
    e.preventDefault();
    if (!activeRoom || !imageUrl.trim()) return;
    setImageAdding(true);
    showMessage('', '');

    try {
      await roomApi.addRoomImage(activeRoom.id, {
        imageUrl: imageUrl.trim(),
        caption: imageCaption.trim() || undefined,
        isPrimary,
      });
      setImageUrl('');
      setImageCaption('');
      setIsPrimary(false);
      showMessage('success', 'Room image added.');
      await Promise.all([
        loadRooms(),
        loadRoomDetailsAndAudit(activeRoom.id),
      ]);
    } catch (err) {
      showMessage(
        'error',
        err.response?.data?.message || 'Failed to add image.'
      );
    } finally {
      setImageAdding(false);
    }
  };

  // Photos uploaded from the admin's device in the room details panel
  const handleUploadedRoomPhotos = async (urls) => {
    if (!activeRoom || urls.length === 0) return;
    setImageAdding(true);
    showMessage('', '');
    try {
      const existing = activeRoom.images || [];
      await attachRoomPhotos(activeRoom.id, urls, {
        firstIsPrimary: existing.length === 0,
        startOrder: existing.length,
      });
      showMessage('success', `${urls.length} photo${urls.length === 1 ? '' : 's'} added to the room.`);
      await Promise.all([loadRooms(), loadRoomDetailsAndAudit(activeRoom.id)]);
    } catch (err) {
      showMessage('error', err.response?.data?.message || 'Failed to add photos.');
    } finally {
      setImageAdding(false);
    }
  };

  const handleDeleteImage = async (imageId) => {
    if (!activeRoom) return;
    showMessage('', '');
    try {
      await roomApi.deleteRoomImage(activeRoom.id, imageId);
      showMessage('success', 'Room image removed.');
      await Promise.all([
        loadRooms(),
        loadRoomDetailsAndAudit(activeRoom.id),
      ]);
    } catch (err) {
      showMessage(
        'error',
        err.response?.data?.message || 'Failed to remove image.'
      );
    }
  };

  const handleSoftDelete = async (room) => {
    showMessage('', '');
    try {
      await roomApi.deleteRoom(room.id);
      showMessage(
        'success',
        `Room #${room.roomNumber} deactivated (soft-deleted).`
      );
      await loadRooms();
      if (activeRoom?.id === room.id) {
        await loadRoomDetailsAndAudit(room.id);
      }
    } catch (err) {
      showMessage(
        'error',
        err.response?.data?.message || 'Failed to deactivate room.'
      );
    }
  };

  const categoryOptions = Array.from(
    new Set([...ROOM_CATEGORIES, ...rooms.map((r) => r.category).filter(Boolean), form.category].filter(Boolean))
  );
  const bedTypeOptions = Array.from(
    new Set([...BED_TYPES, ...rooms.map((r) => r.bedType).filter(Boolean), form.bedType].filter(Boolean))
  );

  return (
    <div className="min-h-screen bg-[#F7F4ED] px-4 py-8 text-[#26332F] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-8">
        {/* Page Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E8E2D6] pb-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#C5A46D]">
              Staff & Admin Operations
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-[#123D35]">
              Room Information & Management
            </h1>
            <p className="mt-1 text-sm text-[#26332F]/75">
              Create rooms, update details, track status audit logs, and manage room media.
            </p>
          </div>
          <button
            type="button"
            onClick={loadRooms}
            className="rounded-xl border border-[#E8E2D6] bg-white px-4 py-2 text-sm font-medium text-[#26332F] transition hover:bg-[#F7F4ED]"
          >
            Refresh List
          </button>
        </div>

        {/* Feedback Banner */}
        {feedback.message && (
          <div
            className={`rounded-xl border px-4 py-3 text-sm font-medium ${
              feedback.type === 'error'
                ? 'border-rose-200 bg-rose-50 text-rose-800'
                : 'border-[#123D35]/25 bg-[#123D35]/10 text-[#123D35]'
            }`}
          >
            {feedback.message}
          </div>
        )}

        {/* Top Grid: Create/Edit Form + Rooms Table */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Create / Edit Room Form */}
          <form
            onSubmit={handleRoomSubmit}
            className="space-y-4 rounded-2xl border border-[#E8E2D6] bg-white p-6 shadow-sm lg:col-span-5"
          >
            <div className="flex items-center justify-between border-b border-[#E8E2D6] pb-3">
              <h2 className="text-lg font-bold text-[#123D35]">
                {editingRoomId ? `Edit Room #${form.roomNumber}` : 'Create New Room'}
              </h2>
              {editingRoomId && (
                <button
                  type="button"
                  onClick={resetRoomForm}
                  className="text-xs font-semibold text-[#C5A46D] hover:underline"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#26332F]/80">
                  Room Number *
                </label>
                <input
                  type="text"
                  required
                  value={form.roomNumber}
                  onChange={(e) =>
                    setForm({ ...form, roomNumber: e.target.value })
                  }
                  placeholder="e.g. 201"
                  className="mt-1 w-full rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/50 px-3 py-2 text-sm focus:border-[#123D35] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#26332F]/80">
                  Category *
                </label>
                <select
                  required
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/50 px-3 py-2 text-sm focus:border-[#123D35] focus:bg-white focus:outline-none"
                >
                  {categoryOptions.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#26332F]/80">
                Room Title *
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Royal Garden Suite"
                className="mt-1 w-full rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/50 px-3 py-2 text-sm focus:border-[#123D35] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-[#26332F]/80">
                  Capacity *
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={form.capacity}
                  onChange={(e) =>
                    setForm({ ...form, capacity: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/50 px-3 py-2 text-sm focus:border-[#123D35] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#26332F]/80">
                  Bed Type
                </label>
                <select
                  value={form.bedType}
                  onChange={(e) =>
                    setForm({ ...form, bedType: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/50 px-3 py-2 text-sm focus:border-[#123D35] focus:bg-white focus:outline-none"
                >
                  {bedTypeOptions.map((bed) => (
                    <option key={bed} value={bed}>
                      {bed}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#26332F]/80">
                  Rate / Night (LKR) *
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={form.pricePerNight}
                  onChange={(e) =>
                    setForm({ ...form, pricePerNight: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/50 px-3 py-2 text-sm focus:border-[#123D35] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {!editingRoomId && (
              <div>
                <label className="block text-xs font-semibold text-[#26332F]/80">
                  Initial Status
                </label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/50 px-3 py-2 text-sm focus:border-[#123D35] focus:bg-white focus:outline-none"
                >
                  {ROOM_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#26332F]/80">
                Amenities (comma-separated)
              </label>
              <input
                type="text"
                value={form.amenitiesText}
                onChange={(e) =>
                  setForm({ ...form, amenitiesText: e.target.value })
                }
                placeholder="Wi-Fi, Balcony, AC, Minibar"
                className="mt-1 w-full rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/50 px-3 py-2 text-sm focus:border-[#123D35] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#26332F]/80">
                Description
              </label>
              <textarea
                rows="3"
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                placeholder="Room features, view, and highlights..."
                className="mt-1 w-full rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/50 px-3 py-2 text-sm focus:border-[#123D35] focus:bg-white focus:outline-none"
              />
            </div>

            {!editingRoomId ? (
              <ImageUploader
                label="Room Photos"
                folder="rooms"
                images={newRoomPhotos}
                onChange={setNewRoomPhotos}
              />
            ) : (
              <p className="rounded-xl border border-[#E8E2D6] bg-[#F7F4ED] px-3 py-2 text-xs text-[#26332F]/70">
                To add or remove photos of this room, click “Status &amp; Media” on the room in the inventory list.
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-[#123D35] px-4 py-2.5 text-sm font-semibold text-[#F7F4ED] transition hover:bg-[#123D35]/90 disabled:opacity-60"
            >
              {submitting
                ? 'Saving...'
                : editingRoomId
                ? 'Update Room'
                : 'Create Room'}
            </button>
          </form>

          {/* Rooms Inventory Table */}
          <div className="rounded-2xl border border-[#E8E2D6] bg-white p-6 shadow-sm lg:col-span-7">
            <h2 className="mb-4 text-lg font-bold text-[#123D35]">
              Rooms Inventory ({rooms.length})
            </h2>

            {loading ? (
              <p className="py-6 text-sm text-[#26332F]/70">Loading rooms...</p>
            ) : rooms.length === 0 ? (
              <p className="py-6 text-sm text-[#26332F]/70">
                No rooms found. Create your first room on the left.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-[#E8E2D6] text-left text-sm">
                  <thead>
                    <tr className="text-xs uppercase tracking-wider text-[#26332F]/65">
                      <th className="py-3 pr-3">Room</th>
                      <th className="px-3 py-3">Category</th>
                      <th className="px-3 py-3">Rate</th>
                      <th className="px-3 py-3">Status</th>
                      <th className="py-3 pl-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8E2D6]">
                    {rooms.map((room) => {
                      const badgeStyle =
                        STATUS_BADGES[room.status] ||
                        'bg-[#F7F4ED] text-[#26332F] border-[#E8E2D6]';
                      const isInactive =
                        room.isActive === false || room.status === 'INACTIVE';

                      const categoryOptions = Array.from(
    new Set([...ROOM_CATEGORIES, ...rooms.map((r) => r.category).filter(Boolean), form.category].filter(Boolean))
  );
  const bedTypeOptions = Array.from(
    new Set([...BED_TYPES, ...rooms.map((r) => r.bedType).filter(Boolean), form.bedType].filter(Boolean))
  );

  return (
                        <tr
                          key={room.id}
                          className={isInactive ? 'opacity-60' : ''}
                        >
                          <td className="py-3 pr-3">
                            <div className="font-semibold text-[#26332F]">
                              #{room.roomNumber} — {room.title}
                            </div>
                            <div className="text-xs text-[#26332F]/65">
                              Cap: {room.capacity}
                              {room.bedType ? ` • ${room.bedType}` : ''}
                            </div>
                          </td>
                          <td className="px-3 py-3 text-xs font-medium text-[#26332F]">
                            {room.category}
                          </td>
                          <td className="px-3 py-3 font-medium text-[#123D35]">
                            LKR {Number(room.pricePerNight || 0).toLocaleString()}
                          </td>
                          <td className="px-3 py-3">
                            <span
                              className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badgeStyle}`}
                            >
                              {room.status}
                            </span>
                          </td>
                          <td className="py-3 pl-3 text-right">
                            <div className="inline-flex flex-wrap justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleEditClick(room)}
                                className="rounded-lg border border-[#E8E2D6] bg-white px-2.5 py-1 text-xs font-medium text-[#26332F] hover:bg-[#F7F4ED]"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => loadRoomDetailsAndAudit(room.id)}
                                className="rounded-lg border border-[#C5A46D] bg-[#F7F4ED] px-2.5 py-1 text-xs font-semibold text-[#123D35] hover:bg-[#C5A46D]/20"
                              >
                                Status & Media
                              </button>
                              {!isInactive && (
                                <button
                                  type="button"
                                  onClick={() => handleSoftDelete(room)}
                                  className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100"
                                >
                                  Deactivate
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Drawer / Panel: Status Audit & Image Management */}
        {activeRoom && (
          <div className="grid grid-cols-1 gap-8 rounded-2xl border border-[#E8E2D6] bg-white p-6 shadow-sm lg:grid-cols-12">
            <div className="flex items-center justify-between border-b border-[#E8E2D6] pb-4 lg:col-span-12">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-[#C5A46D]">
                  Room Operations Panel
                </span>
                <h2 className="text-xl font-bold text-[#123D35]">
                  Room #{activeRoom.roomNumber} — {activeRoom.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveRoom(null);
                  setAuditLogs([]);
                }}
                className="rounded-xl border border-[#E8E2D6] bg-[#F7F4ED] px-3 py-1.5 text-xs font-semibold text-[#26332F] hover:bg-[#E8E2D6]/60"
              >
                Close Panel
              </button>
            </div>

            {/* Status Update + Audit History */}
            <div className="space-y-5 lg:col-span-6">
              <form onSubmit={handleStatusUpdate} className="space-y-3">
                <h3 className="text-sm font-bold uppercase tracking-wide text-[#123D35]">
                  Update Room Status
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <select
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value)}
                    className="rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/50 px-3 py-2 text-sm focus:border-[#123D35] focus:bg-white focus:outline-none"
                  >
                    {ROOM_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>

                  <input
                    type="text"
                    value={statusReason}
                    onChange={(e) => setStatusReason(e.target.value)}
                    placeholder="Reason (optional)"
                    className="rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/50 px-3 py-2 text-sm focus:border-[#123D35] focus:bg-white focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={statusUpdating}
                  className="rounded-xl bg-[#123D35] px-4 py-2 text-xs font-semibold text-[#F7F4ED] hover:bg-[#123D35]/90 disabled:opacity-60"
                >
                  {statusUpdating ? 'Updating...' : 'Save Status'}
                </button>
              </form>

              <div>
                <h3 className="mb-2 text-sm font-bold uppercase tracking-wide text-[#123D35]">
                  Status Audit History
                </h3>
                {auditLoading ? (
                  <p className="text-xs text-[#26332F]/70">
                    Loading audit log...
                  </p>
                ) : auditLogs.length === 0 ? (
                  <p className="rounded-xl border border-[#E8E2D6] bg-[#F7F4ED] p-3 text-xs text-[#26332F]/70">
                    No status audit entries recorded yet.
                  </p>
                ) : (
                  <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
                    {auditLogs.map((log, i) => (
                      <div
                        key={log.id || i}
                        className="rounded-xl border border-[#E8E2D6] bg-[#F7F4ED] p-3 text-xs"
                      >
                        <div className="font-semibold text-[#26332F]">
                          {log.previousStatus || log.fromStatus || '—'} →{' '}
                          <span className="text-[#123D35]">
                            {log.newStatus || log.toStatus || log.status}
                          </span>
                        </div>
                        {log.reason && (
                          <div className="mt-0.5 text-[#26332F]/80">
                            Reason: {log.reason}
                          </div>
                        )}
                        <div className="mt-1 text-[11px] text-[#26332F]/60">
                          {log.changedAt || log.createdAt
                            ? new Date(
                                log.changedAt || log.createdAt
                              ).toLocaleString()
                            : ''}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Room Images Gallery */}
            <div className="space-y-4 lg:col-span-6">
              <div className="rounded-xl border border-[#E8E2D6] bg-white p-3">
                <ImageUploader
                  label="Upload Room Photos"
                  folder="rooms"
                  max={Math.max(1, 12 - (activeRoom.images?.length || 0))}
                  images={[]}
                  onChange={handleUploadedRoomPhotos}
                  hint={imageAdding ? 'Saving photos to this room…' : 'JPG, PNG or WebP · up to 10 MB each · saved to this room straight away'}
                />
              </div>

              <form onSubmit={handleAddImage} className="space-y-3">
                <h3 className="text-sm font-bold uppercase tracking-wide text-[#123D35]">
                  Or Add Image by Link
                </h3>
                <input
                  type="text"
                  required
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="Image URL (e.g. https://... or /uploads/...)"
                  className="w-full rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/50 px-3 py-2 text-sm focus:border-[#123D35] focus:bg-white focus:outline-none"
                />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <input
                    type="text"
                    value={imageCaption}
                    onChange={(e) => setImageCaption(e.target.value)}
                    placeholder="Caption (optional)"
                    className="flex-1 rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/50 px-3 py-2 text-sm focus:border-[#123D35] focus:bg-white focus:outline-none"
                  />
                  <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#26332F]">
                    <input
                      type="checkbox"
                      checked={isPrimary}
                      onChange={(e) => setIsPrimary(e.target.checked)}
                      className="rounded border-[#E8E2D6] text-[#123D35] focus:ring-[#C5A46D]"
                    />
                    Primary
                  </label>
                </div>
                <button
                  type="submit"
                  disabled={imageAdding}
                  className="rounded-xl bg-[#123D35] px-4 py-2 text-xs font-semibold text-[#F7F4ED] hover:bg-[#123D35]/90 disabled:opacity-60"
                >
                  {imageAdding ? 'Adding...' : 'Add Image'}
                </button>
              </form>

              <div>
                <h3 className="mb-2 text-sm font-bold uppercase tracking-wide text-[#123D35]">
                  Current Images ({activeRoom.images?.length || 0})
                </h3>
                {!activeRoom.images || activeRoom.images.length === 0 ? (
                  <p className="rounded-xl border border-[#E8E2D6] bg-[#F7F4ED] p-3 text-xs text-[#26332F]/70">
                    No images attached to this room.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {activeRoom.images.map((img) => (
                      <div
                        key={img.id}
                        className="overflow-hidden rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]"
                      >
                        <img
                          src={resolveImageUrl(img.imageUrl)}
                          alt={img.caption || activeRoom.title}
                          className="h-32 w-full object-cover"
                        />
                        <div className="flex items-center justify-between gap-2 p-2.5">
                          <div className="min-w-0">
                            <p className="truncate text-xs font-medium text-[#26332F]">
                              {img.caption || 'Room photo'}
                            </p>
                            {img.isPrimary && (
                              <span className="text-[10px] font-bold uppercase text-[#C5A46D]">
                                Primary
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteImage(img.id)}
                            className="rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-medium text-rose-700 hover:bg-rose-100"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}