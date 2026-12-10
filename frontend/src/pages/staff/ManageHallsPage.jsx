import { useEffect, useState } from 'react';
import { Package, Plus, Sparkles, Trash2, Building2, Images } from 'lucide-react';
import ImageUploader from '../../components/common/ImageUploader';
import {
  formatHallType,
  formatLkr,
  getHallImageUrl,
  HALL_GALLERY_PHOTOS,
  hallApi,
} from '../../api/hallApi';

const HALL_TYPES = ['WEDDING', 'CONFERENCE', 'BANQUET', 'MULTI_PURPOSE'];

const EMPTY_HALL_FORM = {
  id: null,
  name: '',
  type: 'WEDDING',
  capacity: '300',
  basePrice: '250000',
  description: '',
  amenities: '',
  images: [],
};

// Existing halls may only have the single cover photo (imageUrl)
function hallPhotos(hall) {
  if (Array.isArray(hall?.images) && hall.images.length > 0) return hall.images;
  return hall?.imageUrl ? [hall.imageUrl] : [];
}

export default function ManageHallsPage() {
  const [activeTab, setActiveTab] = useState('halls');
  const [halls, setHalls] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Hall creation/edit form
  const [hallForm, setHallForm] = useState(EMPTY_HALL_FORM);

  // Package form
  const [pkgForm, setPkgForm] = useState({
    hallId: '',
    name: '',
    price: '',
    description: '',
    inclusions: '',
    images: [],
  });

  // Which package's photo editor is open (package id)
  const [editingPhotosFor, setEditingPhotosFor] = useState(null);

  // Service form
  const [svcForm, setSvcForm] = useState({
    name: '',
    price: '',
    description: '',
  });

  async function loadCatalog() {
    setLoading(true);
    setError('');
    try {
      const res = await hallApi.getHalls({ includeInactive: true });
      const loadedHalls = res.data?.data?.halls || [];
      setHalls(loadedHalls);
      setServices(res.data?.data?.services || []);
      if (loadedHalls.length > 0 && !pkgForm.hallId) {
        setPkgForm((prev) => ({ ...prev, hallId: String(loadedHalls[0].id) }));
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load halls catalog.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCatalog();
  }, []);

  async function handleSaveHall(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      const payload = {
        name: hallForm.name,
        type: hallForm.type,
        capacity: Number(hallForm.capacity),
        basePrice: Number(hallForm.basePrice),
        description: hallForm.description,
        amenities: hallForm.amenities
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        images: hallForm.images,
        imageUrl: hallForm.images[0] || null,
        isActive: hallForm.isActive !== false,
      };

      if (hallForm.id) {
        await hallApi.updateHall(hallForm.id, payload);
        setNotice('Hall updated successfully.');
      } else {
        await hallApi.createHall(payload);
        setNotice('New hall added successfully.');
      }
      setHallForm(EMPTY_HALL_FORM);
      await loadCatalog();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save hall.');
    }
  }

  async function handleDeleteHall(hallId) {
    if (!window.confirm('Remove or deactivate this hall?')) return;
    setError('');
    try {
      const res = await hallApi.deleteHall(hallId);
      setNotice(res.data?.message || 'Hall updated.');
      await loadCatalog();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to remove hall.');
    }
  }

  async function handleCreatePackage(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      await hallApi.createPackage(pkgForm.hallId, {
        name: pkgForm.name,
        price: Number(pkgForm.price),
        description: pkgForm.description,
        inclusions: pkgForm.inclusions
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        images: pkgForm.images,
      });
      setNotice('Event package added.');
      setPkgForm((prev) => ({ ...prev, name: '', price: '', description: '', inclusions: '', images: [] }));
      await loadCatalog();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create package.');
    }
  }

  async function handleSavePackagePhotos(hallId, packageId, images) {
    setError('');
    setNotice('');
    // Show the change straight away, then save it
    setHalls((prev) =>
      prev.map((h) =>
        h.id !== hallId
          ? h
          : { ...h, packages: (h.packages || []).map((p) => (p.id === packageId ? { ...p, images } : p)) }
      )
    );
    try {
      await hallApi.updatePackage(hallId, packageId, { images });
      setNotice('Package photos saved.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save package photos.');
      await loadCatalog();
    }
  }

  async function handleDeletePackage(hallId, packageId) {
    setError('');
    try {
      await hallApi.deletePackage(hallId, packageId);
      setNotice('Package removed.');
      await loadCatalog();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to remove package.');
    }
  }

  async function handleCreateService(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      await hallApi.createService({
        name: svcForm.name,
        price: Number(svcForm.price),
        description: svcForm.description,
      });
      setNotice('Add-on service created.');
      setSvcForm({ name: '', price: '', description: '' });
      await loadCatalog();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create add-on service.');
    }
  }

  async function handleDeleteService(serviceId) {
    setError('');
    try {
      await hallApi.deleteService(serviceId);
      setNotice('Service removed.');
      await loadCatalog();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to remove service.');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Manage Halls, Packages &amp; Services</h1>
          <p className="text-sm text-stone-600">
            Configure wedding and conference venues, buffet packages, and optional services.
          </p>
        </div>

        <div className="flex gap-2">
          {[
            { id: 'halls', label: 'Halls', icon: Building2 },
            { id: 'packages', label: 'Packages', icon: Package },
            { id: 'services', label: 'Event Services', icon: Sparkles },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold ${
                  activeTab === tab.id
                    ? 'bg-royal-700 text-white'
                    : 'border border-stone-300 bg-white text-stone-700 hover:bg-stone-50'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {notice && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
          {notice}
        </div>
      )}

      {error && (
        <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
          {error}
        </div>
      )}

      {activeTab === 'halls' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <form
            onSubmit={handleSaveHall}
            className="space-y-3 rounded-lg border border-stone-200 bg-white p-5"
          >
            <h2 className="text-base font-bold text-stone-900">
              {hallForm.id ? 'Edit Hall' : 'Add New Hall'}
            </h2>
            <div>
              <label className="block text-xs font-semibold text-stone-700">Hall Name</label>
              <input
                type="text"
                value={hallForm.name}
                onChange={(e) => setHallForm({ ...hallForm, name: e.target.value })}
                placeholder="e.g. King's Court"
                required
                className="mt-1 w-full rounded border border-stone-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div className="grid grid-cols-1 gap-2 xl:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-stone-700">Type</label>
                <select
                  value={hallForm.type}
                  onChange={(e) => setHallForm({ ...hallForm, type: e.target.value })}
                  className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5 text-sm"
                >
                  {HALL_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700">Capacity</label>
                <input
                  type="number"
                  min="1"
                  value={hallForm.capacity}
                  onChange={(e) => setHallForm({ ...hallForm, capacity: e.target.value })}
                  required
                  className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700">Base Price (LKR)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={hallForm.basePrice}
                onChange={(e) => setHallForm({ ...hallForm, basePrice: e.target.value })}
                required
                className="mt-1 w-full rounded border border-stone-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700">
                Amenities (comma-separated)
              </label>
              <input
                type="text"
                value={hallForm.amenities}
                onChange={(e) => setHallForm({ ...hallForm, amenities: e.target.value })}
                placeholder="Central A/C, Bridal Suite, Lighting"
                className="mt-1 w-full rounded border border-stone-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <ImageUploader
                label="Hall Photos"
                folder="halls"
                images={hallForm.images}
                onChange={(images) => setHallForm({ ...hallForm, images })}
              />
              <p className="mt-2 text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                Or add from the hotel photo library
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {HALL_GALLERY_PHOTOS.map((preset) => {
                  const added = hallForm.images.includes(preset.url);
                  return (
                    <button
                      key={preset.url}
                      type="button"
                      disabled={added}
                      onClick={() => setHallForm({ ...hallForm, images: [...hallForm.images, preset.url] })}
                      className={`rounded border px-2 py-0.5 text-[11px] font-medium transition ${
                        added
                          ? 'border-royal-700 bg-royal-50 text-royal-800'
                          : 'border-stone-200 bg-stone-50 text-stone-600 hover:bg-stone-100'
                      }`}
                    >
                      {added ? '✓ ' : '+ '}
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700">Description</label>
              <textarea
                rows="3"
                value={hallForm.description}
                onChange={(e) => setHallForm({ ...hallForm, description: e.target.value })}
                required
                className="mt-1 w-full rounded border border-stone-300 px-3 py-1.5 text-sm"
              />
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold text-stone-700">
              <input
                type="checkbox"
                checked={hallForm.isActive !== false}
                onChange={(e) => setHallForm({ ...hallForm, isActive: e.target.checked })}
                className="h-4 w-4 rounded border-stone-300"
              />
              Active (visible to customers)
            </label>
            <div className="flex gap-2">
              <button
                type="submit"
                className="inline-flex flex-1 items-center justify-center gap-1 rounded bg-royal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-royal-800"
              >
                <Plus className="h-4 w-4" />
                {hallForm.id ? 'Update Hall' : 'Create Hall'}
              </button>
              {hallForm.id && (
                <button
                  type="button"
                  onClick={() => setHallForm(EMPTY_HALL_FORM)}
                  className="rounded border border-stone-300 px-3 py-2 text-xs text-stone-700"
                >
                  Reset
                </button>
              )}
            </div>
          </form>

          <div className="space-y-3 lg:col-span-2">
            {loading ? (
              <div className="h-40 animate-pulse rounded-lg bg-white" />
            ) : (
              halls.map((h) => (
                <div
                  key={h.id}
                  className="flex flex-wrap items-start justify-between gap-4 rounded-lg border border-stone-200 bg-white p-4"
                >
                  <div className="flex items-start gap-3">
                    <img
                      src={getHallImageUrl(h)}
                      alt={h.name}
                      onError={(e) => {
                        e.currentTarget.src = '/assets/halls/kings-court.jpg';
                      }}
                      className="h-20 w-28 shrink-0 rounded-md border border-stone-200 object-cover"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-stone-900">{h.name}</h3>
                        <span className="rounded bg-stone-100 px-2 py-0.5 text-xs font-medium text-stone-700">
                          {formatHallType(h.type)}
                        </span>
                        {!h.isActive && (
                          <span className="rounded bg-rose-100 px-2 py-0.5 text-xs font-semibold text-rose-700">
                            Inactive
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-stone-600">
                        Capacity: {h.capacity} guests • Base Price: {formatLkr(h.basePrice)} •{' '}
                        {h.packages?.length || 0} packages • {hallPhotos(h).length} photo
                        {hallPhotos(h).length === 1 ? '' : 's'}
                      </p>
                      <p className="mt-1 text-xs text-stone-500">{h.description}</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setHallForm({
                          id: h.id,
                          name: h.name,
                          type: h.type,
                          capacity: String(h.capacity),
                          basePrice: String(h.basePrice),
                          description: h.description,
                          amenities: (h.amenities || []).join(', '),
                          images: hallPhotos(h),
                          isActive: h.isActive,
                        })
                      }
                      className="rounded border border-stone-300 px-3 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-50"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteHall(h.id)}
                      className="rounded border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === 'packages' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <form
            onSubmit={handleCreatePackage}
            className="space-y-3 rounded-lg border border-stone-200 bg-white p-5"
          >
            <h2 className="text-base font-bold text-stone-900">Add Hall Package</h2>
            <div>
              <label className="block text-xs font-semibold text-stone-700">Hall</label>
              <select
                value={pkgForm.hallId}
                onChange={(e) => setPkgForm({ ...pkgForm, hallId: e.target.value })}
                required
                className="mt-1 w-full rounded border border-stone-300 px-3 py-1.5 text-sm"
              >
                {halls.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700">Package Name</label>
              <input
                type="text"
                value={pkgForm.name}
                onChange={(e) => setPkgForm({ ...pkgForm, name: e.target.value })}
                placeholder="e.g. Platinum Wedding Package"
                required
                className="mt-1 w-full rounded border border-stone-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700">Price (LKR)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={pkgForm.price}
                onChange={(e) => setPkgForm({ ...pkgForm, price: e.target.value })}
                required
                className="mt-1 w-full rounded border border-stone-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700">
                Inclusions (comma-separated)
              </label>
              <input
                type="text"
                value={pkgForm.inclusions}
                onChange={(e) => setPkgForm({ ...pkgForm, inclusions: e.target.value })}
                placeholder="Buffet, Poruwa, Bridal Suite, Welcome Drink"
                className="mt-1 w-full rounded border border-stone-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700">Description</label>
              <textarea
                rows="3"
                value={pkgForm.description}
                onChange={(e) => setPkgForm({ ...pkgForm, description: e.target.value })}
                required
                className="mt-1 w-full rounded border border-stone-300 px-3 py-1.5 text-sm"
              />
            </div>
            <ImageUploader
              label="Package Photos (optional)"
              folder="packages"
              max={6}
              images={pkgForm.images}
              onChange={(images) => setPkgForm({ ...pkgForm, images })}
            />
            <button
              type="submit"
              className="w-full rounded bg-royal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-royal-800"
            >
              Add Package
            </button>
          </form>

          <div className="space-y-4 lg:col-span-2">
            {halls.map((h) => (
              <div key={h.id} className="rounded-lg border border-stone-200 bg-white p-4">
                <h3 className="font-bold text-stone-900">{h.name} — Packages</h3>
                {(!h.packages || h.packages.length === 0) ? (
                  <p className="mt-2 text-xs text-stone-500">No packages created for this hall.</p>
                ) : (
                  <div className="mt-3 space-y-2">
                    {h.packages.map((p) => (
                      <div key={p.id} className="rounded border border-stone-200 bg-stone-50 px-3 py-2 text-xs">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-3">
                            {p.images?.[0] && (
                              <img
                                src={p.images[0]}
                                alt=""
                                className="h-12 w-16 shrink-0 rounded border border-stone-200 object-cover"
                              />
                            )}
                            <div className="min-w-0">
                              <span className="font-semibold text-stone-900">{p.name}</span> —{' '}
                              <strong className="text-royal-800">{formatLkr(p.price)}</strong>
                              <p className="text-stone-600">{p.description}</p>
                            </div>
                          </div>
                          <div className="flex shrink-0 gap-1.5">
                            <button
                              type="button"
                              onClick={() => setEditingPhotosFor(editingPhotosFor === p.id ? null : p.id)}
                              className="inline-flex items-center gap-1 rounded border border-stone-300 bg-white px-2 py-1 text-stone-700 hover:bg-stone-100"
                            >
                              <Images className="h-3.5 w-3.5" />
                              Photos ({p.images?.length || 0})
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeletePackage(h.id, p.id)}
                              className="rounded border border-rose-200 px-2 py-1 text-rose-700 hover:bg-rose-50"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                        {editingPhotosFor === p.id && (
                          <div className="mt-3 rounded border border-stone-200 bg-white p-3">
                            <ImageUploader
                              label={`${p.name} Photos`}
                              folder="packages"
                              max={6}
                              images={p.images || []}
                              onChange={(images) => handleSavePackagePhotos(h.id, p.id, images)}
                            />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'services' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <form
            onSubmit={handleCreateService}
            className="space-y-3 rounded-lg border border-stone-200 bg-white p-5"
          >
            <h2 className="text-base font-bold text-stone-900">Add Event Service</h2>
            <div>
              <label className="block text-xs font-semibold text-stone-700">Service Name</label>
              <input
                type="text"
                value={svcForm.name}
                onChange={(e) => setSvcForm({ ...svcForm, name: e.target.value })}
                placeholder="e.g. Traditional Ves Dancers & Poruwa"
                required
                className="mt-1 w-full rounded border border-stone-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700">Price (LKR)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={svcForm.price}
                onChange={(e) => setSvcForm({ ...svcForm, price: e.target.value })}
                required
                className="mt-1 w-full rounded border border-stone-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700">Description</label>
              <textarea
                rows="3"
                value={svcForm.description}
                onChange={(e) => setSvcForm({ ...svcForm, description: e.target.value })}
                className="mt-1 w-full rounded border border-stone-300 px-3 py-1.5 text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded bg-royal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-royal-800"
            >
              Add Service
            </button>
          </form>

          <div className="space-y-2 lg:col-span-2">
            {services.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between rounded-lg border border-stone-200 bg-white px-4 py-3 text-sm"
              >
                <div>
                  <span className="font-semibold text-stone-900">{s.name}</span>
                  <span className="ml-2 text-xs font-bold text-royal-800">
                    {formatLkr(s.price)}
                  </span>
                  {s.description && <p className="text-xs text-stone-600">{s.description}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteService(s.id)}
                  className="rounded border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
