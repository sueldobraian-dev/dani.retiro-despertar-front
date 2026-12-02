'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import {
  Home,
  MapPin,
  MessageSquare,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { buildIndumentariaImageUrl, formatPriceArs } from '@/lib/cloudinaryIndumentaria';
import {
  buildIndumentariaWhatsAppUrl,
  DELIVERY_PREFERENCE_LABELS,
  getCartTotals,
  type CartItem,
  type DeliveryPreference,
} from '@/lib/indumentariaCatalog';
import type { IndumentariaItem } from '@/types/indumentaria';

interface CartDrawerProps {
  isOpen: boolean;
  cart: CartItem[];
  cloudName: string;
  disableEscapeClose?: boolean;
  onClose: () => void;
  onOpenDetail: (item: IndumentariaItem) => void;
  onUpdateQuantity: (itemId: string, nextQuantity: number) => void;
  onRemoveItem: (itemId: string) => void;
  onClearCart: () => void;
}

const DELIVERY_OPTIONS: {
  id: DeliveryPreference;
  title: string;
  subtitle: string;
  Icon: typeof MapPin;
}[] = [
  {
    id: 'punto-comun',
    title: DELIVERY_PREFERENCE_LABELS['punto-comun'],
    subtitle: 'Acordamos día, horario y un punto cómodo para ambos.',
    Icon: MapPin,
  },
  {
    id: 'domicilio',
    title: DELIVERY_PREFERENCE_LABELS.domicilio,
    subtitle: 'Llevamos tu selección para que te la pruebes tranquila.',
    Icon: Home,
  },
];

