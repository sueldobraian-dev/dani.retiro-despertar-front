import { formatPriceArs } from '@/lib/cloudinaryIndumentaria';
import { getWhatsAppUrl } from '@/lib/whatsapp';
import type {
  IndumentariaCategorySlug,
  IndumentariaItem,
  IndumentariaLine,
} from '@/types/indumentaria';

export type IndumentariaSortOption = 'featured' | 'price-asc' | 'price-desc' | 'name-asc';

export type DeliveryPreference = 'punto-comun' | 'domicilio';

export interface IndumentariaFiltersState {
  search: string;
  line: 'all' | IndumentariaLine;
  category: 'all' | IndumentariaCategorySlug;
  brand: 'all' | string;
  size: 'all' | string;
  onlyWithPhotos: boolean;
  sortBy: IndumentariaSortOption;
}

export interface CartItem {
  item: IndumentariaItem;
  quantity: number;
}

export interface WhatsAppOrderDetails {
  deliveryPreference: DeliveryPreference;
  customerName?: string;
  notes?: string;
}

export const CART_STORAGE_KEY = 'despierta-indumentaria-cart';

export const DEFAULT_FILTERS: IndumentariaFiltersState = {
  search: '',
  line: 'all',
  category: 'all',
  brand: 'all',
  size: 'all',
  onlyWithPhotos: false,
  sortBy: 'featured',
};

export const DELIVERY_PREFERENCE_LABELS: Record<DeliveryPreference, string> = {
  'punto-comun': 'Punto de encuentro en común',
  domicilio: 'Visita a domicilio',
};

export const LINE_LABELS: Record<IndumentariaLine, string> = {
  activewear: 'Activewear',
  boho: 'Boho & Suelto',
};

const SIZE_PRIORITY: Record<string, number> = {
  M: 1,
  L: 2,
  Único: 3,
};

export const SORT_STRATEGIES: Record<
  IndumentariaSortOption,
  (a: IndumentariaItem, b: IndumentariaItem) => number
> = {
  featured: (a, b) => {
    if (a.hasPhotos !== b.hasPhotos) {
      return a.hasPhotos ? -1 : 1;
    }
    return 0;
  },
  'price-asc': (a, b) => a.priceArs - b.priceArs || a.name.localeCompare(b.name, 'es'),
  'price-desc': (a, b) => b.priceArs - a.priceArs || a.name.localeCompare(b.name, 'es'),
  'name-asc': (a, b) => a.name.localeCompare(b.name, 'es'),
};

/**
 * Normalizes a text string for accent-insensitive search matching.
 */
export function normalizeSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Extracts distinct sizes ordered predictably (M, L, Único, then alphabetical).
 */
export function getAvailableSizes(items: IndumentariaItem[]): string[] {
  const unique = Array.from(new Set(items.map((item) => item.size).filter(Boolean)));
  return unique.sort((a, b) => {
    const prioA = SIZE_PRIORITY[a] ?? Number.MAX_SAFE_INTEGER;
    const prioB = SIZE_PRIORITY[b] ?? Number.MAX_SAFE_INTEGER;
    if (prioA !== prioB) return prioA - prioB;
    return a.localeCompare(b, 'es');
  });
}

/**
 * Filters and sorts catalog items according to active user filters.
 */
export function filterAndSortCatalog(
  items: IndumentariaItem[],
  filters: IndumentariaFiltersState
): IndumentariaItem[] {
  const query = normalizeSearch(filters.search);

  const filtered = items.filter((item) => {
    if (filters.line !== 'all' && item.line !== filters.line) return false;
    if (filters.category !== 'all' && item.category !== filters.category) return false;
    if (filters.brand !== 'all' && item.brandSlug !== filters.brand) return false;
    if (filters.size !== 'all' && item.size !== filters.size) return false;
    if (filters.onlyWithPhotos && !item.hasPhotos) return false;

    if (query) {
      const searchable = normalizeSearch(
        `${item.name} ${item.code} ${item.supplierCode} ${item.brand} ${item.color} ${item.variantLabel}`
      );
      if (!searchable.includes(query)) return false;
    }

    return true;
  });

  const comparator = SORT_STRATEGIES[filters.sortBy] ?? SORT_STRATEGIES.featured;
  return [...filtered].sort(comparator);
}

/**
 * Adds a garment to the bag or increments its quantity, clamped to available stock.
 */
