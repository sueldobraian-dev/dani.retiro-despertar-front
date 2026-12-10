'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowLeft,
  ChevronDown,
  Filter,
  MapPin,
  MessageSquare,
  RotateCcw,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import BackButton from '@/components/BackButton';
import CartDrawer from '@/components/indumentaria/CartDrawer';
import ProductCard from '@/components/indumentaria/ProductCard';
import ProductDetailModal from '@/components/indumentaria/ProductDetailModal';
import { formatPriceArs } from '@/lib/cloudinaryIndumentaria';
import {
  addItemToCart,
  buildProductUrlWithParams,
  DEFAULT_FILTERS,
  filterAndSortCatalog,
  findProductByQueryParam,
  getAvailableSizes,
  getCartTotals,
  LINE_LABELS,
  loadCartFromStorage,
  PRODUCT_QUERY_PARAM,
  removeItemFromCart,
  saveCartToStorage,
  updateCartItemQuantity,
  type CartItem,
  type IndumentariaFiltersState,
  type IndumentariaSortOption,
} from '@/lib/indumentariaCatalog';
import type {
  IndumentariaCatalog,
  IndumentariaCategorySlug,
  IndumentariaItem,
  IndumentariaLine,
} from '@/types/indumentaria';

interface IndumentariaCatalogClientProps {
  catalog: IndumentariaCatalog;
  cloudName: string;
}

const LINE_FILTER_OPTIONS: { value: 'all' | IndumentariaLine; label: string }[] = [
  { value: 'all', label: 'Todas las líneas' },
  { value: 'activewear', label: LINE_LABELS.activewear },
  { value: 'boho', label: LINE_LABELS.boho },
];

