'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowRight,
  Calendar,
  Camera,
  ChevronDown,
  Compass,
  Facebook,
  Heart,
  Instagram,
  Menu,
  MessageSquare,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import DespertarIcon from './DespertarIcon';
import {
  ACTIVE_NAV_ITEMS,
  EXPLORE_NAV_ITEMS,
  FEATURED_NAV_ITEMS,
  MOBILE_QUICK_ACTION_ITEM,
  NavItemConfig,
  PRIMARY_NAV_ITEMS,
  SECONDARY_MOBILE_NAV_ITEMS,
  SHOP_NAV_ITEMS,
} from '@/config/navigationConfig';
import { useScrollSpy } from '@/hooks/useScrollSpy';

const PAGE_SECTION_MAP: Record<string, string> = {
  '/galeria': 'galeria',
  '/experiencia': 'experiencia',
  '/testimonios': 'testimonios',
  '/despierta-indumentaria-holistica': 'indumentaria',
};

const WHATSAPP_CONTACT_MESSAGE =
  'Hola! Quisiera ponerme en contacto para solicitar más información sobre el Retiro Despertar.';

type NavIconComponent = React.ComponentType<{ className?: string }>;

const NAV_ICON_MAP: Record<string, NavIconComponent> = {
  experiencia: Compass,
  'proximos-retiros': Calendar,
  galeria: Camera,
  testimonios: Heart,
  beneficios: Sparkles,
  indumentaria: ShoppingBag,
};

interface DesktopFeaturedStyle {
  inactive: string;
  active: string;
  iconInactive: string;
  iconActive: string;
}

const DESKTOP_FEATURED_STYLES: Record<string, DesktopFeaturedStyle> = {
  experiencia: {
    inactive:
      'bg-emerald-50/90 border-emerald-200/90 text-emerald-900 hover:bg-emerald-100/90 hover:border-emerald-300 shadow-sm shadow-emerald-950/5',
    active: 'bg-emerald-800 border-emerald-800 text-stone-50 shadow-sm shadow-emerald-950/15',
    iconInactive: 'text-emerald-700',
    iconActive: 'text-emerald-100',
  },
  indumentaria: {
    inactive:
      'bg-amber-50/95 border-amber-200/90 text-amber-950 hover:bg-amber-100/90 hover:border-amber-300 shadow-sm shadow-amber-950/5',
    active: 'bg-amber-700 border-amber-700 text-stone-50 shadow-sm shadow-amber-950/15',
    iconInactive: 'text-amber-700',
    iconActive: 'text-amber-100',
  },
};

interface MobileFeaturedCardStyle {
  cardInactive: string;
  cardActive: string;
  iconBox: string;
  badge: string;
  arrow: string;
}

const MOBILE_FEATURED_CARD_STYLES: Record<string, MobileFeaturedCardStyle> = {
  experiencia: {
    cardInactive:
      'bg-gradient-to-br from-emerald-50/90 via-white to-stone-50 border-emerald-200/90 hover:border-emerald-300 shadow-sm shadow-emerald-950/5',
    cardActive: 'bg-emerald-100/70 border-emerald-400 shadow-sm shadow-emerald-950/10',
    iconBox: 'bg-emerald-700 text-stone-50 shadow-sm',
    badge: 'bg-emerald-100 text-emerald-800',
    arrow: 'text-emerald-700',
  },
  indumentaria: {
    cardInactive:
      'bg-gradient-to-br from-amber-50/90 via-white to-stone-50 border-amber-200/90 hover:border-amber-300 shadow-sm shadow-amber-950/5',
    cardActive: 'bg-amber-100/70 border-amber-400 shadow-sm shadow-amber-950/10',
    iconBox: 'bg-amber-700 text-stone-50 shadow-sm',
    badge: 'bg-amber-100 text-amber-800',
    arrow: 'text-amber-700',
  },
};

function getNavIcon(id: string): NavIconComponent {
  return NAV_ICON_MAP[id] || Compass;
}

function openWhatsAppContact() {
  window.dispatchEvent(
    new CustomEvent('open-whatsapp', {
      detail: {
        message: WHATSAPP_CONTACT_MESSAGE,
      },
    })
  );
}

