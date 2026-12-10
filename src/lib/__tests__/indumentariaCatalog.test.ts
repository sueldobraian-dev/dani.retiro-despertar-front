import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import catalogData from '@/data/indumentaria/catalog.json';
import {
  addItemToCart,
  buildIndumentariaWhatsAppMessage,
  buildIndumentariaWhatsAppUrl,
  buildProductShareData,
  buildProductShareUrl,
  buildProductUrlWithParams,
  CART_STORAGE_KEY,
  DEFAULT_FILTERS,
  filterAndSortCatalog,
  findProductByQueryParam,
  getAvailableSizes,
  getCartTotals,
  getProductQuerySlug,
  loadCartFromStorage,
  PRODUCT_QUERY_PARAM,
  removeItemFromCart,
  saveCartToStorage,
  shareProductLink,
  updateCartItemQuantity,
} from '@/lib/indumentariaCatalog';
import type { IndumentariaCatalog, IndumentariaItem } from '@/types/indumentaria';

const catalog = catalogData as IndumentariaCatalog;
const items = catalog.items;

const itemStock1 = items.find((i) => i.id === 'lolelole-6116-choco-l')!;
const itemStock2 = items.find((i) => i.id === 'k-lipso-r0805')!;
const itemNoPhotos = items.find((i) => !i.hasPhotos)!;

describe('indumentariaCatalog filters and sorting', () => {
  it('filters by accent-insensitive search across name, code, brand, and color', () => {
    const byCode = filterAndSortCatalog(items, { ...DEFAULT_FILTERS, search: 't0257' });
    expect(byCode.map((i) => i.id)).toEqual(['k-lipso-t0257']);

    const byAccent = filterAndSortCatalog(items, { ...DEFAULT_FILTERS, search: 'pantalon' });
    expect(byAccent.length).toBeGreaterThanOrEqual(3);
    expect(byAccent.every((i) => i.name.toLowerCase().includes('pantalón'))).toBe(true);

    const byColor = filterAndSortCatalog(items, { ...DEFAULT_FILTERS, search: 'verde sage' });
    expect(byColor.map((i) => i.id)).toEqual(['lolelole-2054-verde-sage-m']);
  });

  it('filters by line, category, brand, size, and onlyWithPhotos', () => {
    const activewearOnly = filterAndSortCatalog(items, { ...DEFAULT_FILTERS, line: 'activewear' });
    expect(activewearOnly).toHaveLength(13);

    const bohoTops = filterAndSortCatalog(items, {
      ...DEFAULT_FILTERS,
      line: 'boho',
      category: 'tops',
    });
    expect(bohoTops.every((i) => i.line === 'boho' && i.category === 'tops')).toBe(true);
    expect(bohoTops.length).toBeGreaterThan(0);

    const despiertaSizeM = filterAndSortCatalog(items, {
      ...DEFAULT_FILTERS,
      brand: 'despierta',
      size: 'M',
    });
    expect(
      despiertaSizeM.every((i) => i.brandSlug === 'despierta' && i.brand === 'Despierta' && i.size === 'M')
    ).toBe(true);
    expect(despiertaSizeM.length).toBe(3);

    const byDespiertaSearch = filterAndSortCatalog(items, {
      ...DEFAULT_FILTERS,
      search: 'despierta',
    });
    expect(byDespiertaSearch).toHaveLength(13);
    expect(byDespiertaSearch.every((i) => i.brandSlug === 'despierta')).toBe(true);

    const byLoleSearch = filterAndSortCatalog(items, {
      ...DEFAULT_FILTERS,
      search: 'lolelole',
    });
    expect(byLoleSearch).toHaveLength(0);

    const withPhotos = filterAndSortCatalog(items, {
      ...DEFAULT_FILTERS,
      onlyWithPhotos: true,
    });
    expect(withPhotos).toHaveLength(25);
    expect(withPhotos.every((i) => i.hasPhotos)).toBe(true);
  });

  it('sorts featured with photographed items first, plus price-asc, price-desc, and name-asc', () => {
    const featured = filterAndSortCatalog(items, { ...DEFAULT_FILTERS, sortBy: 'featured' });
    const firstNoPhotoIdx = featured.findIndex((i) => !i.hasPhotos);
    expect(firstNoPhotoIdx).toBe(25);
    expect(featured.slice(0, firstNoPhotoIdx).every((i) => i.hasPhotos)).toBe(true);

    const priceAsc = filterAndSortCatalog(items, { ...DEFAULT_FILTERS, sortBy: 'price-asc' });
    expect(priceAsc[0].priceArs).toBeLessThanOrEqual(priceAsc[1].priceArs);
    expect(priceAsc[0].priceArs).toBe(24990);

    const priceDesc = filterAndSortCatalog(items, { ...DEFAULT_FILTERS, sortBy: 'price-desc' });
    expect(priceDesc[0].priceArs).toBeGreaterThanOrEqual(priceDesc[1].priceArs);
    expect(priceDesc[0].priceArs).toBe(96811);

    const nameAsc = filterAndSortCatalog(items, { ...DEFAULT_FILTERS, sortBy: 'name-asc' });
    expect(nameAsc[0].name.localeCompare(nameAsc[1].name, 'es')).toBeLessThanOrEqual(0);
  });

  it('returns available sizes in predictable order', () => {
    expect(getAvailableSizes(items)).toEqual(['M', 'L', 'Único']);
  });
});