export function addItemToCart(
  cart: CartItem[],
  item: IndumentariaItem,
  quantity = 1
): CartItem[] {
  if (!Number.isFinite(quantity) || quantity <= 0 || item.stock <= 0) {
    return cart;
  }

  const safeQuantity = Math.floor(quantity);
  const existing = cart.find((entry) => entry.item.id === item.id);

  if (existing) {
    const nextQty = Math.min(existing.quantity + safeQuantity, item.stock);
    return cart.map((entry) =>
      entry.item.id === item.id ? { ...entry, quantity: nextQty } : entry
    );
  }

  return [...cart, { item, quantity: Math.min(safeQuantity, item.stock) }];
}

/**
 * Updates the quantity of an item in the bag; removes it if quantity <= 0.
 */
export function updateCartItemQuantity(
  cart: CartItem[],
  itemId: string,
  nextQuantity: number
): CartItem[] {
  if (!Number.isFinite(nextQuantity) || nextQuantity <= 0) {
    return removeItemFromCart(cart, itemId);
  }

  const targetQty = Math.floor(nextQuantity);
  return cart.map((entry) =>
    entry.item.id === itemId
      ? { ...entry, quantity: Math.min(targetQty, entry.item.stock) }
      : entry
  );
}

/**
 * Removes an item from the bag by ID.
 */
export function removeItemFromCart(cart: CartItem[], itemId: string): CartItem[] {
  return cart.filter((entry) => entry.item.id !== itemId);
}

/**
 * Computes total units, distinct lines, and total ARS amount in the bag.
 */
export function getCartTotals(cart: CartItem[]): {
  totalItems: number;
  totalPriceArs: number;
  distinctItems: number;
} {
  return cart.reduce(
    (acc, entry) => ({
      totalItems: acc.totalItems + entry.quantity,
      totalPriceArs: acc.totalPriceArs + entry.item.priceArs * entry.quantity,
      distinctItems: acc.distinctItems + 1,
    }),
    { totalItems: 0, totalPriceArs: 0, distinctItems: 0 }
  );
}

/**
 * Restores the persisted bag from localStorage, validating IDs and stock against the catalog.
 */
export function loadCartFromStorage(itemsCatalog: IndumentariaItem[]): CartItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const byId = new Map(itemsCatalog.map((item) => [item.id, item]));
    const restored: CartItem[] = [];

    for (const entry of parsed) {
      if (!entry || typeof entry !== 'object') continue;
      const { id, quantity } = entry as { id?: unknown; quantity?: unknown };
      if (typeof id !== 'string' || typeof quantity !== 'number' || !Number.isFinite(quantity)) {
        continue;
      }
      const catalogItem = byId.get(id);
      if (!catalogItem || catalogItem.stock <= 0 || quantity <= 0) continue;
      restored.push({
        item: catalogItem,
        quantity: Math.min(Math.floor(quantity), catalogItem.stock),
      });
    }

    return restored;
  } catch {
    return [];
  }
}

/**
 * Persists a compact representation of the bag to localStorage.
 */
export function saveCartToStorage(cart: CartItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    const compact = cart.map((entry) => ({
      id: entry.item.id,
      quantity: entry.quantity,
    }));
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(compact));
  } catch {
    // Ignore storage quota or private-mode failures
  }
}

/**
 * Builds the plain-text WhatsApp order inquiry message with items, prices, and meeting modality.
 */
export function buildIndumentariaWhatsAppMessage(
  cart: CartItem[],
  details: WhatsAppOrderDetails
): string {
  const modalityLabel =
    DELIVERY_PREFERENCE_LABELS[details.deliveryPreference] ??
    DELIVERY_PREFERENCE_LABELS['punto-comun'];

  if (cart.length === 0) {
    return '¡Hola! Estoy viendo el catálogo de Despierta indumentaria holística y me gustaría consultar por prendas disponibles.';
  }

  const { totalItems, totalPriceArs } = getCartTotals(cart);

  const lines = [
    '¡Hola! Te paso mi selección de Despierta indumentaria holística:',
    '',
    ...cart.map((entry, index) => {
      const subtotal = formatPriceArs(entry.item.priceArs * entry.quantity);
      return `${index + 1}. ${entry.item.name} (${entry.item.brand} | Cód. ${entry.item.code} | ${entry.item.variantLabel}) x${entry.quantity} — ${subtotal}`;
    }),
    '',
    `Total estimado (${totalItems} ${totalItems === 1 ? 'prenda' : 'prendas'}): ${formatPriceArs(totalPriceArs)}`,
    `Modalidad preferida: ${modalityLabel}`,
  ];

  const cleanName = details.customerName?.trim();
  const cleanNotes = details.notes?.trim();

  if (cleanName) {
    lines.push(`Nombre: ${cleanName}`);
  }
  if (cleanNotes) {
    lines.push(`Zona / Comentarios: ${cleanNotes}`);
  }

  lines.push('', '¿Coordinamos disponibilidad, punto de encuentro o visita?');
  return lines.join('\n');
}