export default function CartDrawer({
  isOpen,
  cart,
  cloudName,
  disableEscapeClose = false,
  onClose,
  onOpenDetail,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
}: CartDrawerProps) {
  const [deliveryPreference, setDeliveryPreference] = useState<DeliveryPreference>('punto-comun');
  const [customerName, setCustomerName] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!isOpen || disableEscapeClose) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, disableEscapeClose, onClose]);

  if (!isOpen) return null;

  const { totalItems, totalPriceArs } = getCartTotals(cart);
  const whatsappUrl = buildIndumentariaWhatsAppUrl(cart, {
    deliveryPreference,
    customerName,
    notes,
  });

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-stone-950/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md h-full bg-white shadow-2xl border-l border-stone-200 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between bg-stone-50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-emerald-700 text-stone-50 flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <h2 id="cart-drawer-title" className="text-lg font-serif font-bold text-stone-800">
                Tu lista de consulta
              </h2>
              <p className="text-xs text-stone-500">
                {totalItems} {totalItems === 1 ? 'prenda seleccionada' : 'prendas seleccionadas'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full hover:bg-stone-200/70 text-stone-600 flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Cerrar lista de consulta"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {cart.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <div className="w-14 h-14 mx-auto rounded-full bg-stone-100 flex items-center justify-center">
                <ShoppingBag className="w-6 h-6 text-stone-400" aria-hidden="true" />
              </div>
              <p className="font-serif text-lg font-semibold text-stone-800">
                Tu lista está vacía
              </p>
              <p className="text-sm text-stone-500 max-w-xs mx-auto">
                Elegí las prendas que quieras ver o probarte y enviános la lista por WhatsApp para
                coordinar el encuentro.
              </p>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-stone-500 uppercase tracking-wider">
                  Prendas elegidas
                </span>
                <button
                  type="button"
                  onClick={onClearCart}
                  className="text-xs font-medium text-stone-500 hover:text-red-700 underline underline-offset-4 cursor-pointer"
                >
                  Vaciar lista
                </button>
              </div>

              <ul className="space-y-3">
                {cart.map(({ item, quantity }) => {
                  const thumbUrl = item.primaryImage
                    ? buildIndumentariaImageUrl(item.primaryImage.publicId, cloudName, 'thumbnail')
                    : '';
                  const isMaxStock = quantity >= item.stock;

                  return (
                    <li
                      key={item.id}
                      className="flex gap-3 p-3 rounded-2xl bg-stone-50 border border-stone-100"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenDetail(item)}
                        aria-label={`Ver detalle de ${item.name} (${item.variantLabel})`}
                        className="relative w-16 h-20 shrink-0 rounded-xl overflow-hidden bg-stone-200/70 hover:opacity-90 transition-opacity cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                      >
                        {thumbUrl ? (
                          <Image
                            src={thumbUrl}
                            alt={item.name}
                            fill
                            className="object-cover object-top"
                            sizes="64px"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Sparkles className="w-4 h-4 text-amber-700" aria-hidden="true" />
                          </div>
                        )}
                      </button>

                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenDetail(item)}
                            className="min-w-0 flex-1 text-left group cursor-pointer rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                          >
                            <p className="text-xs font-semibold text-emerald-800">
                              {item.brand} · Cód. {item.code}
                            </p>
                            <p className="text-sm font-medium text-stone-800 group-hover:text-emerald-800 truncate transition-colors">
                              {item.name}
                            </p>
                            <p className="text-xs text-stone-500">
                              {item.variantLabel} · <span className="underline underline-offset-2">Ver detalle</span>
                            </p>
                          </button>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.id)}
                            className="text-stone-400 hover:text-red-600 p-1 transition-colors cursor-pointer"
                            aria-label={`Eliminar ${item.name} de la lista`}
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>

                        <div className="flex items-center justify-between gap-2 mt-2">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onUpdateQuantity(item.id, quantity - 1)}
                              className="w-7 h-7 rounded-lg bg-white hover:bg-stone-100 text-stone-700 border border-stone-200 flex items-center justify-center cursor-pointer"
                              aria-label={`Disminuir cantidad de ${item.name}`}
                            >
                              <Minus className="w-3 h-3" aria-hidden="true" />
                            </button>
                            <span className="w-5 text-center text-xs font-semibold text-stone-800">
                              {quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateQuantity(item.id, quantity + 1)}
                              disabled={isMaxStock}
                              className="w-7 h-7 rounded-lg bg-white hover:bg-stone-100 disabled:opacity-40 disabled:cursor-not-allowed text-stone-700 border border-stone-200 flex items-center justify-center cursor-pointer"
                              aria-label={`Aumentar cantidad de ${item.name}`}
                            >
                              <Plus className="w-3 h-3" aria-hidden="true" />
                            </button>
                          </div>
                          <span className="text-sm font-semibold text-stone-800">
                            {formatPriceArs(item.priceArs * quantity)}
                          </span>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>

              {/* Modalidad de encuentro */}
              <div className="space-y-2.5 pt-2">
                <span className="block text-xs font-semibold text-stone-700 uppercase tracking-wider">
                  ¿Cómo preferís coordinar?
                </span>
                <div className="grid grid-cols-1 gap-2">
                  {DELIVERY_OPTIONS.map(({ id, title, subtitle, Icon }) => {
                    const selected = deliveryPreference === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setDeliveryPreference(id)}
                        aria-pressed={selected}
                        className={`text-left p-3 rounded-2xl border transition-all flex items-start gap-3 cursor-pointer ${
                          selected
                            ? 'bg-emerald-50/80 border-emerald-700 ring-1 ring-emerald-700'
                            : 'bg-white border-stone-200 hover:border-stone-300'
                        }`}
                      >
                        <Icon
                          className={`w-4 h-4 mt-0.5 shrink-0 ${
                            selected ? 'text-emerald-800' : 'text-stone-400'
                          }`}
                          aria-hidden="true"
                        />
                        <div>
                          <p className="text-sm font-semibold text-stone-800">{title}</p>
                          <p className="text-xs text-stone-500">{subtitle}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Datos opcionales para coordinar */}
              <div className="space-y-3 pt-1">
                <div>
                  <label
                    htmlFor="cart-customer-name"
                    className="block text-xs font-medium text-stone-600 mb-1"
                  >
                    Tu nombre (opcional)
                  </label>
                  <input
                    id="cart-customer-name"
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Ej. Sofía"
                    className="w-full px-3.5 py-2 rounded-xl border border-stone-200 text-sm text-stone-800 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-700"
                  />
                </div>
                <div>
                  <label
                    htmlFor="cart-customer-notes"
                    className="block text-xs font-medium text-stone-600 mb-1"
                  >
                    Zona / barrio o disponibilidad horaria (opcional)
                  </label>
                  <input
                    id="cart-customer-notes"
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Ej. La Plata centro, tardes después de las 18 hs"
                    className="w-full px-3.5 py-2 rounded-xl border border-stone-200 text-sm text-stone-800 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-700"
                  />
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        {cart.length > 0 && (
          <div className="p-5 border-t border-stone-100 bg-stone-50 space-y-3">
            <div className="bg-amber-50/80 border border-amber-200/70 rounded-xl px-3 py-2 text-xs text-amber-900">
              No se realiza ningún pago online. Coordinamos todo directamente por WhatsApp.
            </div>

            <div className="flex items-baseline justify-between">
              <span className="text-sm text-stone-600">Total estimado</span>
              <span className="text-2xl font-serif font-bold text-stone-800">
                {formatPriceArs(totalPriceArs)}
              </span>
            </div>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3.5 px-5 bg-[#25D366] hover:bg-[#20ba5a] text-white font-semibold rounded-2xl transition-all duration-200 flex items-center justify-center gap-2 shadow-sm"
            >
              <MessageSquare className="w-4 h-4" aria-hidden="true" />
              <span>Enviar lista por WhatsApp</span>
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
