'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Share2,
  ShoppingBag,
  Sparkles,
  X,
  ZoomIn,
} from 'lucide-react';
import { buildIndumentariaImageUrl, formatPriceArs } from '@/lib/cloudinaryIndumentaria';
import { LINE_LABELS, shareProductLink } from '@/lib/indumentariaCatalog';
import type { IndumentariaItem } from '@/types/indumentaria';

type ShareFeedbackState = 'idle' | 'copied' | 'shared' | 'error';

const SHARE_FEEDBACK_CONFIG: Record<ShareFeedbackState, { label: string; isSuccess: boolean }> = {
  idle: { label: 'Compartir prenda', isSuccess: false },
  copied: { label: '¡Enlace copiado!', isSuccess: true },
  shared: { label: '¡Enlace compartido!', isSuccess: true },
  error: { label: 'No se pudo copiar el enlace', isSuccess: false },
};

interface ProductDetailModalProps {
  item: IndumentariaItem | null;
  cloudName: string;
  cartQuantity: number;
  initialImageIndex?: number;
  onClose: () => void;
  onAddToCart: (item: IndumentariaItem) => void;
}

export default function ProductDetailModal({
  item,
  cloudName,
  cartQuantity,
  initialImageIndex = 0,
  onClose,
  onAddToCart,
}: ProductDetailModalProps) {
  const [activeIndex, setActiveIndex] = useState(initialImageIndex);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<ShareFeedbackState>('idle');
  const shareTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (shareTimeoutRef.current) {
        clearTimeout(shareTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!item) return;
    const boundedIndex =
      initialImageIndex >= 0 && initialImageIndex < item.images.length ? initialImageIndex : 0;
    setActiveIndex(boundedIndex);
    setIsFullscreen(false);
    setShareFeedback('idle');
    if (shareTimeoutRef.current) {
      clearTimeout(shareTimeoutRef.current);
      shareTimeoutRef.current = null;
    }
  }, [item, initialImageIndex]);

  useEffect(() => {
    if (!item) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (isFullscreen) {
          setIsFullscreen(false);
        } else {
          onClose();
        }
      } else if (event.key === 'ArrowRight' && item.images.length > 1) {
        setActiveIndex((prev) => (prev + 1) % item.images.length);
      } else if (event.key === 'ArrowLeft' && item.images.length > 1) {
        setActiveIndex((prev) => (prev - 1 + item.images.length) % item.images.length);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [item, isFullscreen, onClose]);

  if (!item) return null;

  const currentImage = item.images[activeIndex] ?? item.primaryImage;
  const detailUrl = currentImage
    ? buildIndumentariaImageUrl(currentImage.publicId, cloudName, 'detail')
    : '';

  const isMaxStock = cartQuantity >= item.stock;

  const handlePrev = () => {
    if (item.images.length <= 1) return;
    setActiveIndex((prev) => (prev - 1 + item.images.length) % item.images.length);
  };

  const handleNext = () => {
    if (item.images.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % item.images.length);
  };

  const handleShare = async () => {
    const result = await shareProductLink(item);
    if (result === 'cancelled') return;

    setShareFeedback(result);
    if (shareTimeoutRef.current) {
      clearTimeout(shareTimeoutRef.current);
    }
    shareTimeoutRef.current = setTimeout(() => {
      setShareFeedback('idle');
      shareTimeoutRef.current = null;
    }, 2500);
  };

  const shareUi = SHARE_FEEDBACK_CONFIG[shareFeedback];

  return (
    <>
      <div
        className="fixed inset-0 z-[60] flex items-center justify-center bg-stone-950/60 backdrop-blur-sm p-3 sm:p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-modal-title"
        onClick={onClose}
      >
        <div
          className="relative w-full max-w-5xl max-h-[92vh] overflow-y-auto bg-white rounded-3xl shadow-xl border border-stone-200 grid grid-cols-1 md:grid-cols-12"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-white/90 hover:bg-stone-100 text-stone-700 border border-stone-200 flex items-center justify-center shadow-sm cursor-pointer"
            aria-label="Cerrar detalle de prenda"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>

          {/* Galería ampliada */}
          <div className="md:col-span-7 bg-stone-50 p-4 sm:p-5 flex flex-col gap-3">
            <div className="relative w-full aspect-[4/5] rounded-2xl overflow-hidden bg-stone-100">
              {detailUrl ? (
                <button
                  type="button"
                  onClick={() => setIsFullscreen(true)}
                  className="relative block w-full h-full cursor-zoom-in focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                  aria-label={`Ampliar foto de ${item.name}`}
                >
                  <Image
                    src={detailUrl}
                    alt={currentImage?.alt || item.name}
                    fill
                    className="object-contain"
                    sizes="(max-width: 768px) 100vw, 600px"
                  />
                </button>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center">
                  <Sparkles className="w-8 h-8 text-amber-700 mb-2" aria-hidden="true" />
                  <p className="text-sm text-stone-600">Foto próximamente</p>
                </div>
              )}

              {detailUrl && (
                <button
                  type="button"
                  onClick={() => setIsFullscreen(true)}
                  aria-label="Ampliar imagen"
                  className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-stone-900/75 hover:bg-stone-900 text-white text-xs font-medium backdrop-blur-sm transition-colors cursor-pointer"
                >
                  <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Ampliar</span>
                </button>
              )}

              {item.images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={handlePrev}
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-stone-800 shadow-md flex items-center justify-center cursor-pointer"
                    aria-label="Foto anterior"
                  >
                    <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-stone-800 shadow-md flex items-center justify-center cursor-pointer"
                    aria-label="Foto siguiente"
                  >
                    <ChevronRight className="w-5 h-5" aria-hidden="true" />
                  </button>
                </>
              )}
            </div>

            {item.images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {item.images.map((img, idx) => {
                  const thumbUrl = buildIndumentariaImageUrl(img.publicId, cloudName, 'thumbnail');
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={img.publicId}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      className={`relative w-14 h-16 shrink-0 rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${isActive
                          ? 'border-emerald-700 ring-2 ring-emerald-700/20'
                          : 'border-stone-200 opacity-70 hover:opacity-100'
                        }`}
                      aria-label={`Ver foto ${idx + 1} de ${item.name}`}
                    >
                      <Image
                        src={thumbUrl}
                        alt={img.alt}
                        fill
                        className="object-cover object-top"
                        sizes="56px"
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Detalle */}
          <div className="md:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2 pr-8">
                <span className="px-3 py-1 rounded-full bg-stone-100 text-stone-800 text-xs font-semibold">
                  {item.brand}
                </span>
                <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-100 text-xs font-medium">
                  {LINE_LABELS[item.line]}
                </span>
                <span className="text-xs font-mono text-stone-400">Cód. {item.code}</span>
              </div>

              <h2
                id="product-modal-title"
                className="text-2xl sm:text-3xl font-serif font-bold text-stone-800"
              >
                {item.name}
              </h2>

              <p className="text-2xl sm:text-3xl font-serif font-bold text-emerald-900">
                {formatPriceArs(item.priceArs)}
              </p>

              <div className="bg-stone-50 rounded-2xl p-4 border border-stone-100 space-y-2 text-sm text-stone-600">
                <p>
                  <strong className="text-stone-800">Talle / Color:</strong> {item.variantLabel}
                </p>
                <p>
                  <strong className="text-stone-800">Disponibilidad:</strong>{' '}
                  {item.stock === 1 ? '1 unidad disponible' : `${item.stock} unidades disponibles`}
                </p>
              </div>

              <div className="bg-amber-50/70 rounded-2xl p-4 border border-amber-200/70 text-xs sm:text-sm text-amber-900 leading-relaxed">
                <strong>Sin compra ni cobro online:</strong> agregá las prendas que te gusten a tu
                lista y enviánosla por WhatsApp para coordinar{' '}
                <strong>punto de encuentro en común</strong> o <strong>visita a domicilio</strong>.
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                disabled={isMaxStock}
                onClick={() => {
                  onAddToCart(item);
                  onClose();
                }}
                className="w-full py-3.5 px-5 bg-emerald-700 hover:bg-emerald-800 disabled:bg-stone-300 disabled:cursor-not-allowed text-stone-50 rounded-2xl text-sm font-semibold transition-colors flex items-center justify-center gap-2 shadow-sm cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                <span>
                  {isMaxStock
                    ? 'Ya agregaste el máximo disponible'
                    : cartQuantity > 0
                      ? `Sumar otra unidad (${cartQuantity} en tu lista)`
                      : 'Agregar a mi lista'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleShare}
                className={`w-full py-3 px-5 rounded-2xl text-sm font-semibold transition-colors flex items-center justify-center gap-2 border cursor-pointer ${shareUi.isSuccess
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-stone-100 hover:bg-stone-200/80 text-stone-800 border-stone-200'
                  }`}
              >
                {shareUi.isSuccess ? (
                  <Check className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                ) : (
                  <Share2 className="w-4 h-4" aria-hidden="true" />
                )}
                <span aria-live="polite">{shareUi.label}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Lightbox fullscreen */}
      {isFullscreen && detailUrl && (
        <div
          className="fixed inset-0 z-[70] bg-stone-950/95 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Vista ampliada de ${item.name}`}
          onClick={() => setIsFullscreen(false)}
        >
          <button
            type="button"
            onClick={() => setIsFullscreen(false)}
            aria-label="Cerrar vista ampliada"
            className="absolute top-4 right-4 z-10 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-6 h-6" aria-hidden="true" />
          </button>

          <div
            className="relative w-full max-w-5xl h-[85vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <Image
              src={detailUrl}
              alt={currentImage?.alt || item.name}
              fill
              className="object-contain"
              sizes="100vw"
            />

            {item.images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label="Foto anterior ampliada"
                  className="absolute left-2 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/15 hover:bg-white/30 text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-6 h-6" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  aria-label="Foto siguiente ampliada"
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/15 hover:bg-white/30 text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-6 h-6" aria-hidden="true" />
                </button>
                <div className="absolute bottom-2 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-stone-900/80 text-white text-xs font-medium">
                  {activeIndex + 1} / {item.images.length}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