describe('indumentariaCatalog cart and localStorage persistence', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('adds items, caps quantities to stock, updates, removes, and computes totals', () => {
    let cart = addItemToCart([], itemStock1, 1);
    expect(cart).toHaveLength(1);
    expect(cart[0].quantity).toBe(1);

    // Stock is 1, attempting to add more keeps quantity at 1
    cart = addItemToCart(cart, itemStock1, 2);
    expect(cart[0].quantity).toBe(1);

    // Item with stock 2 allows 2 units
    cart = addItemToCart(cart, itemStock2, 1);
    cart = updateCartItemQuantity(cart, itemStock2.id, 5);
    expect(cart.find((c) => c.item.id === itemStock2.id)?.quantity).toBe(2);

    const totals = getCartTotals(cart);
    expect(totals.distinctItems).toBe(2);
    expect(totals.totalItems).toBe(3);
    expect(totals.totalPriceArs).toBe(itemStock1.priceArs + itemStock2.priceArs * 2);

    // Decrementing to 0 removes the item
    cart = updateCartItemQuantity(cart, itemStock1.id, 0);
    expect(cart).toHaveLength(1);

    // Invalid/negative quantity add is ignored
    const zeroStockItem: IndumentariaItem = { ...itemNoPhotos, stock: 0 };
    expect(addItemToCart(cart, zeroStockItem, 1)).toEqual(cart);
    expect(addItemToCart(cart, itemStock1, -3)).toEqual(cart);

    cart = removeItemFromCart(cart, itemStock2.id);
    expect(cart).toHaveLength(0);
  });

  it('persists cart to localStorage, clamps restored stock, ignores unknown IDs, and recovers from bad JSON', () => {
    const cart = addItemToCart(addItemToCart([], itemStock1, 1), itemStock2, 2);
    saveCartToStorage(cart);

    const restored = loadCartFromStorage(items);
    expect(restored).toHaveLength(2);
    expect(restored[0].item.id).toBe(itemStock1.id);
    expect(restored[1].quantity).toBe(2);

    // Tampered storage with unknown ID and excessive quantity
    window.localStorage.setItem(
      CART_STORAGE_KEY,
      JSON.stringify([
        { id: 'non-existent', quantity: 3 },
        { id: itemStock1.id, quantity: 99 },
        { id: itemStock2.id, quantity: -1 },
      ])
    );
    const sanitized = loadCartFromStorage(items);
    expect(sanitized).toHaveLength(1);
    expect(sanitized[0].item.id).toBe(itemStock1.id);
    expect(sanitized[0].quantity).toBe(1);

    // Corrupted JSON
    window.localStorage.setItem(CART_STORAGE_KEY, '{invalid-json');
    expect(loadCartFromStorage(items)).toEqual([]);
  });
});

