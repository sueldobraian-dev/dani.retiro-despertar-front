export type IndumentariaLine = 'activewear' | 'boho';

export type IndumentariaCategorySlug =
  | 'sets'
  | 'tops'
  | 'calzas'
  | 'pantalones'
  | 'vestidos'
  | 'polleras'
  | 'remeras-y-blusas'
  | 'abrigos'
  | 'shorts';

export type CloudinaryVariant = 'card' | 'detail' | 'thumbnail';

export interface IndumentariaImage {
  publicId: string;
  fileName: string;
  format: string;
  alt: string;
}

export interface IndumentariaItem {
  id: string;
  code: string;
  supplierCode: string;
  brand: string;
  brandSlug: string;
  line: IndumentariaLine;
  name: string;
  category: IndumentariaCategorySlug;
  color: string;
  size: string;
  variantLabel: string;
  stock: number;
  priceArs: number;
  isPromo: boolean;
  cloudinaryFolder: string;
  hasPhotos: boolean;
  primaryImage: IndumentariaImage | null;
  images: IndumentariaImage[];
}

export interface IndumentariaBrandSummary {
  slug: string;
  name: string;
  itemCount: number;
  unitCount: number;
  photoCount: number;
}

export interface IndumentariaCategorySummary {
  slug: IndumentariaCategorySlug;
  label: string;
  itemCount: number;
}

export interface IndumentariaCatalog {
  version: string;
  generatedAt: string;
  currency: 'ARS';
  cloudinary: {
    baseFolder: string;
    urlTemplate: string;
    transformations: Record<CloudinaryVariant, string>;
  };
  brands: IndumentariaBrandSummary[];
  categories: IndumentariaCategorySummary[];
  summary: {
    totalItems: number;
    totalUnits: number;
    itemsWithPhotos: number;
    itemsPendingPhotos: number;
    totalPhotos: number;
  };
  items: IndumentariaItem[];
}
