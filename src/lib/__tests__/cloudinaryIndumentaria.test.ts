import { describe, it, expect } from 'vitest';
import catalogData from '@/data/indumentaria/catalog.json';
import {
  CLOUDINARY_TRANSFORMATIONS,
  buildIndumentariaImageUrl,
  formatPriceArs,
} from '@/lib/cloudinaryIndumentaria';
import type { IndumentariaCatalog } from '@/types/indumentaria';

const catalog = catalogData as IndumentariaCatalog;

describe('cloudinaryIndumentaria helpers', () => {
  const samplePublicId = 'lolelole-6116-choco-set-calza-larga-01';

  it('builds optimized Cloudinary delivery URLs for card, detail, and thumbnail variants', () => {
    expect(buildIndumentariaImageUrl(samplePublicId, 'mi-cloud')).toBe(
      `https://res.cloudinary.com/mi-cloud/image/upload/${CLOUDINARY_TRANSFORMATIONS.card}/${samplePublicId}`
    );
    expect(buildIndumentariaImageUrl(samplePublicId, 'mi-cloud', 'detail')).toBe(
      `https://res.cloudinary.com/mi-cloud/image/upload/${CLOUDINARY_TRANSFORMATIONS.detail}/${samplePublicId}`
    );
    expect(buildIndumentariaImageUrl(samplePublicId, 'mi-cloud', 'thumbnail')).toBe(
      `https://res.cloudinary.com/mi-cloud/image/upload/${CLOUDINARY_TRANSFORMATIONS.thumbnail}/${samplePublicId}`
    );
  });

  it('normalizes leading slashes and file extensions on publicId', () => {
    expect(
      buildIndumentariaImageUrl(`/${samplePublicId}.webp`, '  mi-cloud  ', 'card')
    ).toBe(
      `https://res.cloudinary.com/mi-cloud/image/upload/${CLOUDINARY_TRANSFORMATIONS.card}/${samplePublicId}`
    );

    expect(
      buildIndumentariaImageUrl(
        'k-lipso-t0257-marron-pantalon-plisado-01.jpg',
        'mi-cloud',
        'detail'
      )
    ).toBe(
      `https://res.cloudinary.com/mi-cloud/image/upload/${CLOUDINARY_TRANSFORMATIONS.detail}/k-lipso-t0257-marron-pantalon-plisado-01`
    );
  });

  it('returns empty string when publicId or cloudName is blank', () => {
    expect(buildIndumentariaImageUrl('', 'mi-cloud')).toBe('');
    expect(buildIndumentariaImageUrl('   ', 'mi-cloud')).toBe('');
    expect(buildIndumentariaImageUrl(samplePublicId, '')).toBe('');
    expect(buildIndumentariaImageUrl(samplePublicId, '   ')).toBe('');
  });

  it('formats ARS retail prices cleanly and handles invalid or negative values safely', () => {
    expect(formatPriceArs(123001)).toMatch(/^\$\s123[.,]001$/);
    expect(formatPriceArs(24990)).toMatch(/^\$\s24[.,]990$/);
    expect(formatPriceArs(0)).toBe('$ 0');
    expect(formatPriceArs(-500)).toBe('$ 0');
    expect(formatPriceArs(Number.NaN)).toBe('$ 0');
  });
});

describe('indumentaria unified catalog.json integrity', () => {
  it('contains exact inventory counts across Despierta, TAJ MAHAL, and K-Lipso', () => {
    expect(catalog.summary).toEqual({
      totalItems: 31,
      totalUnits: 38,
      itemsWithPhotos: 25,
      itemsPendingPhotos: 6,
      totalPhotos: 123,
    });
    expect(catalog.items).toHaveLength(31);
    expect(catalog.brands.some((b) => b.slug === 'despierta' && b.name === 'Despierta')).toBe(true);
    expect(catalog.brands.some((b) => /lolelole/i.test(b.slug) || /lolelole/i.test(b.name))).toBe(false);

    const tajMahalBrand = catalog.brands.find((b) => b.slug === 'taj-mahal');
    expect(tajMahalBrand?.photoCount).toBe(8);
    for (const id of ['taj-mahal-k06', 'taj-mahal-k04', 'taj-mahal-sk16', 'taj-mahal-sk8']) {
      const item = catalog.items.find((i) => i.id === id);
      expect(item?.hasPhotos).toBe(true);
      expect(item?.images).toHaveLength(2);
    }
  });

  it('has unique IDs, positive public retail prices, Dynamic Folder Mode publicIds, and zero cost/margin leaks', () => {
    const ids = new Set<string>();
    const forbiddenKeys = ['cost', 'costo', 'margin', 'margen', 'costounitario', 'costototal'];

    for (const item of catalog.items) {
      expect(ids.has(item.id)).toBe(false);
      ids.add(item.id);

      expect(item.priceArs).toBeGreaterThan(0);
      expect(item.stock).toBeGreaterThanOrEqual(1);
      expect(item.cloudinaryFolder).toBe('despierta-indumentaria');
      expect(['activewear', 'boho']).toContain(item.line);
      expect(item.brand).not.toMatch(/lolelole/i);
      expect(item.brandSlug).not.toMatch(/lolelole/i);

      const keysLower = Object.keys(item).map((k) => k.toLowerCase());
      for (const forbidden of forbiddenKeys) {
        expect(keysLower.some((k) => k.includes(forbidden))).toBe(false);
      }

      if (item.hasPhotos) {
        expect(item.primaryImage).not.toBeNull();
        expect(item.images.length).toBeGreaterThan(0);
        expect(item.primaryImage!.alt).not.toMatch(/lolelole/i);
        for (const img of item.images) {
          expect(img.publicId).toMatch(/^[a-z0-9-]+$/);
          expect(img.alt).not.toMatch(/lolelole/i);
        }
        const url = buildIndumentariaImageUrl(item.primaryImage!.publicId, 'demo-cloud', 'card');
        expect(url).toMatch(/^https:\/\/res\.cloudinary\.com\/demo-cloud\/image\/upload\//);
      } else {
        expect(item.primaryImage).toBeNull();
        expect(item.images).toHaveLength(0);
      }
    }
  });
});
