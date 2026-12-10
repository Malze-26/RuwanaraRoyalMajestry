import { useRef, useState } from 'react';
import { ImagePlus, Loader2, Star, Trash2, UploadCloud } from 'lucide-react';
import { uploadErrorMessage, uploadImage } from '../../api/uploadApi';

/**
 * Admin photo picker: upload one or more photos from the device (to Cloudinary),
 * reorder the cover photo, remove photos, or paste an existing image link.
 *
 * @param {string[]} images     current photo URLs (first one is the cover)
 * @param {(urls: string[]) => void} onChange
 * @param {string} folder       Cloudinary sub-folder: rooms | halls | packages | restaurants | menu-items | facilities
 * @param {number} [max=12]     maximum number of photos (1 = single photo)
 */
export default function ImageUploader({ images = [], onChange, folder, max = 12, label = 'Photos', hint }) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(0);
  const [errors, setErrors] = useState([]);
  const [dragOver, setDragOver] = useState(false);
  const [linkValue, setLinkValue] = useState('');

  const single = max === 1;
  const remaining = Math.max(0, max - images.length);
  const canAdd = single || remaining > 0;

  const handleFiles = async (fileList) => {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;

    // Single-photo fields replace the current photo
    const allowed = single ? files.slice(0, 1) : files.slice(0, remaining);
    const skipped = files.length - allowed.length;
    const nextErrors = skipped > 0 ? [`Only ${max} photo${max === 1 ? '' : 's'} allowed — ${skipped} not added.`] : [];

    setErrors(nextErrors);
    setUploading(allowed.length);

    const results = await Promise.allSettled(allowed.map((file) => uploadImage(file, folder)));
    const urls = [];
    results.forEach((result, i) => {
      if (result.status === 'fulfilled') urls.push(result.value);
      else nextErrors.push(`${allowed[i].name}: ${uploadErrorMessage(result.reason)}`);
    });

    setUploading(0);
    setErrors(nextErrors);
    if (urls.length > 0) onChange(single ? urls.slice(0, 1) : [...images, ...urls]);
    if (inputRef.current) inputRef.current.value = '';
  };

  const removeAt = (index) => onChange(images.filter((_, i) => i !== index));
  const makeCover = (index) => onChange([images[index], ...images.filter((_, i) => i !== index)]);

  const addLink = () => {
    const url = linkValue.trim();
    if (!url) return;
    if (!/^https?:\/\//i.test(url) && !url.startsWith('/')) {
      setErrors(['Links must start with https:// or / (for photos in the website folder).']);
      return;
    }
    setErrors([]);
    onChange(single ? [url] : [...images.filter((u) => u !== url), url].slice(0, max));
    setLinkValue('');
  };

  return (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-[#123D35]">{label}</span>
        {!single && (
          <span className="text-xs text-[#26332F]/60">
            {images.length}/{max} photos{images.length > 0 ? ' · first photo is the cover' : ''}
          </span>
        )}
      </div>

      {images.length > 0 && (
        <ul className={`grid gap-3 ${single ? 'grid-cols-1 sm:max-w-xs' : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'}`}>
          {images.map((url, index) => (
            <li
              key={url}
              className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]"
            >
              <img src={url} alt={`Photo ${index + 1}`} className="h-full w-full object-cover" loading="lazy" />
              {index === 0 && !single && (
                <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-[#123D35]/90 px-2 py-0.5 text-[11px] font-semibold text-[#F7F4ED]">
                  <Star className="h-3 w-3 fill-[#C5A46D] text-[#C5A46D]" aria-hidden="true" /> Cover
                </span>
              )}
              <div className="absolute inset-x-0 bottom-0 flex justify-end gap-1.5 bg-gradient-to-t from-black/60 to-transparent p-2 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                {index > 0 && !single && (
                  <button
                    type="button"
                    onClick={() => makeCover(index)}
                    className="rounded-lg bg-white/90 px-2 py-1 text-[11px] font-semibold text-[#123D35] hover:bg-white"
                  >
                    Make cover
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => removeAt(index)}
                  aria-label={`Remove photo ${index + 1}`}
                  className="rounded-lg bg-white/90 p-1.5 text-rose-700 hover:bg-white"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {canAdd && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            handleFiles(e.dataTransfer.files);
          }}
          className={`flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-6 text-center transition ${
            dragOver ? 'border-[#C5A46D] bg-[#C5A46D]/10' : 'border-[#E8E2D6] bg-[#F7F4ED]/60'
          }`}
        >
          {uploading > 0 ? (
            <p className="inline-flex items-center gap-2 text-sm font-medium text-[#123D35]">
              <Loader2 className="h-4 w-4 animate-spin text-[#C5A46D]" />
              Uploading {uploading} photo{uploading === 1 ? '' : 's'}…
            </p>
          ) : (
            <>
              <UploadCloud className="h-7 w-7 text-[#C5A46D]" aria-hidden="true" />
              <p className="text-sm text-[#26332F]/75">
                Drag photos here, or{' '}
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="font-semibold text-[#123D35] underline decoration-[#C5A46D] underline-offset-2 hover:text-[#0E2F29]"
                >
                  choose from your device
                </button>
              </p>
              <p className="text-xs text-[#26332F]/55">
                {hint || `JPG, PNG or WebP · up to 10 MB each${single ? '' : ` · ${remaining} more allowed`}`}
              </p>
            </>
          )}
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            multiple={!single}
            className="hidden"
            onChange={(e) => handleFiles(e.target.files)}
          />
        </div>
      )}

      <div className="flex gap-2">
        <input
          type="text"
          value={linkValue}
          onChange={(e) => setLinkValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addLink();
            }
          }}
          placeholder="…or paste an image link (https://… or /images/hotel/…)"
          className="min-w-0 flex-1 rounded-xl border border-[#E8E2D6] bg-white px-3 py-2 text-xs text-[#26332F] focus:border-[#123D35] focus:outline-none"
        />
        <button
          type="button"
          onClick={addLink}
          disabled={!linkValue.trim() || !canAdd}
          className="inline-flex items-center gap-1 rounded-xl border border-[#E8E2D6] bg-white px-3 py-2 text-xs font-semibold text-[#123D35] transition hover:border-[#C5A46D] disabled:opacity-50"
        >
          <ImagePlus className="h-3.5 w-3.5" /> Add link
        </button>
      </div>

      {errors.length > 0 && (
        <ul className="space-y-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700" role="alert">
          {errors.map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
