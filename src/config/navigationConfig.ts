export type NavItemType = 'scroll' | 'page';

export type NavItemGroup = 'primary' | 'explore' | 'shop';

export interface NavItemConfig {
  id: string;
  label: string;
  shortLabel?: string;
  badge?: string;
  description?: string;
  path: string;
  type: NavItemType;
  group: NavItemGroup;
  featured?: boolean;
  enabled: boolean;
}

export type HomeSectionId = 'inicio' | 'experiencia' | 'proximos-retiros' | 'beneficios' | 'testimonios';

export interface HomeSectionConfig {
  id: HomeSectionId;
  enabled: boolean;
}

export type ExperienceNavigationMode = 'continuous-scroll' | 'tabs';

/**
 * Configuración declarativa del orden de bloques en el scroll principal (Home `/`).
 * Reordenar o desactivar elementos aquí modifica automáticamente el flujo de la página principal.
 */
export const HOME_SCROLL_SECTIONS: HomeSectionConfig[] = [
  { id: 'inicio', enabled: true },
  { id: 'experiencia', enabled: true },
  { id: 'proximos-retiros', enabled: true },
  { id: 'beneficios', enabled: true },
  { id: 'testimonios', enabled: true },
];

/**
 * Ítems de navegación principal para el Header.
 * - `type: 'scroll'` hace smooth-scroll cuando el usuario está en `/` y es observado por `useScrollSpy`.
 * - `type: 'page'` navega a una ruta dedicada (`/experiencia`, `/galeria`, `/testimonios`, etc.).
 */
export const NAV_ITEMS_CONFIG: NavItemConfig[] = [
  {
    id: 'experiencia',
    label: 'La Experiencia',
    badge: 'El Retiro',
    description: 'Yoga, Reiki, Constelaciones y Chef',
    path: '/experiencia',
    type: 'page',
    group: 'primary',
    featured: true,
    enabled: true,
  },
  {
    id: 'proximos-retiros',
    label: 'Próximos Retiros',
    shortLabel: 'Retiros',
    description: 'Fechas, lugares y disponibilidad',
    path: '/#proximos-retiros',
    type: 'scroll',
    group: 'primary',
    enabled: true,
  },
  {
    id: 'galeria',
    label: 'Galería',
    description: 'Postales reales de nuestros encuentros',
    path: '/galeria',
    type: 'page',
    group: 'explore',
    enabled: true,
  },
  {
    id: 'testimonios',
    label: 'Testimonios',
    description: 'Voces de quienes ya lo vivieron',
    path: '/testimonios',
    type: 'page',
    group: 'explore',
    enabled: true,
  },
  {
    id: 'beneficios',
    label: 'Beneficios',
    description: 'Cupones y regalos especiales',
    path: '/#beneficios',
    type: 'scroll',
    group: 'explore',
    enabled: true,
  },
  {
    id: 'indumentaria',
    label: 'Indumentaria',
    shortLabel: 'Indumentaria',
    badge: 'Tienda',
    description: 'Ropa consciente para tu práctica',
    path: '/despierta-indumentaria-holistica',
    type: 'page',
    group: 'shop',
    featured: true,
    enabled: true,
  },
];

export const ACTIVE_NAV_ITEMS: NavItemConfig[] = NAV_ITEMS_CONFIG.filter((item) => item.enabled);

export const PRIMARY_NAV_ITEMS: NavItemConfig[] = ACTIVE_NAV_ITEMS.filter(
  (item) => item.group === 'primary'
);

export const EXPLORE_NAV_ITEMS: NavItemConfig[] = ACTIVE_NAV_ITEMS.filter(
  (item) => item.group === 'explore'
);

export const SHOP_NAV_ITEMS: NavItemConfig[] = ACTIVE_NAV_ITEMS.filter(
  (item) => item.group === 'shop'
);

export const FEATURED_NAV_ITEMS: NavItemConfig[] = ACTIVE_NAV_ITEMS.filter(
  (item) => item.featured
);

export const SECONDARY_MOBILE_NAV_ITEMS: NavItemConfig[] = ACTIVE_NAV_ITEMS.filter(
  (item) => !item.featured
);

export const MOBILE_QUICK_ACTION_ITEM: NavItemConfig | undefined = ACTIVE_NAV_ITEMS.find(
  (item) => item.id === 'proximos-retiros'
);

/**
 * Modo de navegación por defecto dentro de `/experiencia`:
 * - `'continuous-scroll'`: Muestra todas las cápsulas apiladas verticalmente y sincroniza las pestañas al scrollear.
 * - `'tabs'`: Muestra únicamente la cápsula activa al hacer clic.
 */
export const DEFAULT_EXPERIENCE_NAV_MODE: ExperienceNavigationMode = 'tabs';