/**
 * Builds the encoded WhatsApp dispatch URL for the selected garments.
 */
export function buildIndumentariaWhatsAppUrl(
  cart: CartItem[],
  details: WhatsAppOrderDetails
): string {
  return getWhatsAppUrl(buildIndumentariaWhatsAppMessage(cart, details));
}

export const PRODUCT_QUERY_PARAM = 'producto';

export type ShareProductResult = 'shared' | 'copied' | 'cancelled' | 'error';

const DEFAULT_CATALOG_ORIGIN = 'https://retiro-despertar.vercel.app';
const DEFAULT_CATALOG_PATH = '/despierta-indumentaria-holistica';

/**
 * Builds the public white-label URL slug for a garment without exposing internal supplier prefixes.
 */
export function getProductQuerySlug(item: IndumentariaItem): string {
  return item.id.replace(/^lolelole-/i, `${item.brandSlug}-`).toLowerCase();
}

const PRODUCT_QUERY_MATCHERS: Array<(item: IndumentariaItem, normalized: string) => boolean> = [
  (item, normalized) => getProductQuerySlug(item).toLowerCase() === normalized,
  (item, normalized) => item.id.toLowerCase() === normalized,
  (item, normalized) => item.code.toLowerCase() === normalized,
];

/**
 * Resolves a garment from the `producto` query param using canonical slug, legacy ID, or code.
 */
export function findProductByQueryParam(
  items: IndumentariaItem[],
  rawParam: string | null | undefined
): IndumentariaItem | null {
  const trimmed = rawParam?.trim();
  if (!trimmed) return null;

  const normalized = trimmed.toLowerCase();
  for (const matcher of PRODUCT_QUERY_MATCHERS) {
    const match = items.find((item) => matcher(item, normalized));
    if (match) return match;
  }

  return null;
}

/**
 * Builds the relative URL preserving unrelated query params and hash while toggling `producto`.
 */
export function buildProductUrlWithParams(
  currentHref: string,
  item: IndumentariaItem | null
): string {
  const url = new URL(currentHref, DEFAULT_CATALOG_ORIGIN);

  if (item) {
    url.searchParams.set(PRODUCT_QUERY_PARAM, getProductQuerySlug(item));
  } else {
    url.searchParams.delete(PRODUCT_QUERY_PARAM);
  }

  return `${url.pathname}${url.search}${url.hash}`;
}

/**
 * Builds a clean absolute share URL for a specific garment without UTM or hash noise.
 */
export function buildProductShareUrl(item: IndumentariaItem, currentHref?: string): string {
  const slug = encodeURIComponent(getProductQuerySlug(item));
  const sourceHref = currentHref ?? (typeof window !== 'undefined' ? window.location.href : '');

  if (sourceHref) {
    try {
      const parsed = new URL(sourceHref);
      return `${parsed.origin}${parsed.pathname}?${PRODUCT_QUERY_PARAM}=${slug}`;
    } catch {
      // Fallback to relative path when sourceHref cannot be parsed as an absolute URL
    }
  }

  return `${DEFAULT_CATALOG_PATH}?${PRODUCT_QUERY_PARAM}=${slug}`;
}

/**
 * Builds the share metadata payload (title, text, and clean URL) for a garment.
 */
export function buildProductShareData(
  item: IndumentariaItem,
  currentHref?: string
): { title: string; text: string; url: string } {
  return {
    title: `${item.name} | Despierta indumentaria holística`,
    text: `Mirá esta prenda de Despierta indumentaria holística: ${item.name} (${item.variantLabel}) — ${formatPriceArs(item.priceArs)}`,
    url: buildProductShareUrl(item, currentHref),
  };
}

/**
 * Shares a garment link via Web Share API when available, falling back to clipboard copy.
 */
export async function shareProductLink(
  item: IndumentariaItem,
  currentHref?: string
): Promise<ShareProductResult> {
  const shareData = buildProductShareData(item, currentHref);

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share(shareData);
      return 'shared';
    } catch (error) {
      if ((error as { name?: string } | null)?.name === 'AbortError') {
        return 'cancelled';
      }
    }
  }

  if (
    typeof navigator !== 'undefined' &&
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === 'function'
  ) {
    try {
      await navigator.clipboard.writeText(shareData.url);
      return 'copied';
    } catch {
      // Continue to legacy execCommand fallback
    }
  }

  if (typeof document !== 'undefined') {
    const textarea = document.createElement('textarea');
    textarea.value = shareData.url;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);

    try {
      textarea.select();
      const copied = document.execCommand('copy');
      if (copied) return 'copied';
    } catch {
      return 'error';
    } finally {
      document.body.removeChild(textarea);
    }
  }

  return 'error';
}
