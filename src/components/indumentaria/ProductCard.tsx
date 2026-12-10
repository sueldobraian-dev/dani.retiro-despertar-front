'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minus,
  Plus,
  Share2,
  ShoppingBag,
  Sparkles,
  Tag,
} from 'lucide-react';
import { buildIndumentariaImageUrl, formatPriceArs } from '@/lib/cloudinaryIndumentaria';
import { shareProductLink } from '@/lib/indumentariaCatalog';
import type { IndumentariaItem, IndumentariaLine } from '@/types/indumentaria';

interface ProductCardProps {
  item: IndumentariaItem;
  cloudName: string;
  cartQuantity: number;
  onOpenDetail: (item: IndumentariaItem, initialImageIndex?: number) => void;
  onAddToCart: (item: IndumentariaItem) => void;
  onUpdateQuantity: (itemId: string, nextQuantity: number) => void;
}

const SHORT_LINE_LABELS: Record<IndumentariaLine, string> = {
  activewear: 'Activewear',
  boho: 'Boho',
};

const SWIPE_THRESHOLD_PX = 35;

export default function ProductCard({
  item,
  cloudName,
  cartQuantity,
  onOpenDetail,
  onAddToCart,
  onUpdateQuantity,
}: ProductCardProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [shareFeedback, setShareFeedback] = useState<'idle' | 'copied' | 'shared'>('idle');
  const touchStartX = useRef<number | null>(null);
  const shareTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (shareTimeoutRef.current) {
        clearTimeout(shareTimeoutRef.current);
      }
    };
  }, []);

  const hasCarousel = item.images.length > 1;
  const currentImage = item.images[activeIndex] ?? item.primaryImage;
  const imageUrl = currentImage
    ? buildIndumentariaImageUrl(currentImage.publicId, cloudName, 'card')
    : '';

  const isMaxStock = cartQuantity >= item.stock;

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!hasCarousel) return;
    setActiveIndex((prev) => (prev - 1 + item.images.length) % item.images.length);
  };

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!hasCarousel) return;
    setActiveIndex((prev) => (prev + 1) % item.images.length);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (!hasCarousel) return;
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!hasCarousel || touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;

    if (Math.abs(delta) < SWIPE_THRESHOLD_PX) return;
    if (delta < 0) {
      setActiveIndex((prev) => (prev + 1) % item.images.length);
    } else {
      setActiveIndex((prev) => (prev - 1 + item.images.length) % item.images.length);
    }
  };

  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const result = await shareProductLink(item);
    if (result !== 'copied' && result !== 'shared') return;

    setShareFeedback(result);
    if (shareTimeoutRef.current) {
      clearTimeout(shareTimeoutRef.current);
    }
    shareTimeoutRef.current = setTimeout(() => {
      setShareFeedback('idle');
      shareTimeoutRef.current = null;
    }, 2500);
  };

  const isShareSuccess = shareFeedback === 'copied' || shareFeedback === 'shared';

  return (
    <article className="group bg-white rounded-2xl border border-stone-100 shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden flex flex-col">
      {/* Carrusel de fotos cuadrado (1:1) */}
      <div
        className="relative w-full aspect-square bg-stone-100 overflow-hidden"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {imageUrl ? (
          <button
            type="button"
            onClick={() => onOpenDetail(item, activeIndex)}
            className="relative block w-full h-full cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
            aria-label={`Ver fotos de ${item.name} (${item.variantLabel})`}
          >
            <Image
              src={imageUrl}
              alt={currentImage?.alt || item.name}
              fill
              className="object-cover object-top group-hover:scale-105 transition-transform duration-500"
              sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
            />
          </button>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-gradient-to-br from-stone-100 via-amber-50/40 to-stone-100">
            <div className="w-10 h-10 rounded-full bg-white/90 border border-stone-200 flex items-center justify-center mb-2 shadow-sm">
              <Sparkles className="w-4 h-4 text-amber-700" aria-hidden="true" />
            </div>
            <p className="text-xs sm:text-sm font-medium text-stone-700">Foto próximamente</p>
            <p className="text-[11px] text-stone-500 mt-0.5 line-clamp-2">
              Pedinos fotos reales por WhatsApp.
            </p>
          </div>
        )}

        {/* Badges superiores */}
        <div className="absolute top-2 left-2 flex flex-wrap gap-1 pointer-events-none">
          <span className="px-2 py-0.5 rounded-full bg-white/90 backdrop-blur-sm text-[10px] sm:text-[11px] font-semibold text-stone-800 border border-stone-200/70 shadow-sm">
            {item.brand}
          </span>
          {item.isPromo && (
            <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-amber-100/95 text-amber-900 text-[10px] sm:text-[11px] font-semibold border border-amber-200 shadow-sm">
              <Tag className="w-2.5 h-2.5" aria-hidden="true" />
              Promo
            </span>
          )}
        </div>

        {/* Señal sutil de ampliar */}
        {imageUrl && (
          <span
            aria-hidden="true"
            className="absolute top-2 right-2 w-6 h-6 rounded-full bg-stone-900/55 text-white flex items-center justify-center pointer-events-none opacity-80 group-hover:opacity-100 transition-opacity"
          >
            <Maximize2 className="w-3 h-3" />
          </span>
        )}

        {/* Controles del carrusel inline */}
        {hasCarousel && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label={`Foto anterior de ${item.name}`}
              className="absolute left-1.5 top-1/2 -translate-y-1/2 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/85 hover:bg-white text-stone-800 shadow-sm flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label={`Foto siguiente de ${item.name}`}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/85 hover:bg-white text-stone-800 shadow-sm flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>

            <div className="absolute bottom-2 inset-x-2 flex items-center justify-between gap-2 pointer-events-none">
              {item.images.length <= 6 ? (
                <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-stone-900/50 backdrop-blur-sm pointer-events-auto">
                  {item.images.map((img, idx) => (
                    <button
                      key={img.publicId}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveIndex(idx);
                      }}
                      aria-label={`Ver foto ${idx + 1} de ${item.name}`}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${idx === activeIndex ? 'w-3.5 bg-white' : 'w-1.5 bg-white/55 hover:bg-white/85'
                        }`}
                    />
                  ))}
                </div>
              ) : (
                <span />
              )}

              <span className="px-2 py-0.5 rounded-full bg-stone-900/70 text-white text-[10px] sm:text-[11px] font-medium backdrop-blur-sm">
                {activeIndex + 1} / {item.images.length}
              </span>
            </div>
          </>
        )}
      </div>

      {/* Contenido compacto de la tarjeta */}
      <div className="p-2.5 sm:p-3.5 flex-1 flex flex-col justify-between gap-2.5">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-1.5 text-[10px] sm:text-[11px] text-stone-500">
            <span className="font-medium text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">
              {SHORT_LINE_LABELS[item.line]}
            </span>
            <span className="font-mono text-stone-400">Cód. {item.code}</span>
          </div>

          <button
            type="button"
            onClick={() => onOpenDetail(item, activeIndex)}
            className="block w-full text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 rounded-md"
          >
            <h2 className="text-sm sm:text-base font-serif font-semibold text-stone-800 hover:text-emerald-800 leading-snug line-clamp-2 transition-colors">
              {item.name}
            </h2>
          </button>

          <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] sm:text-xs text-stone-500">
            <span className="truncate">{item.variantLabel}</span>
            <span
              className={`px-1.5 py-0.5 rounded-full shrink-0 ${item.stock === 1
                  ? 'bg-amber-50 text-amber-800 border border-amber-200/70'
                  : 'bg-stone-100 text-stone-600'
                }`}
            >
              {item.stock === 1 ? 'Última u.' : `${item.stock} disp.`}
            </span>
          </div>
        </div>

        <div className="pt-2 border-t border-stone-100 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-base sm:text-lg font-serif font-bold text-stone-800">
              {formatPriceArs(item.priceArs)}
            </p>
            <button
              type="button"
              onClick={handleShare}
              title="Compartir enlace de la prenda"
              aria-label={isShareSuccess ? `Enlace copiado de ${item.name}` : `Compartir ${item.name}`}
              className={`w-8 h-8 rounded-xl shrink-0 border flex items-center justify-center transition-colors cursor-pointer ${isShareSuccess
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-stone-50 hover:bg-stone-100 text-stone-600 hover:text-stone-800 border-stone-200'
                }`}
            >
              {isShareSuccess ? (
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
          </div>

          {cartQuantity === 0 ? (
            <button
              type="button"
              onClick={() => onAddToCart(item)}
              aria-label={`Agregar ${item.name} a mi lista`}
              className="w-full py-2 px-3 bg-emerald-700 hover:bg-emerald-800 active:scale-[0.99] text-stone-50 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Agregar</span>
            </button>
          ) : (
            <div className="flex items-center justify-between gap-1 bg-emerald-50/80 border border-emerald-200 rounded-xl p-1">
              <span className="hidden sm:inline text-xs font-semibold text-emerald-900 pl-2">
                En lista
              </span>
              <div className="flex items-center justify-between sm:justify-end gap-1 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => onUpdateQuantity(item.id, cartQuantity - 1)}
                  className="w-7 h-7 rounded-lg bg-white hover:bg-stone-100 text-stone-700 border border-stone-200 flex items-center justify-center transition-colors cursor-pointer"
                  aria-label={`Quitar una unidad de ${item.name}`}
                >
                  <Minus className="w-3 h-3" aria-hidden="true" />
                </button>
                <span className="w-5 text-center text-xs sm:text-sm font-semibold text-stone-800">
                  {cartQuantity}
                </span>
                <button
                  type="button"
                  onClick={() => onUpdateQuantity(item.id, cartQuantity + 1)}
                  disabled={isMaxStock}
                  className="w-7 h-7 rounded-lg bg-white hover:bg-stone-100 disabled:opacity-40 disabled:cursor-not-allowed text-stone-700 border border-stone-200 flex items-center justify-center transition-colors cursor-pointer"
                  aria-label={`Sumar una unidad de ${item.name}`}
                >
                  <Plus className="w-3 h-3" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