describe('indumentariaCatalog WhatsApp dispatch formatting', () => {
  it('builds plain-text message and encoded wa.me URL for punto común and visita a domicilio', () => {
    const cart = addItemToCart(addItemToCart([], itemStock1, 1), itemStock2, 2);

    const messagePuntoComun = buildIndumentariaWhatsAppMessage(cart, {
      deliveryPreference: 'punto-comun',
    });
    expect(messagePuntoComun).toContain('SET Top + Calza Larga 6116');
    expect(messagePuntoComun).toContain('(Despierta | Cód. 6116');
    expect(messagePuntoComun).not.toMatch(/lolelole/i);
    expect(messagePuntoComun).toContain('Cód. 6116');
    expect(messagePuntoComun).toContain('Cód. R0805');
    expect(messagePuntoComun).toContain('x2');
    expect(messagePuntoComun).toContain('Modalidad preferida: Punto de encuentro en común');
    expect(messagePuntoComun).toContain('Total estimado (3 prendas):');

    const urlDomicilio = buildIndumentariaWhatsAppUrl(cart, {
      deliveryPreference: 'domicilio',
      customerName: 'Sofía',
      notes: 'La Plata centro, después de las 18hs',
    });

    expect(urlDomicilio).toMatch(/^https:\/\/wa\.me\/\d+\?text=/);
    const decoded = decodeURIComponent(urlDomicilio.split('?text=')[1]);
    expect(decoded).toContain('Modalidad preferida: Visita a domicilio');
    expect(decoded).toContain('Nombre: Sofía');
    expect(decoded).toContain('Zona / Comentarios: La Plata centro, después de las 18hs');
  });

  it('returns a fallback inquiry message when cart is empty', () => {
    const emptyMsg = buildIndumentariaWhatsAppMessage([], {
      deliveryPreference: 'punto-comun',
    });
    expect(emptyMsg).toContain('Despierta indumentaria holística');
  });
});

