import type { CloudinaryVariant } from '@/types/indumentaria';

export const CLOUDINARY_TRANSFORMATIONS: Record<CloudinaryVariant, string> = {
  card: 'f_auto,q_auto,w_600,c_limit',
  detail: 'f_auto,q_auto,w_1600,c_limit',
  thumbnail: 'f_auto,q_auto,w_320,c_limit',
};

const KNOWN_IMAGE_EXTENSION_REGEX = /\.(webp|jpe?g|png|avif)$/i;

/**
 * Builds an optimized Cloudinary delivery URL for an indumentaria catalog image.
 */
export function buildIndumentariaImageUrl(
  publicId: string,
  cloudName: string,
  variant: CloudinaryVariant = 'card'
): string {
  const cleanCloudName = cloudName.trim();
  const cleanPublicId = publicId
    .trim()
    .replace(/^\/+/, '')
    .replace(KNOWN_IMAGE_EXTENSION_REGEX, '');

  if (!cleanCloudName || !cleanPublicId) {
    return '';
  }

  const transformations = CLOUDINARY_TRANSFORMATIONS[variant] ?? CLOUDINARY_TRANSFORMATIONS.card;
  return `https://res.cloudinary.com/${cleanCloudName}/image/upload/${transformations}/${cleanPublicId}`;
}

/**
 * Formats a public ARS price with thousand separators (e.g. "$ 123.001").
 */
export function formatPriceArs(priceArs: number): string {
  if (!Number.isFinite(priceArs) || priceArs < 0) {
    return '$ 0';
  }
  const rounded = Math.round(priceArs);
  return `$ ${rounded.toLocaleString('es-AR')}`;
}