export default function IndumentariaCatalogClient({
  catalog,
  cloudName,
}: IndumentariaCatalogClientProps) {
  const [filters, setFilters] = useState<IndumentariaFiltersState>(DEFAULT_FILTERS);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedDetail, setSelectedDetail] = useState<{
    item: IndumentariaItem;
    initialIndex: number;
  } | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);
  const hasHydratedCart = useRef(false);

  useEffect(() => {
    setCart(loadCartFromStorage(catalog.items));
    hasHydratedCart.current = true;
  }, [catalog.items]);

  useEffect(() => {
    if (!hasHydratedCart.current) return;
    saveCartToStorage(cart);
  }, [cart]);

  const syncProductInUrl = useCallback((item: IndumentariaItem | null) => {
    if (typeof window === 'undefined') return;
    const nextUrl = buildProductUrlWithParams(window.location.href, item);
    const currentRelativeUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (nextUrl !== currentRelativeUrl) {
      window.history.replaceState(null, '', nextUrl);
    }
  }, []);

  const handleOpenDetail = useCallback(
    (clickedItem: IndumentariaItem, initialIndex = 0) => {
      setSelectedDetail({ item: clickedItem, initialIndex });
      syncProductInUrl(clickedItem);
    },
    [syncProductInUrl]
  );

  const handleCloseDetail = useCallback(() => {
    setSelectedDetail(null);
    syncProductInUrl(null);
  }, [syncProductInUrl]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const syncFromUrl = () => {
      const rawProduct = new URLSearchParams(window.location.search).get(PRODUCT_QUERY_PARAM);
      if (!rawProduct) {
        setSelectedDetail(null);
        return;
      }

      const matched = findProductByQueryParam(catalog.items, rawProduct);
      if (!matched) return;

      setSelectedDetail((prev) =>
        prev?.item.id === matched.id ? prev : { item: matched, initialIndex: 0 }
      );
      syncProductInUrl(matched);
    };

    syncFromUrl();
    window.addEventListener('popstate', syncFromUrl);
    return () => window.removeEventListener('popstate', syncFromUrl);
  }, [catalog.items, syncProductInUrl]);

  const availableSizes = useMemo(() => getAvailableSizes(catalog.items), [catalog.items]);
  const filteredItems = useMemo(
    () => filterAndSortCatalog(catalog.items, filters),
    [catalog.items, filters]
  );

  const cartQuantityById = useMemo(
    () => new Map(cart.map((entry) => [entry.item.id, entry.quantity])),
    [cart]
  );

  const { totalItems, totalPriceArs } = useMemo(() => getCartTotals(cart), [cart]);

  const activeFiltersCount = [
    filters.search.trim() !== '',
    filters.line !== 'all',
    filters.category !== 'all',
    filters.brand !== 'all',
    filters.size !== 'all',
    filters.onlyWithPhotos,
    filters.sortBy !== 'featured',
  ].filter(Boolean).length;

  const hasActiveFilters = activeFiltersCount > 0;

  const handleResetFilters = () => {
    setFilters(DEFAULT_FILTERS);
  };

  const handleAddToCart = (item: IndumentariaItem) => {
    setCart((prev) => addItemToCart(prev, item, 1));
  };

  const handleUpdateQuantity = (itemId: string, nextQuantity: number) => {
    setCart((prev) => updateCartItemQuantity(prev, itemId, nextQuantity));
  };

  const handleRemoveItem = (itemId: string) => {
    setCart((prev) => removeItemFromCart(prev, itemId));
  };

  const handleClearCart = () => {
    setCart([]);
  };

  return (
    <main className="min-h-screen bg-stone-50 py-6 sm:py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-5 sm:space-y-6">
        <div>
          <BackButton label="Volver al inicio" fallbackUrl="/" />
        </div>

        {/* Hero + Modalidad de venta */}
        <section className="bg-white rounded-3xl shadow-sm border border-stone-100 p-4 sm:p-7">
          <div className="flex flex-col md:flex-row items-center gap-5 md:gap-8">
            <div className="w-24 sm:w-32 md:w-36 shrink-0">
              <div className="relative w-full aspect-square rounded-2xl overflow-hidden shadow-sm border border-stone-100 bg-amber-50/40">
                <Image
                  src="/images/indumentaria/logo-despierta.jpg"
                  alt="Logo Despierta indumentaria holística"
                  className="object-cover"
                  fill
                  priority
                  sizes="(max-width: 640px) 96px, (max-width: 768px) 128px, 144px"
                />
              </div>
            </div>

            <div className="flex-1 text-center md:text-left space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50/80 border border-amber-200/70 text-amber-800 text-xs font-medium">
                <Sparkles className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
                <span>Indumentaria Activewear &amp; Boho</span>
              </div>

              <h1 className="text-2xl sm:text-3xl md:text-4xl font-serif font-bold text-stone-800 tracking-tight">
                Despierta indumentaria holística
              </h1>

              <p className="text-sm sm:text-base text-stone-600 leading-relaxed max-w-2xl">
                Prendas cómodas, sueltas y conscientes para acompañar tu práctica de yoga,
                meditación y vida cotidiana. Armá tu selección y coordinamos para que te las
                pruebes personalmente.
              </p>

              {/* Banner explicativo: sin venta online */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-left">
                <div className="rounded-2xl bg-stone-50 border border-stone-100 p-3.5 flex items-start gap-2.5">
                  <ShoppingBag className="w-4 h-4 text-emerald-800 mt-0.5 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="text-xs font-semibold text-stone-800">1. Elegí tus prendas</p>
                    <p className="text-xs text-stone-500">Sumalas a tu lista sin compromiso.</p>
                  </div>
                </div>
                <div className="rounded-2xl bg-stone-50 border border-stone-100 p-3.5 flex items-start gap-2.5">
                  <MessageSquare className="w-4 h-4 text-emerald-800 mt-0.5 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="text-xs font-semibold text-stone-800">2. Enviá por WhatsApp</p>
                    <p className="text-xs text-stone-500">Sin pagos ni cobros online.</p>
                  </div>
                </div>
                <div className="rounded-2xl bg-amber-50/60 border border-amber-200/60 p-3.5 flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-amber-800 mt-0.5 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="text-xs font-semibold text-stone-800">3. Coordinamos encuentro</p>
                    <p className="text-xs text-stone-600">
                      <strong>Punto común</strong> o <strong>visita a domicilio</strong>.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Barra compacta de acciones + filtros desplegables (no sticky) */}
        <section
          aria-label="Filtros del catálogo"
          className="bg-white rounded-3xl shadow-sm border border-stone-100 p-3.5 sm:p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setIsFiltersOpen((prev) => !prev)}
                aria-expanded={isFiltersOpen}
                aria-controls="catalog-filters-panel"
                className="px-4 py-2.5 bg-stone-100 hover:bg-stone-200/80 text-stone-800 rounded-2xl text-sm font-medium transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                <SlidersHorizontal className="w-4 h-4 text-emerald-800" aria-hidden="true" />
                <span>Buscar y filtrar</span>
                {activeFiltersCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-700 text-stone-50 text-xs font-semibold">
                    {activeFiltersCount}
                  </span>
                )}
                <ChevronDown
                  className={`w-4 h-4 text-stone-500 transition-transform duration-200 ${isFiltersOpen ? 'rotate-180' : ''
                    }`}
                  aria-hidden="true"
                />
              </button>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="px-3 py-2 rounded-2xl text-xs font-medium text-emerald-800 hover:bg-emerald-50 inline-flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Limpiar</span>
                </button>
              )}
            </div>

            {/* Botón Mi Lista */}
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-stone-50 rounded-2xl text-sm font-semibold transition-colors flex items-center justify-center gap-2 shadow-sm shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" aria-hidden="true" />
              <span>Mi lista ({totalItems})</span>
              {totalItems > 0 && (
                <span className="text-xs bg-emerald-900/60 px-2 py-0.5 rounded-full">
                  {formatPriceArs(totalPriceArs)}
                </span>
              )}
            </button>
          </div>

          {isFiltersOpen && (
            <div
              id="catalog-filters-panel"
              className="pt-4 mt-3 border-t border-stone-100 space-y-4"
            >
              {/* Buscador */}
              <div className="relative">
                <Search
                  className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={filters.search}
                  onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
                  placeholder="Buscar por prenda, código, marca o color..."
                  aria-label="Buscar prendas"
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-stone-200 bg-stone-50/60 text-sm text-stone-800 placeholder:text-stone-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />
              </div>

              {/* Pills de línea */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-stone-500 flex items-center gap-1 mr-1">
                  <Filter className="w-3.5 h-3.5" aria-hidden="true" />
                  Estilo:
                </span>
                {LINE_FILTER_OPTIONS.map((opt) => {
                  const active = filters.line === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setFilters((prev) => ({ ...prev, line: opt.value }))}
                      aria-pressed={active}
                      className={`px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-colors cursor-pointer ${active
                          ? 'bg-emerald-800 text-stone-50 shadow-sm'
                          : 'bg-stone-100 text-stone-700 hover:bg-stone-200/80'
                        }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {/* Pills de categoría */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setFilters((prev) => ({ ...prev, category: 'all' }))}
                  aria-pressed={filters.category === 'all'}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium shrink-0 transition-colors cursor-pointer ${filters.category === 'all'
                      ? 'bg-stone-800 text-stone-50'
                      : 'bg-stone-100 text-stone-600 hover:bg-stone-200/80'
                    }`}
                >
                  Todas las categorías
                </button>
                {catalog.categories.map((cat) => {
                  const active = filters.category === cat.slug;
                  return (
                    <button
                      key={cat.slug}
                      type="button"
                      onClick={() =>
                        setFilters((prev) => ({
                          ...prev,
                          category: cat.slug as IndumentariaCategorySlug,
                        }))
                      }
                      aria-pressed={active}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-medium shrink-0 transition-colors cursor-pointer ${active
                          ? 'bg-stone-800 text-stone-50'
                          : 'bg-stone-100 text-stone-600 hover:bg-stone-200/80'
                        }`}
                    >
                      {cat.label} ({cat.itemCount})
                    </button>
                  );
                })}
              </div>

              {/* Selects secundarios */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1 border-t border-stone-100">
                <div>
                  <label htmlFor="filter-brand" className="sr-only">
                    Marca
                  </label>
                  <select
                    id="filter-brand"
                    value={filters.brand}
                    onChange={(e) => setFilters((prev) => ({ ...prev, brand: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-stone-200 bg-white text-xs sm:text-sm text-stone-700 focus:outline-none focus:ring-2 focus:ring-emerald-700"
                  >
                    <option value="all">Todas las marcas</option>
                    {catalog.brands.map((brand) => (
                      <option key={brand.slug} value={brand.slug}>
                        {brand.name} ({brand.itemCount})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="filter-size" className="sr-only">
                    Talle
                  </label>
                  <select
                    id="filter-size"
                    value={filters.size}
                    onChange={(e) => setFilters((prev) => ({ ...prev, size: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-stone-200 bg-white text-xs sm:text-sm text-stone-700 focus:outline-none focus:ring-2 focus:ring-emerald-700"
                  >
                    <option value="all">Todos los talles</option>
                    {availableSizes.map((size) => (
                      <option key={size} value={size}>
                        Talle {size}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="filter-sort" className="sr-only">
                    Ordenar por
                  </label>
                  <select
                    id="filter-sort"
                    value={filters.sortBy}
                    onChange={(e) =>
                      setFilters((prev) => ({
                        ...prev,
                        sortBy: e.target.value as IndumentariaSortOption,
                      }))
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-stone-200 bg-white text-xs sm:text-sm text-stone-700 focus:outline-none focus:ring-2 focus:ring-emerald-700"
                  >
                    <option value="featured">Orden: Destacados</option>
                    <option value="price-asc">Precio: menor a mayor</option>
                    <option value="price-desc">Precio: mayor a menor</option>
                    <option value="name-asc">Nombre: A - Z</option>
                  </select>
                </div>

                <div className="flex items-center px-1">
                  <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-stone-700 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={filters.onlyWithPhotos}
                      onChange={(e) =>
                        setFilters((prev) => ({ ...prev, onlyWithPhotos: e.target.checked }))
                      }
                      className="rounded border-stone-300 text-emerald-700 focus:ring-emerald-700"
                    />
                    <span>Solo con fotos</span>
                  </label>
                </div>
              </div>

              {/* Acciones inferiores del panel */}
              <div className="flex items-center justify-end gap-3 pt-2 border-t border-stone-100">
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-medium text-emerald-800 hover:bg-emerald-50 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Limpiar filtros</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsFiltersOpen(false)}
                  className="px-4 py-2 rounded-2xl bg-stone-800 hover:bg-stone-900 text-stone-50 text-xs sm:text-sm font-medium transition-colors cursor-pointer"
                >
                  Ver {filteredItems.length} prendas
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Contador de resultados */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-sm text-stone-600">
          <p>
            Mostrando <strong className="text-stone-800">{filteredItems.length}</strong> de{' '}
            <strong className="text-stone-800">{catalog.items.length}</strong> prendas disponibles
          </p>
        </div>

        {/* Grilla de productos */}
        {filteredItems.length > 0 ? (
          <section
            aria-label="Prendas del catálogo"
            className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-5"
          >
            {filteredItems.map((item) => (
              <ProductCard
                key={item.id}
                item={item}
                cloudName={cloudName}
                cartQuantity={cartQuantityById.get(item.id) ?? 0}
                onOpenDetail={handleOpenDetail}
                onAddToCart={handleAddToCart}
                onUpdateQuantity={handleUpdateQuantity}
              />
            ))}
          </section>
        ) : (
          <section className="bg-white rounded-3xl border border-stone-100 shadow-sm p-10 text-center space-y-4">
            <p className="font-serif text-xl font-semibold text-stone-800">
              No encontramos prendas con esos filtros
            </p>
            <p className="text-sm text-stone-500 max-w-md mx-auto">
              Probá limpiando los filtros activos o buscando por otro talle, color o categoría.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-stone-50 rounded-2xl text-sm font-semibold transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Ver todo el catálogo</span>
            </button>
          </section>
        )}

        {/* Enlace de retorno al retiro */}
        <div className="pt-4 pb-8 flex justify-center">
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-white hover:bg-stone-100 text-stone-800 border border-stone-200 rounded-2xl text-sm font-semibold tracking-wide transition-all duration-300 shadow-sm"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Explorar Retiro Despertar</span>
          </Link>
        </div>
      </div>

      {/* Pill flotante abajo a la izquierda (sin colisionar con WhatsAppFloat a la derecha) */}
      {totalItems > 0 && !isCartOpen && (
        <button
          type="button"
          onClick={() => setIsCartOpen(true)}
          className="fixed bottom-6 left-6 z-40 px-4 py-3 bg-emerald-800 hover:bg-emerald-900 text-stone-50 rounded-full shadow-lg flex items-center gap-2.5 text-sm font-semibold transition-transform hover:scale-105 cursor-pointer"
          aria-label={`Abrir mi lista con ${totalItems} prendas`}
        >
          <ShoppingBag className="w-4 h-4" aria-hidden="true" />
          <span>Ver lista ({totalItems})</span>
          <span className="bg-emerald-950/50 px-2 py-0.5 rounded-full text-xs">
            {formatPriceArs(totalPriceArs)}
          </span>
        </button>
      )}

      {/* Drawer de lista de consulta / WhatsApp */}
      <CartDrawer
        isOpen={isCartOpen}
        cart={cart}
        cloudName={cloudName}
        disableEscapeClose={selectedDetail !== null}
        onClose={() => setIsCartOpen(false)}
        onOpenDetail={(item) => handleOpenDetail(item, 0)}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
      />

      {/* Modal de galería / detalle */}
      <ProductDetailModal
        item={selectedDetail?.item ?? null}
        cloudName={cloudName}
        initialImageIndex={selectedDetail?.initialIndex ?? 0}
        cartQuantity={selectedDetail ? (cartQuantityById.get(selectedDetail.item.id) ?? 0) : 0}
        onClose={handleCloseDetail}
        onAddToCart={handleAddToCart}
      />
    </main>
  );
}