describe('indumentariaCatalog product query params and share helpers', () => {
  const originalShare = navigator.share;
  const originalClipboard = navigator.clipboard;

  afterEach(() => {
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      writable: true,
      value: originalShare,
    });
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      writable: true,
      value: originalClipboard,
    });
    vi.restoreAllMocks();
  });

  it('produces unique white-label slugs for every catalog item without exposing supplier names', () => {
    const slugs = items.map((item) => getProductQuerySlug(item));
    expect(new Set(slugs).size).toBe(items.length);
    expect(slugs.every((slug) => !slug.includes('lolelole'))).toBe(true);
    expect(getProductQuerySlug(itemStock1)).toBe('despierta-6116-choco-l');
    expect(getProductQuerySlug(itemStock2)).toBe('k-lipso-r0805');
  });

  it('resolves items by canonical slug, legacy ID, or product code and ignores invalid values', () => {
    expect(findProductByQueryParam(items, 'despierta-6116-choco-l')?.id).toBe(itemStock1.id);
    expect(findProductByQueryParam(items, '  DESPIERTA-6116-CHOCO-L  ')?.id).toBe(itemStock1.id);
    expect(findProductByQueryParam(items, 'lolelole-6116-choco-l')?.id).toBe(itemStock1.id);
    expect(findProductByQueryParam(items, 'T0257')?.id).toBe('k-lipso-t0257');
    expect(findProductByQueryParam(items, '6116')?.id).toBe(itemStock1.id);
    expect(findProductByQueryParam(items, 'no-existe')).toBeNull();
    expect(findProductByQueryParam(items, '')).toBeNull();
    expect(findProductByQueryParam(items, null)).toBeNull();
  });

  it('updates and clears the producto param while preserving other query params and hash', () => {
    const withProduct = buildProductUrlWithParams(
      'https://retiro-despertar.vercel.app/despierta-indumentaria-holistica?utm_source=ig#top',
      itemStock1
    );
    expect(withProduct).toBe(
      `/despierta-indumentaria-holistica?utm_source=ig&${PRODUCT_QUERY_PARAM}=despierta-6116-choco-l#top`
    );

    const cleared = buildProductUrlWithParams(
      `https://retiro-despertar.vercel.app${withProduct}`,
      null
    );
    expect(cleared).toBe('/despierta-indumentaria-holistica?utm_source=ig#top');
  });

  it('builds clean share URL and share metadata without UTM parameters or internal supplier names', () => {
    const cleanUrl = buildProductShareUrl(
      itemStock1,
      'https://retiro-despertar.vercel.app/despierta-indumentaria-holistica?utm_source=ig&producto=6116#modal'
    );
    expect(cleanUrl).toBe(
      'https://retiro-despertar.vercel.app/despierta-indumentaria-holistica?producto=despierta-6116-choco-l'
    );

    const shareData = buildProductShareData(
      itemStock1,
      'https://retiro-despertar.vercel.app/despierta-indumentaria-holistica?utm_source=ig'
    );
    expect(shareData.title).toContain('SET Top + Calza Larga 6116');
    expect(shareData.text).toContain('Despierta indumentaria holística');
    expect(shareData.text).not.toMatch(/lolelole/i);
    expect(shareData.url).toBe(
      'https://retiro-despertar.vercel.app/despierta-indumentaria-holistica?producto=despierta-6116-choco-l'
    );
  });

  it('shares via navigator.share, respects AbortError, and falls back to clipboard', async () => {
    const shareMock = vi.fn().mockResolvedValue(undefined);
    const writeTextMock = vi.fn().mockResolvedValue(undefined);

    Object.defineProperty(navigator, 'share', {
      configurable: true,
      writable: true,
      value: shareMock,
    });
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      writable: true,
      value: { writeText: writeTextMock },
    });

    const sharedResult = await shareProductLink(
      itemStock1,
      'https://retiro-despertar.vercel.app/despierta-indumentaria-holistica'
    );
    expect(sharedResult).toBe('shared');
    expect(shareMock).toHaveBeenCalledWith(
      expect.objectContaining({
        url: 'https://retiro-despertar.vercel.app/despierta-indumentaria-holistica?producto=despierta-6116-choco-l',
      })
    );
    expect(writeTextMock).not.toHaveBeenCalled();

    // User cancels native share -> 'cancelled' without writing clipboard
    shareMock.mockRejectedValueOnce(Object.assign(new Error('Cancelled'), { name: 'AbortError' }));
    const cancelledResult = await shareProductLink(
      itemStock1,
      'https://retiro-despertar.vercel.app/despierta-indumentaria-holistica'
    );
    expect(cancelledResult).toBe('cancelled');
    expect(writeTextMock).not.toHaveBeenCalled();

    // Non-abort error falls back to clipboard
    shareMock.mockRejectedValueOnce(new Error('Share failed'));
    const fallbackCopied = await shareProductLink(
      itemStock1,
      'https://retiro-despertar.vercel.app/despierta-indumentaria-holistica'
    );
    expect(fallbackCopied).toBe('copied');
    expect(writeTextMock).toHaveBeenCalledWith(
      'https://retiro-despertar.vercel.app/despierta-indumentaria-holistica?producto=despierta-6116-choco-l'
    );

    // No navigator.share -> clipboard directly
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      writable: true,
      value: undefined,
    });
    writeTextMock.mockClear();
    const directCopied = await shareProductLink(
      itemStock2,
      'https://retiro-despertar.vercel.app/despierta-indumentaria-holistica'
    );
    expect(directCopied).toBe('copied');
    expect(writeTextMock).toHaveBeenCalledWith(
      'https://retiro-despertar.vercel.app/despierta-indumentaria-holistica?producto=k-lipso-r0805'
    );
  });
});
