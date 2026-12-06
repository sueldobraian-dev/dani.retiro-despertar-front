export type SocialLinkCategory =
  | 'website'
  | 'catalog'
  | 'wholesale'
  | 'instagram-retiro'
  | 'instagram-ropa'
  | 'instagram-cinturones';

export type SocialVentureId = 'retiro-despertar' | 'despierta-indumentaria' | 'acinturones';

export interface SocialLinkItem {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  url: string;
  category: SocialLinkCategory;
  isExternal: boolean;
}

export interface SocialVentureGroup {
  id: SocialVentureId;
  name: string;
  instagramLink: SocialLinkItem;
  webLink: SocialLinkItem;
}

export type QrPresetId = 'panfleto' | 'banner' | 'general';

export interface QrPresetConfig {
  id: QrPresetId;
  label: string;
  description: string;
  targetUrl: string;
  fileNamePrefix: string;
}

export const OFFICIAL_REDES_URL = 'https://retiro-despertar.vercel.app/redes';

export const QR_PRESETS: Record<QrPresetId, QrPresetConfig> = {
  panfleto: {
    id: 'panfleto',
    label: 'Panfleto / Tarjeta',
    description: 'Incluye medición UTM (?utm_source=panfleto&utm_medium=qr)',
    targetUrl: 'https://retiro-despertar.vercel.app/redes?utm_source=panfleto&utm_medium=qr',
    fileNamePrefix: 'qr-retiro-despertar-panfleto',
  },
  banner: {
    id: 'banner',
    label: 'Banner / Lona',
    description: 'Incluye medición UTM (?utm_source=banner&utm_medium=qr)',
    targetUrl: 'https://retiro-despertar.vercel.app/redes?utm_source=banner&utm_medium=qr',
    fileNamePrefix: 'qr-retiro-despertar-banner',
  },
  general: {
    id: 'general',
    label: 'General (Sin UTM)',
    description: 'URL corta directa sin parámetros adicionales',
    targetUrl: OFFICIAL_REDES_URL,
    fileNamePrefix: 'qr-retiro-despertar-redes',
  },
};

export const SOCIAL_VENTURE_GROUPS: SocialVentureGroup[] = [
  {
    id: 'retiro-despertar',
    name: 'Retiro Despertar',
    webLink: {
      id: 'sitio-oficial',
      title: 'Retiro Despertar',
      subtitle: 'Constelaciones Familiares, Reiki, Yoga y Chef Privado',
      badge: 'Web Oficial',
      url: 'https://retiro-despertar.vercel.app/#inicio',
      category: 'website',
      isExternal: false,
    },
    instagramLink: {
      id: 'instagram-retiros',
      title: 'Despertar Retiro',
      subtitle: '@despertar.retiroholistico',
      badge: 'Instagram',
      url: 'https://www.instagram.com/despertar.retiroholistico',
      category: 'instagram-retiro',
      isExternal: true,
    },
  },
  {
    id: 'despierta-indumentaria',
    name: 'Despierta Indumentaria Holística',
    webLink: {
      id: 'catalogo-indumentaria',
      title: 'Despierta Indumentaria Holística',
      subtitle: 'Catálogo de ropa consciente para tu práctica y bienestar',
      badge: 'Catálogo',
      url: 'https://retiro-despertar.vercel.app/despierta-indumentaria-holistica',
      category: 'catalog',
      isExternal: false,
    },
    instagramLink: {
      id: 'instagram-indumentaria',
      title: 'Despierta Indumentaria',
      subtitle: '@despierta.ropa',
      badge: 'Instagram',
      url: 'https://www.instagram.com/despierta.ropa',
      category: 'instagram-ropa',
      isExternal: true,
    },
  },
  {
    id: 'acinturones',
    name: 'ACinturones',
    webLink: {
      id: 'sitio-acinturones',
      title: 'ACinturones',
      subtitle: 'Venta mayorista · Cinturones y accesorios 100% cuero vacuno',
      badge: 'Web Mayorista',
      url: 'https://ac-cinturones.vercel.app/',
      category: 'wholesale',
      isExternal: true,
    },
    instagramLink: {
      id: 'instagram-cinturones',
      title: 'ACinturones',
      subtitle: '@ac.cinturonesarg',
      badge: 'Instagram',
      url: 'https://www.instagram.com/ac.cinturonesarg',
      category: 'instagram-cinturones',
      isExternal: true,
    },
  },
];

export const SOCIAL_LINKS_ITEMS: SocialLinkItem[] = SOCIAL_VENTURE_GROUPS.flatMap((group) => [
  group.webLink,
  group.instagramLink,
]);
