import { useCallback, useEffect, useState } from 'react';
import { restaurantsApi, facilitiesApi, menuApi } from '../../api/staffApi';
import ImageUploader from '../../components/common/ImageUploader';

const input =
  'w-full rounded-lg border border-brand-line bg-white px-3 py-2 text-sm text-brand-ink focus:border-brand-accent focus:outline-none';
const btnPrimary =
  'rounded-lg bg-brand-primary px-4 py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-50';
const btnGhost =
  'rounded-lg border border-brand-line bg-white px-3 py-1.5 text-sm text-brand-ink transition hover:border-brand-accent';

const RESTAURANT_TYPES = ['RESTAURANT', 'BAR', 'CAFE', 'LOUNGE'];
const FACILITY_CATEGORIES = ['POOL', 'SPA', 'GYM', 'PARKING', 'RECREATION', 'OTHER'];

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-brand-primary">
        {label}
      </span>
      {children}
    </label>
  );
}

function Notice({ error, success }) {
  if (error) return <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>;
  if (success) return <p className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{success}</p>;
  return null;
}

function DeleteButton({ onConfirm }) {
  const [confirming, setConfirming] = useState(false);
  if (!confirming) {
    return (
      <button type="button" className="text-sm text-red-700 hover:underline" onClick={() => setConfirming(true)}>
        Delete
      </button>
    );
  }
  return (
    <span className="flex items-center gap-2 text-sm">
      <span className="text-brand-ink/70">Sure?</span>
      <button
        type="button"
        className="font-medium text-red-700 hover:underline"
        onClick={() => {
          setConfirming(false);
          onConfirm();
        }}
      >
        Yes
      </button>
      <button type="button" className="text-brand-ink hover:underline" onClick={() => setConfirming(false)}>
        No
      </button>
    </span>
  );
}

/* ---------- Restaurants & Facilities (generic CRUD panel) ---------- */

// Photos already saved on a restaurant / facility (facilities keep a gallery, restaurants one cover photo)
function savedPhotos(it) {
  if (Array.isArray(it.images) && it.images.length > 0) return it.images.map((img) => img.imageUrl);
  return it.imageUrl ? [it.imageUrl] : [];
}

