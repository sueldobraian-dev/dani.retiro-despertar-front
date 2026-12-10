'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import {
  Instagram,
  ExternalLink,
  ArrowUpRight,
  Share2,
  Check,
  Sparkles,
  Store,
} from 'lucide-react';
import DespertarIcon from './DespertarIcon';
import {
  OFFICIAL_REDES_URL,
  SOCIAL_VENTURE_GROUPS,
  SocialLinkCategory,
  SocialLinkItem,
} from '@/config/socialLinksConfig';

interface CategoryVisualConfig {
  renderLeadingVisual: () => React.ReactNode;
  cardAccentClass: string;
  badgeClass: string;
}

const CATEGORY_VISUAL_STRATEGY: Record<SocialLinkCategory, CategoryVisualConfig> = {
  website: {
    renderLeadingVisual: () => (
      <div className="w-14 h-14 rounded-2xl bg-emerald-800 text-stone-50 flex items-center justify-center shadow-sm shrink-0">
        <DespertarIcon className="w-7 h-7" />
      </div>
    ),
    cardAccentClass:
      'border-emerald-200/80 bg-white hover:border-emerald-600/60 hover:bg-emerald-50/20',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200/60',
  },
  catalog: {
    renderLeadingVisual: () => (
      <div className="relative w-14 h-14 aspect-square rounded-2xl overflow-hidden border border-stone-200/80 bg-amber-50/40 shadow-sm shrink-0">
        <Image
          src="/images/indumentaria/logo-despierta.jpg"
          alt="Logo Despierta Indumentaria"
          className="object-cover"
          fill
          sizes="56px"
        />
      </div>
    ),
    cardAccentClass:
      'border-amber-200/80 bg-white hover:border-amber-600/60 hover:bg-amber-50/30',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200/60',
  },
  wholesale: {
    renderLeadingVisual: () => (
      <div className="w-14 h-14 rounded-2xl bg-stone-800 text-amber-100 flex items-center justify-center shadow-sm shrink-0">
        <Store className="w-6 h-6" aria-hidden="true" />
      </div>
    ),
    cardAccentClass:
      'border-stone-300/80 bg-white hover:border-stone-700/60 hover:bg-amber-50/20',
    badgeClass: 'bg-stone-100 text-stone-800 border-stone-300/70',
  },
  'instagram-retiro': {
    renderLeadingVisual: () => (
      <div className="w-14 h-14 rounded-2xl bg-emerald-700/10 text-emerald-800 flex items-center justify-center border border-emerald-200/60 shrink-0">
        <Instagram className="w-7 h-7" aria-hidden="true" />
      </div>
    ),
    cardAccentClass:
      'bg-emerald-700/10 text-emerald-800 border-emerald-200/80 hover:bg-emerald-700/15 hover:border-emerald-600/60 md:bg-white md:border-stone-200/80 md:hover:border-emerald-600/50 md:hover:bg-stone-50/80',
    badgeClass: 'bg-stone-100 text-stone-700 border-stone-200',
  },
  'instagram-ropa': {
    renderLeadingVisual: () => (
      <div className="w-14 h-14 rounded-2xl bg-amber-700/10 text-amber-800 flex items-center justify-center border border-amber-200/60 shrink-0">
        <Instagram className="w-7 h-7" aria-hidden="true" />
      </div>
    ),
    cardAccentClass:
      'bg-amber-700/10 text-amber-800 border-amber-200/80 hover:bg-amber-700/15 hover:border-amber-600/60 md:bg-white md:border-stone-200/80 md:hover:border-amber-600/50 md:hover:bg-stone-50/80',
    badgeClass: 'bg-amber-50/80 text-amber-800 border-amber-200/60',
  },
  'instagram-cinturones': {
    renderLeadingVisual: () => (
      <div className="w-14 h-14 rounded-2xl bg-amber-900/10 text-amber-900 flex items-center justify-center border border-amber-700/25 shrink-0">
        <Instagram className="w-7 h-7" aria-hidden="true" />
      </div>
    ),
    cardAccentClass:
      'bg-amber-900/10 text-amber-900 border-amber-700/30 hover:bg-amber-900/15 hover:border-amber-800/60 md:bg-white md:border-stone-200/80 md:hover:border-amber-800/50 md:hover:bg-stone-50/80',
    badgeClass: 'bg-amber-50/80 text-amber-900 border-amber-300/60',
  },
};