export default function Header() {
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isExploreOpen, setIsExploreOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const exploreMenuRef = useRef<HTMLDivElement>(null);

  const scrollSectionIds = useMemo(
    () => ['inicio', ...ACTIVE_NAV_ITEMS.filter((item) => item.type === 'scroll').map((item) => item.id)],
    []
  );

  const { activeId: scrollActiveSection, setActiveId: setScrollActiveSection } = useScrollSpy({
    sectionIds: scrollSectionIds,
    defaultActiveId: 'inicio',
    enabled: pathname === '/',
  });

  const activeSection = PAGE_SECTION_MAP[pathname] || scrollActiveSection;
  const isExploreActive = useMemo(
    () => EXPLORE_NAV_ITEMS.some((item) => item.id === activeSection),
    [activeSection]
  );

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setIsMobileMenuOpen(false);
    setIsExploreOpen(false);
  }, [pathname]);

  useEffect(() => {
    const handleMouseDown = (event: MouseEvent) => {
      if (exploreMenuRef.current && !exploreMenuRef.current.contains(event.target as Node)) {
        setIsExploreOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsExploreOpen(false);
        setIsMobileMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    if (!isMobileMenuOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isMobileMenuOpen]);

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, item: NavItemConfig) => {
    setIsMobileMenuOpen(false);
    setIsExploreOpen(false);

    const strategies = [
      {
        condition: item.type === 'page',
        run: () => {},
      },
      {
        condition: pathname === '/',
        run: () => {
          e.preventDefault();
          const element = document.getElementById(item.id);
          if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'start' });
            setScrollActiveSection(item.id);
            window.history.replaceState(null, '', `#${item.id}`);
          }
        },
      },
    ];

    const matched = strategies.find((s) => s.condition);
    if (matched) {
      matched.run();
    }
  };

  const handleLogoClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    setIsMobileMenuOpen(false);
    setIsExploreOpen(false);
    if (pathname === '/') {
      e.preventDefault();
      const element = document.getElementById('inicio');
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setScrollActiveSection('inicio');
        window.history.replaceState(null, '', '#inicio');
      }
    }
  };

  return (
    <>
      <header
        className={`sticky top-0 z-50 h-16 transition-colors duration-300 ${
          isScrolled
            ? 'bg-stone-50/95 backdrop-blur-md shadow-sm shadow-stone-200/40 border-b border-stone-200/70'
            : 'bg-stone-50/75 backdrop-blur-sm border-b border-transparent'
        }`}
      >
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
          {/* Logo */}
          <Link
            href="/"
            onClick={handleLogoClick}
            className="flex items-center gap-2 group cursor-pointer shrink-0"
          >
            <div className="w-8 h-8 rounded-full bg-emerald-700/10 flex items-center justify-center text-emerald-800 group-hover:bg-emerald-700 group-hover:text-stone-50 transition-colors duration-300">
              <DespertarIcon className="w-5 h-5 transition-transform duration-300 group-hover:scale-105" />
            </div>
            <span className="font-serif font-bold text-stone-800 text-lg sm:text-xl tracking-tight">
              Retiro Despertar
            </span>
          </Link>

          {/* Navegación Desktop */}
          <nav aria-label="Navegación principal" className="hidden lg:flex items-center gap-5 xl:gap-6">
            {PRIMARY_NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              const featuredStyle = item.featured ? DESKTOP_FEATURED_STYLES[item.id] : undefined;

              if (featuredStyle) {
                const Icon = getNavIcon(item.id);
                return (
                  <Link
                    key={item.id}
                    href={item.path}
                    onClick={(e) => handleNavClick(e, item)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-sm font-semibold tracking-wide transition-all duration-200 whitespace-nowrap ${
                      isActive ? featuredStyle.active : featuredStyle.inactive
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? featuredStyle.iconActive : featuredStyle.iconInactive
                      }`}
                    />
                    <span>{item.label}</span>
                  </Link>
                );
              }

              return (
                <Link
                  key={item.id}
                  href={item.path}
                  onClick={(e) => handleNavClick(e, item)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`text-sm font-medium tracking-wide transition-colors duration-300 relative py-1 whitespace-nowrap ${
                    isActive
                      ? 'text-emerald-800 font-semibold'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute bottom-0 left-0 w-full h-0.5 bg-emerald-700 rounded-full" />
                  )}
                </Link>
              );
            })}

            {/* Popover Explorar */}
            <div ref={exploreMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setIsExploreOpen((prev) => !prev)}
                aria-expanded={isExploreOpen}
                aria-haspopup="menu"
                className={`flex items-center gap-1 text-sm font-medium tracking-wide transition-colors duration-300 relative py-1 cursor-pointer whitespace-nowrap ${
                  isExploreActive || isExploreOpen
                    ? 'text-emerald-800 font-semibold'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                <span>Explorar</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-200 ${
                    isExploreOpen ? 'rotate-180' : ''
                  }`}
                />
                {isExploreActive && (
                  <span className="absolute bottom-0 left-0 w-full h-0.5 bg-emerald-700 rounded-full" />
                )}
              </button>

              {isExploreOpen && (
                <div
                  role="menu"
                  aria-label="Opciones de Explorar"
                  className="absolute left-1/2 -translate-x-1/2 top-full mt-3 w-72 bg-white/95 backdrop-blur-md rounded-2xl border border-stone-200/80 shadow-xl shadow-stone-900/10 p-2 z-50"
                >
                  {EXPLORE_NAV_ITEMS.map((item) => {
                    const Icon = getNavIcon(item.id);
                    const isActive = activeSection === item.id;
                    return (
                      <Link
                        key={item.id}
                        href={item.path}
                        role="menuitem"
                        onClick={(e) => handleNavClick(e, item)}
                        className={`flex items-start gap-3 p-2.5 rounded-xl transition-colors duration-200 ${
                          isActive
                            ? 'bg-emerald-50 text-emerald-900'
                            : 'text-stone-700 hover:bg-stone-100/80 hover:text-stone-900'
                        }`}
                      >
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                            isActive
                              ? 'bg-emerald-700 text-stone-50'
                              : 'bg-stone-100 text-emerald-800'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold leading-snug">{item.label}</div>
                          {item.description && (
                            <p className="text-xs text-stone-500 leading-snug mt-0.5">
                              {item.description}
                            </p>
                          )}
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="h-4 w-px bg-stone-200/90" aria-hidden="true" />

            {SHOP_NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              const featuredStyle =
                DESKTOP_FEATURED_STYLES[item.id] || DESKTOP_FEATURED_STYLES.indumentaria;
              const Icon = getNavIcon(item.id);
              return (
                <Link
                  key={item.id}
                  href={item.path}
                  onClick={(e) => handleNavClick(e, item)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-sm font-semibold tracking-wide transition-all duration-200 whitespace-nowrap ${
                    isActive ? featuredStyle.active : featuredStyle.inactive
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? featuredStyle.iconActive : featuredStyle.iconInactive
                    }`}
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}

            <button
              type="button"
              onClick={openWhatsAppContact}
              className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-stone-50 rounded-full text-xs font-semibold uppercase tracking-wider transition-all duration-300 shadow-sm shadow-emerald-950/10 hover:shadow-emerald-950/20 cursor-pointer whitespace-nowrap"
            >
              Contactanos
            </button>
          </nav>

          {/* Controles Mobile y Tablet */}
          <div className="flex lg:hidden items-center gap-2">
            {(() => {
              const quickAction = MOBILE_QUICK_ACTION_ITEM;
              if (!quickAction) return null;
              return (
                <Link
                  href={quickAction.path}
                  onClick={(e) => handleNavClick(e, quickAction)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors duration-200 whitespace-nowrap ${
                    activeSection === quickAction.id
                      ? 'bg-emerald-800 text-stone-50 border-emerald-800'
                      : 'bg-emerald-50 text-emerald-800 border-emerald-200/80 hover:bg-emerald-100'
                  }`}
                >
                  {quickAction.shortLabel || quickAction.label}
                </Link>
              );
            })()}

            <button
              type="button"
              onClick={() => setIsMobileMenuOpen((prev) => !prev)}
              className="w-11 h-11 rounded-full flex items-center justify-center text-stone-700 hover:text-stone-900 hover:bg-stone-100 transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 cursor-pointer"
              aria-label={isMobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
              aria-expanded={isMobileMenuOpen}
              aria-controls="mobile-nav-sheet"
            >
              {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </header>

      {/* Backdrop del Bottom Sheet (hermano fuera de <header> para evitar containing block con backdrop-blur) */}
      <div
        data-testid="mobile-nav-backdrop"
        onClick={() => setIsMobileMenuOpen(false)}
        aria-hidden="true"
        className={`fixed inset-0 z-[60] lg:hidden bg-stone-900/35 backdrop-blur-sm transition-opacity duration-300 ${
          isMobileMenuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      />

      {/* Bottom Sheet Móvil */}
      <div
        id="mobile-nav-sheet"
        data-testid="mobile-nav-sheet"
        role="dialog"
        aria-modal="true"
        aria-label="Menú de navegación"
        aria-hidden={!isMobileMenuOpen}
        className={`fixed inset-x-0 bottom-0 z-[70] lg:hidden bg-stone-50 rounded-t-3xl border-t border-stone-200/80 shadow-2xl shadow-stone-950/20 max-h-[88dvh] overflow-y-auto transition-all duration-300 ease-out ${
          isMobileMenuOpen
            ? 'translate-y-0 opacity-100 visible pointer-events-auto'
            : 'translate-y-full opacity-0 invisible pointer-events-none'
        }`}
      >
        <div className="px-5 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-5">
          {/* Handle superior + cabecera compacta */}
          <div className="space-y-2">
            <div className="w-10 h-1 rounded-full bg-stone-300 mx-auto" aria-hidden="true" />
            <div className="flex items-center justify-between">
              <span className="font-serif font-semibold text-stone-800 text-base">
                Retiro Despertar
              </span>
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(false)}
                aria-label="Cerrar menú"
                className="w-9 h-9 rounded-full flex items-center justify-center text-stone-500 hover:text-stone-900 hover:bg-stone-200/60 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Bloque principal destacado: La Experiencia e Indumentaria */}
          <section aria-label="Destacados" className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500 px-1">
              Destacados
            </p>
            <div className="space-y-2.5">
              {FEATURED_NAV_ITEMS.map((item) => {
                const Icon = getNavIcon(item.id);
                const isActive = activeSection === item.id;
                const cardStyle =
                  MOBILE_FEATURED_CARD_STYLES[item.id] || MOBILE_FEATURED_CARD_STYLES.experiencia;
                return (
                  <Link
                    key={item.id}
                    href={item.path}
                    onClick={(e) => handleNavClick(e, item)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`flex items-center justify-between gap-3 p-4 rounded-2xl border transition-colors duration-200 ${
                      isActive ? cardStyle.cardActive : cardStyle.cardInactive
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${cardStyle.iconBox}`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[15px] font-bold text-stone-900 leading-snug">
                            {item.label}
                          </span>
                          {item.badge && (
                            <span
                              className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full ${cardStyle.badge}`}
                            >
                              {item.badge}
                            </span>
                          )}
                        </div>
                        {item.description && (
                          <p className="text-xs text-stone-600 truncate mt-0.5">
                            {item.description}
                          </p>
                        )}
                      </div>
                    </div>
                    <ArrowRight className={`w-4 h-4 shrink-0 ${cardStyle.arrow}`} />
                  </Link>
                );
              })}
            </div>
          </section>

          {/* Grilla 2x2: Explorar (Retiros, Galería, Testimonios, Beneficios) */}
          <section aria-label="Explorar" className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500 px-1">
              Explorar
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {SECONDARY_MOBILE_NAV_ITEMS.map((item) => {
                const Icon = getNavIcon(item.id);
                const isActive = activeSection === item.id;
                const tileClasses = isActive
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-white border-stone-200/80 text-stone-700 hover:border-stone-300';

                return (
                  <Link
                    key={item.id}
                    href={item.path}
                    onClick={(e) => handleNavClick(e, item)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`flex items-center gap-2.5 p-3.5 rounded-2xl border transition-colors duration-200 ${tileClasses}`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-emerald-800' : 'text-emerald-700'
                      }`}
                    />
                    <span className="text-xs sm:text-sm font-medium truncate">
                      {item.label}
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>

          {/* Zona del pulgar: CTA WhatsApp + Redes */}
          <div className="pt-2 border-t border-stone-200/70 space-y-3">
            <button
              type="button"
              onClick={() => {
                setIsMobileMenuOpen(false);
                openWhatsAppContact();
              }}
              className="w-full py-3.5 px-4 bg-emerald-700 hover:bg-emerald-800 text-stone-50 rounded-2xl font-semibold text-sm tracking-wide transition-colors duration-200 shadow-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Consultar por WhatsApp</span>
            </button>

            <div className="flex items-center justify-center gap-5 text-xs font-medium text-stone-600 pt-1">
              <a
                href="https://www.instagram.com/despertar.retiroholistico"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-emerald-800 flex items-center gap-1.5 transition-colors"
              >
                <Instagram className="w-4 h-4" />
                <span>Instagram</span>
              </a>
              <span className="text-stone-300" aria-hidden="true">
                •
              </span>
              <a
                href="https://www.facebook.com/share/1BVTYJAse8/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-emerald-800 flex items-center gap-1.5 transition-colors"
              >
                <Facebook className="w-4 h-4" />
                <span>Facebook</span>
              </a>
              <span className="text-stone-300" aria-hidden="true">
                •
              </span>
              <Link
                href="/redes"
                onClick={() => setIsMobileMenuOpen(false)}
                className="hover:text-emerald-800 transition-colors"
              >
                Nuestras Redes
              </Link>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