function ResourcePanel({ label, api, typeKey, typeOptions, namePlaceholder, photoFolder, maxPhotos = 1 }) {
  const empty = {
    name: '',
    [typeKey]: typeOptions[0],
    description: '',
    openingHours: '',
    location: '',
    images: [],
  };
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(empty);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    api.list().then(setItems).catch((e) => setError(e.message));
  }, [api]);

  useEffect(load, [load]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const reset = () => {
    setForm(empty);
    setEditingId(null);
  };

  const startEdit = (it) => {
    setEditingId(it.id);
    setForm({
      name: it.name || '',
      [typeKey]: it[typeKey] || typeOptions[0],
      description: it.description || '',
      openingHours: it.openingHours || '',
      location: it.location || '',
      images: savedPhotos(it),
    });
    setError('');
    setSuccess('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);
    const payload = { name: form.name.trim(), [typeKey]: form[typeKey] };
    ['description', 'openingHours', 'location'].forEach((k) => {
      const v = form[k].trim();
      if (editingId) payload[k] = v || null;
      else if (v) payload[k] = v;
    });
    // First photo is the cover; facilities also keep the full gallery
    if (editingId || form.images.length > 0) payload.imageUrl = form.images[0] || null;
    if (maxPhotos > 1) payload.images = form.images;
    try {
      if (editingId) await api.update(editingId, payload);
      else await api.create(payload);
      setSuccess(editingId ? `${label} updated.` : `${label} added.`);
      reset();
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id) => {
    setError('');
    setSuccess('');
    try {
      await api.remove(id);
      setSuccess(`${label} deleted.`);
      if (editingId === id) reset();
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <Notice error={error} success={success} />

      <form onSubmit={submit} className="rounded-xl border border-brand-line bg-white p-5">
        <h3 className="mb-4 font-serif text-lg font-semibold text-brand-primary">
          {editingId ? `Edit ${label}` : `Add ${label}`}
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name">
            <input required className={input} placeholder={namePlaceholder} value={form.name} onChange={set('name')} />
          </Field>
          <Field label={typeKey === 'type' ? 'Type' : 'Category'}>
            <select className={input} value={form[typeKey]} onChange={set(typeKey)}>
              {typeOptions.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Opening hours">
            <input className={input} placeholder="8:00 AM - 10:00 PM" value={form.openingHours} onChange={set('openingHours')} />
          </Field>
          <Field label="Location">
            <input className={input} placeholder="Ground Floor" value={form.location} onChange={set('location')} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Description">
              <textarea rows={2} className={input} value={form.description} onChange={set('description')} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <ImageUploader
              label={maxPhotos > 1 ? 'Photos (optional)' : 'Photo (optional)'}
              folder={photoFolder}
              max={maxPhotos}
              images={form.images}
              onChange={(images) => setForm((f) => ({ ...f, images }))}
            />
          </div>
        </div>
        <div className="mt-4 flex gap-2">
          <button type="submit" disabled={saving} className={btnPrimary}>
            {saving ? 'Saving...' : editingId ? 'Update' : 'Add'}
          </button>
          {editingId && (
            <button type="button" className={btnGhost} onClick={reset}>
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="mt-6 space-y-3">
        {items.length === 0 && <p className="text-brand-ink/70">Nothing added yet.</p>}
        {items.map((it) => (
          <div
            key={it.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-line border-l-4 border-l-brand-accent bg-white p-4"
          >
            <div className="flex items-center gap-4">
              {savedPhotos(it)[0] && (
                <img
                  src={savedPhotos(it)[0]}
                  alt=""
                  className="h-16 w-24 shrink-0 rounded-lg border border-brand-line object-cover"
                />
              )}
              <div>
                <p className="font-serif text-lg font-semibold text-brand-ink">{it.name}</p>
                <p className="text-xs font-semibold uppercase tracking-wider text-brand-primary">{it[typeKey]}</p>
                {it.openingHours && <p className="text-sm text-brand-ink/70">{it.openingHours}</p>}
                {maxPhotos > 1 && (
                  <p className="text-xs text-brand-ink/60">
                    {savedPhotos(it).length} photo{savedPhotos(it).length === 1 ? '' : 's'}
                  </p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-4">
              <button type="button" className={btnGhost} onClick={() => startEdit(it)}>
                Edit
              </button>
              <DeleteButton onConfirm={() => remove(it.id)} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- Menu (categories + items) ---------- */

function MenuPanel() {
  const [restaurants, setRestaurants] = useState([]);
  const [restaurantId, setRestaurantId] = useState('');
  const [menu, setMenu] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const emptyCat = { name: '', sortOrder: 1 };
  const emptyItem = { categoryId: '', name: '', description: '', price: '', images: [] };
  const [catForm, setCatForm] = useState(emptyCat);
  const [editingCat, setEditingCat] = useState(null);
  const [itemForm, setItemForm] = useState(emptyItem);
  const [editingItem, setEditingItem] = useState(null);

  useEffect(() => {
    restaurantsApi
      .list()
      .then((data) => {
        setRestaurants(data);
        if (data.length > 0) setRestaurantId(String(data[0].id));
      })
      .catch((e) => setError(e.message));
  }, []);

  const loadMenu = useCallback(() => {
    if (!restaurantId) return;
    menuApi
      .getByRestaurant(restaurantId)
      .then(setMenu)
      .catch((e) => setError(e.message));
  }, [restaurantId]);

  useEffect(() => {
    setMenu(null);
    setEditingCat(null);
    setEditingItem(null);
    setCatForm(emptyCat);
    setItemForm(emptyItem);
    loadMenu();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadMenu]);

  const run = async (fn, okMsg, after) => {
    setError('');
    setSuccess('');
    try {
      await fn();
      setSuccess(okMsg);
      after?.();
      loadMenu();
    } catch (err) {
      setError(err.message);
    }
  };

  const submitCategory = (e) => {
    e.preventDefault();
    const payload = { name: catForm.name.trim(), sortOrder: Number(catForm.sortOrder) || 1 };
    if (editingCat) {
      run(() => menuApi.updateCategory(editingCat, payload), 'Category updated.', () => {
        setEditingCat(null);
        setCatForm(emptyCat);
      });
    } else {
      run(() => menuApi.createCategory({ restaurantId: Number(restaurantId), ...payload }), 'Category added.', () =>
        setCatForm(emptyCat)
      );
    }
  };

  const submitItem = (e) => {
    e.preventDefault();
    const payload = {
      name: itemForm.name.trim(),
      description: itemForm.description.trim(),
      price: Number(itemForm.price),
    };
    if (editingItem || itemForm.images.length > 0) payload.imageUrl = itemForm.images[0] || null;
    if (editingItem) {
      run(() => menuApi.updateItem(editingItem, payload), 'Item updated.', () => {
        setEditingItem(null);
        setItemForm(emptyItem);
      });
    } else {
      run(
        () => menuApi.createItem({ categoryId: Number(itemForm.categoryId), ...payload }),
        'Item added.',
        () => setItemForm((f) => ({ ...emptyItem, categoryId: f.categoryId }))
      );
    }
  };

  const categories = menu?.categories || [];

  return (
    <div>
      <Notice error={error} success={success} />

      <Field label="Restaurant / Bar / Cafe">
        <select className={`${input} sm:max-w-sm`} value={restaurantId} onChange={(e) => setRestaurantId(e.target.value)}>
          {restaurants.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
      </Field>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <form onSubmit={submitCategory} className="rounded-xl border border-brand-line bg-white p-5">
          <h3 className="mb-4 font-serif text-lg font-semibold text-brand-primary">
            {editingCat ? 'Edit category' : 'Add category'}
          </h3>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <Field label="Name">
                <input required className={input} placeholder="Main Courses" value={catForm.name} onChange={(e) => setCatForm({ ...catForm, name: e.target.value })} />
              </Field>
            </div>
            <Field label="Order">
              <input type="number" min="1" className={input} value={catForm.sortOrder} onChange={(e) => setCatForm({ ...catForm, sortOrder: e.target.value })} />
            </Field>
          </div>
          <div className="mt-4 flex gap-2">
            <button type="submit" className={btnPrimary}>
              {editingCat ? 'Update' : 'Add category'}
            </button>
            {editingCat && (
              <button type="button" className={btnGhost} onClick={() => { setEditingCat(null); setCatForm(emptyCat); }}>
                Cancel
              </button>
            )}
          </div>
        </form>

        <form onSubmit={submitItem} className="rounded-xl border border-brand-line bg-white p-5">
          <h3 className="mb-4 font-serif text-lg font-semibold text-brand-primary">
            {editingItem ? 'Edit item' : 'Add item'}
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            {!editingItem && (
              <div className="sm:col-span-2">
                <Field label="Category">
                  <select required className={input} value={itemForm.categoryId} onChange={(e) => setItemForm({ ...itemForm, categoryId: e.target.value })}>
                    <option value="">Select category</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
            )}
            <Field label="Name">
              <input required className={input} value={itemForm.name} onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })} />
            </Field>
            <Field label="Price (LKR)">
              <input required type="number" min="0" step="0.01" className={input} value={itemForm.price} onChange={(e) => setItemForm({ ...itemForm, price: e.target.value })} />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Description">
                <textarea rows={2} className={input} value={itemForm.description} onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })} />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <ImageUploader
                label="Dish photo (optional)"
                folder="menu-items"
                max={1}
                images={itemForm.images}
                onChange={(images) => setItemForm((f) => ({ ...f, images }))}
              />
            </div>
          </div>
          <div className="mt-4 flex gap-2">
            <button type="submit" className={btnPrimary}>
              {editingItem ? 'Update' : 'Add item'}
            </button>
            {editingItem && (
              <button type="button" className={btnGhost} onClick={() => { setEditingItem(null); setItemForm(emptyItem); }}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="mt-8 space-y-6">
        {menu && categories.length === 0 && <p className="text-brand-ink/70">No categories yet. Add one first.</p>}
        {categories.map((cat) => (
          <div key={cat.id} className="rounded-xl border border-brand-line bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-brand-accent pb-2">
              <h4 className="font-serif text-xl font-semibold text-brand-primary">{cat.name}</h4>
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  className={btnGhost}
                  onClick={() => {
                    setEditingCat(cat.id);
                    setCatForm({ name: cat.name, sortOrder: cat.sortOrder ?? 1 });
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                >
                  Edit
                </button>
                <DeleteButton onConfirm={() => run(() => menuApi.deleteCategory(cat.id), 'Category deleted.')} />
              </div>
            </div>
            <div className="mt-3 space-y-2">
              {cat.items.length === 0 && <p className="text-sm text-brand-ink/70">No items.</p>}
              {cat.items.map((item) => (
                <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-brand-ivory px-3 py-2">
                  <div className="flex items-center gap-3">
                    {item.imageUrl && (
                      <img src={item.imageUrl} alt="" className="h-12 w-16 shrink-0 rounded-md border border-brand-line object-cover" />
                    )}
                    <div>
                      <p className="font-medium text-brand-ink">
                        {item.name} <span className="text-brand-primary">· LKR {Number(item.price).toLocaleString()}</span>
                      </p>
                      {item.description && <p className="text-sm text-brand-ink/70">{item.description}</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      className={btnGhost}
                      onClick={() => {
                        setEditingItem(item.id);
                        setItemForm({
                          categoryId: String(cat.id),
                          name: item.name,
                          description: item.description || '',
                          price: String(item.price),
                          images: item.imageUrl ? [item.imageUrl] : [],
                        });
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                    >
                      Edit
                    </button>
                    <DeleteButton onConfirm={() => run(() => menuApi.deleteItem(item.id), 'Item deleted.')} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- Page ---------- */

const TABS = ['Restaurants', 'Menu', 'Facilities'];

export default function ManageMenusPage() {
  const [tab, setTab] = useState('Restaurants');
  const hasToken = !!(localStorage.getItem('staff_token') || localStorage.getItem('token'));

  return (
    <div className="min-h-[70vh] bg-brand-ivory">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <h1 className="font-serif text-4xl font-bold text-brand-primary">Manage Dining &amp; Facilities</h1>
        <div className="mt-2 h-0.5 w-16 bg-brand-accent" />

        {!hasToken && (
          <p className="mt-6 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
            Staff token not found. Please log in first.
          </p>
        )}

        <div className="mt-6 flex flex-wrap gap-2">
          {TABS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                tab === t
                  ? 'bg-brand-primary text-white'
                  : 'border border-brand-line bg-white text-brand-ink hover:border-brand-accent'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="mt-6">
          {tab === 'Restaurants' && (
            <ResourcePanel
              key="r"
              label="Restaurant"
              api={restaurantsApi}
              typeKey="type"
              typeOptions={RESTAURANT_TYPES}
              namePlaceholder="The Royal Pavilion Restaurant"
              photoFolder="restaurants"
              maxPhotos={1}
            />
          )}
          {tab === 'Menu' && <MenuPanel />}
          {tab === 'Facilities' && (
            <ResourcePanel
              key="f"
              label="Facility"
              api={facilitiesApi}
              typeKey="category"
              typeOptions={FACILITY_CATEGORIES}
              namePlaceholder="Infinity Swimming Pool"
              photoFolder="facilities"
              maxPhotos={8}
            />
          )}
        </div>
      </div>
    </div>
  );
}