export function buildTrackedUrl(baseUrl: string, isExternal: boolean, utmQuery: string): string {
  if (isExternal || !utmQuery) return baseUrl;
  const cleanQuery = utmQuery.startsWith('?') ? utmQuery.slice(1) : utmQuery;
  if (!cleanQuery) return baseUrl;

  const [pathPart, hashPart] = baseUrl.split('#');
  const separator = pathPart.includes('?') ? '&' : '?';
  const trackedPath = `${pathPart}${separator}${cleanQuery}`;
  return hashPart ? `${trackedPath}#${hashPart}` : trackedPath;
}

export default function RedesHubContent() {
  const [copied, setCopied] = useState(false);
  const [utmQuery, setUtmQuery] = useState('');

  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.search) {
      const params = new URLSearchParams(window.location.search);
      const utmParams = new URLSearchParams();
      ['utm_source', 'utm_medium', 'utm_campaign'].forEach((key) => {
        const value = params.get(key);
        if (value) utmParams.set(key, value);
      });
      const qs = utmParams.toString();
      if (qs) setUtmQuery(qs);
    }
  }, []);

  const handleShareLink = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(OFFICIAL_REDES_URL);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const renderInstagramCard = (item: SocialLinkItem) => {
    const visual = CATEGORY_VISUAL_STRATEGY[item.category];
    const finalHref = buildTrackedUrl(item.url, item.isExternal, utmQuery);

    return (
      <a
        key={item.id}
        href={finalHref}
        target={item.isExternal ? '_blank' : undefined}
        rel={item.isExternal ? 'noopener noreferrer' : undefined}
        className={`relative group flex items-center justify-center md:justify-start md:gap-4 w-16 h-16 sm:w-[72px] sm:h-[72px] aspect-square md:w-full md:h-auto md:aspect-auto p-3 md:p-4 rounded-2xl border transition-all duration-300 shadow-sm hover:shadow-md active:scale-[0.97] shrink-0 order-1 md:order-2 ${visual.cardAccentClass}`}
      >
        <ArrowUpRight
          className="w-3.5 h-3.5 opacity-60 absolute top-1.5 right-1.5 md:hidden"
          aria-hidden="true"
        />
        <Instagram className="w-8 h-8 sm:w-9 sm:h-9 md:hidden" aria-hidden="true" />
        <div className="hidden md:block shrink-0">{visual.renderLeadingVisual()}</div>

        <div className="sr-only md:not-sr-only md:flex-1 md:min-w-0 md:text-left">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`inline-block text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${visual.badgeClass}`}
            >
              {item.badge}
            </span>
          </div>
          <h2 className="font-serif font-bold text-stone-800 text-base sm:text-lg mt-1 group-hover:text-emerald-900 transition-colors truncate">
            {item.title}
          </h2>
          <p className="text-xs sm:text-sm text-stone-600 truncate mt-0.5">{item.subtitle}</p>
        </div>

        <div className="hidden md:flex w-9 h-9 rounded-full bg-stone-100 group-hover:bg-emerald-700 text-stone-500 group-hover:text-stone-50 items-center justify-center transition-colors duration-300 shrink-0">
          <ExternalLink className="w-4 h-4" aria-hidden="true" />
        </div>
      </a>
    );
  };

  const renderWebCard = (item: SocialLinkItem) => {
    const visual = CATEGORY_VISUAL_STRATEGY[item.category];
    const finalHref = buildTrackedUrl(item.url, item.isExternal, utmQuery);

    return (
      <a
        key={item.id}
        href={finalHref}
        target={item.isExternal ? '_blank' : undefined}
        rel={item.isExternal ? 'noopener noreferrer' : undefined}
        className={`group flex items-center gap-3 md:gap-4 flex-1 min-w-0 md:w-full p-3 md:p-4 rounded-2xl border transition-all duration-300 shadow-sm hover:shadow-md active:scale-[0.99] order-2 md:order-1 ${visual.cardAccentClass}`}
      >
        <div className="hidden md:block shrink-0">{visual.renderLeadingVisual()}</div>

        <div className="flex-1 min-w-0 text-left">
          <div className="flex items-center justify-between gap-2">
            <span
              className={`inline-block text-[10px] md:text-[11px] font-semibold uppercase tracking-wider px-2 md:px-2.5 py-0.5 rounded-full border ${visual.badgeClass}`}
            >
              {item.badge}
            </span>
            <ArrowUpRight
              className="w-4 h-4 text-stone-400 group-hover:text-emerald-700 transition-colors shrink-0 md:hidden"
              aria-hidden="true"
            />
          </div>
          <h2 className="font-serif font-bold text-stone-800 text-sm sm:text-base md:text-lg mt-1 group-hover:text-emerald-900 transition-colors leading-snug line-clamp-2 md:truncate">
            {item.title}
          </h2>
          <p className="text-xs sm:text-sm text-stone-600 line-clamp-2 md:truncate mt-0.5 leading-snug">
            {item.subtitle}
          </p>
        </div>

        <div className="hidden md:flex w-9 h-9 rounded-full bg-stone-100 group-hover:bg-emerald-700 text-stone-500 group-hover:text-stone-50 items-center justify-center transition-colors duration-300 shrink-0">
          <ExternalLink className="w-4 h-4" aria-hidden="true" />
        </div>
      </a>
    );
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-14">
      <div className="relative max-w-xl md:max-w-2xl mx-auto bg-white/90 backdrop-blur-sm rounded-3xl shadow-sm border border-stone-200/70 p-5 sm:p-8 md:p-10 space-y-6 md:space-y-8">
        {/* Ícono discreto de compartir enlace */}
        <button
          type="button"
          onClick={handleShareLink}
          aria-label="Compartir enlace"
          title="Compartir enlace"
          className="absolute top-5 right-5 w-10 h-10 rounded-full bg-stone-100 hover:bg-stone-200/80 text-stone-600 hover:text-stone-900 flex items-center justify-center transition-colors cursor-pointer"
        >
          {copied ? (
            <Check className="w-4 h-4 text-emerald-700" aria-hidden="true" />
          ) : (
            <Share2 className="w-4 h-4" aria-hidden="true" />
          )}
        </button>

        {/* Cabecera de identidad triple: Retiro Despertar + Despierta Indumentaria + ACinturones */}
        <div className="flex flex-col items-center text-center space-y-4">
          <div className="flex items-center justify-center gap-3 sm:gap-5">
            <div className="relative w-20 h-20 sm:w-24 sm:h-24 aspect-square rounded-full overflow-hidden shadow-md border-2 border-emerald-700/30 bg-stone-100">
              <Image
                src="/images/experience/circulo_infinito.jpg"
                alt="Círculo de manos Retiro Despertar"
                className="object-cover object-center"
                fill
                priority
                sizes="(max-width: 640px) 80px, 96px"
              />
            </div>
            <div className="relative w-20 h-20 sm:w-24 sm:h-24 aspect-square rounded-full overflow-hidden shadow-md border-2 border-amber-200/80 bg-amber-50/40">
              <Image
                src="/images/indumentaria/logo-despierta.jpg"
                alt="Logo Despierta Indumentaria Holística"
                className="object-cover object-center"
                fill
                priority
                sizes="(max-width: 640px) 80px, 96px"
              />
            </div>
            <div
              aria-hidden="true"
              className="w-20 h-20 sm:w-24 sm:h-24 aspect-square rounded-full shadow-md border-2 border-amber-700/40 bg-stone-800 text-amber-100 flex flex-col items-center justify-center"
            >
              <span className="text-xl sm:text-2xl font-serif font-bold tracking-wider leading-none">
                AC
              </span>
              <span className="text-[9px] sm:text-[10px] tracking-[0.2em] uppercase text-amber-200/90 mt-0.5">
                CUERO
              </span>
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-50/70 border border-amber-200/60 text-amber-800 text-xs font-medium tracking-wide">
            <Sparkles className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
            <span>Comunidad &amp; Canales Oficiales</span>
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-serif font-bold text-stone-800 tracking-tight">
              Retiro Despertar, Despierta Indumentaria &amp; ACinturones
            </h1>
            <p className="text-sm sm:text-base text-stone-600 leading-relaxed max-w-md mx-auto">
              Conecta con nuestros retiros holísticos, nuestro catálogo de indumentaria consciente
              y nuestra tienda mayorista de cinturones 100% cuero vacuno.
            </p>
          </div>
        </div>

        {/* Emprendimientos en fila compacta en mobile (IG ícono izquierda / Web con nombre y descripción derecha) y tarjetas completas en web */}
        <nav aria-label="Enlaces oficiales de Retiro Despertar" className="space-y-3 md:space-y-3.5">
          <div
            aria-hidden="true"
            className="flex items-center gap-2.5 px-0.5 text-[11px] font-semibold uppercase tracking-wider text-stone-500 md:hidden"
          >
            <span className="w-16 sm:w-[72px] shrink-0 text-center">Instagram</span>
            <span className="flex-1 pl-1 text-left">Sitio oficial</span>
          </div>

          {SOCIAL_VENTURE_GROUPS.map((group) => (
            <section
              key={group.id}
              aria-label={group.name}
              className="flex items-center gap-2.5 md:items-stretch md:flex-col md:gap-3.5"
            >
              {renderInstagramCard(group.instagramLink)}
              {renderWebCard(group.webLink)}
            </section>
          ))}
        </nav>
      </div>
    </section>
  );
}
