import axiosClient from './axiosClient';

// Cloudinary's free plan accepts images up to 10 MB
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'image/avif'];

/**
 * Cloudinary delivery settings, added to every uploaded photo's URL:
 *  - f_auto: modern format (WebP/AVIF) where the browser supports it
 *  - q_auto:best: highest automatic quality, so photos never look washed out
 *  - c_limit,w_2400: never upscale, cap very large phone photos at 2400px wide
 */
const DELIVERY = 'f_auto,q_auto:best,c_limit,w_2400';

export function withDeliverySettings(url) {
  if (!url || !url.includes('res.cloudinary.com') || !url.includes('/image/upload/')) return url;
  if (url.includes(`/image/upload/${DELIVERY}/`)) return url;
  return url.replace('/image/upload/', `/image/upload/${DELIVERY}/`);
}

export function validateImageFile(file) {
  if (!file) return 'No file selected.';
  if (file.type && !ACCEPTED_TYPES.includes(file.type) && !file.type.startsWith('image/')) {
    return `${file.name} is not an image.`;
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return `${file.name} is larger than 10 MB. Please choose a smaller photo.`;
  }
  return null;
}

/**
 * Upload one photo from the admin's device straight to Cloudinary.
 * The backend only signs the request (so the API secret stays on the server).
 * @param {File} file
 * @param {'rooms'|'halls'|'packages'|'restaurants'|'menu-items'|'facilities'} folder
 * @returns {Promise<string>} the photo's public URL
 */
export async function uploadImage(file, folder) {
  const problem = validateImageFile(file);
  if (problem) throw new Error(problem);

  const { data } = await axiosClient.post('/uploads/signature', { folder });
  const { cloudName, apiKey, timestamp, signature, folder: targetFolder } = data.data;

  const form = new FormData();
  form.append('file', file);
  form.append('api_key', apiKey);
  form.append('timestamp', String(timestamp));
  form.append('signature', signature);
  form.append('folder', targetFolder);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: 'POST',
    body: form,
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.secure_url) {
    throw new Error(body?.error?.message || 'Photo upload failed. Please try again.');
  }
  return withDeliverySettings(body.secure_url);
}

/** Readable message from an upload error (API or Cloudinary). */
export function uploadErrorMessage(error) {
  return error?.response?.data?.message || error?.message || 'Photo upload failed.';
}
