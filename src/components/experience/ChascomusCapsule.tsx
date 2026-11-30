'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import {
  Sparkles,
  Utensils,
  Sun,
  Camera,
  Heart,
  FileText,
  ChevronRight,
  Users,
  MapPin,
  Waves,
  X,
} from 'lucide-react';
import { getGalleryUrl } from '@/lib/locationUrls';
import { getWhatsAppUrl } from '@/lib/whatsapp';
import { useLocationNextRetreat } from '@/hooks/useLocationNextRetreat';
import ExperienceLocationCarousel from '@/components/experience/ExperienceLocationCarousel';
import QuienesSomosCapsule from '@/components/experience/QuienesSomosCapsule';
import PromoCouponsSection from '@/components/PromoCouponsSection';

export type ChascomusActivityIconType = 'heart' | 'sun' | 'sparkles' | 'waves' | 'utensils';

export interface ChascomusActivityConfig {
  id: string;
  title: string;
  description: string;
  iconType: ChascomusActivityIconType;
  accentVariant: 'emerald' | 'amber';
  enabled: boolean;
}

export type ScheduleRowVariant = 'default' | 'highlight' | 'closing';

export interface ChascomusScheduleItem {
  id: string;
  time: string;
  activity: string;
  variant?: ScheduleRowVariant;
  enabled: boolean;
}

export interface ChascomusTeamMemberRef {
  id: string;
  displayName: string;
  enabled: boolean;
}

export interface ChascomusEditionConfig {
  activities: ChascomusActivityConfig[];
  teamMembers: ChascomusTeamMemberRef[];
  schedule: {
    day1: ChascomusScheduleItem[];
    day2: ChascomusScheduleItem[];
  };
}

/**
 * Configuración parametrizada de la edición de Chascomús (preparada para hidratarse desde BD en el futuro).
 * Los ítems con `enabled: false` (como Reiki Grupal o Nancy en la edición de febrero) quedan preservados
 * para reactivarlos fácilmente sin modificar la estructura del componente.
 */
export const DEFAULT_CHASCOMUS_EDITION_CONFIG: ChascomusEditionConfig = {
  activities: [
    {
      id: 'constelaciones-caballos',
      title: 'Constelaciones con Caballos',
      description:
        'Trabajo sistémico en libertad con caballos para ordenar vínculos, comprender dinámicas inconscientes y soltar patrones heredados.',
      iconType: 'heart',
      accentVariant: 'emerald',
      enabled: true,
    },
    {
      id: 'hatha-yoga',
      title: 'Hatha Yoga Consciente',
      description:
        'Movimiento suave para liberar tensiones corporales, habitar el cuerpo y reconectar con tu respiración natural.',
      iconType: 'sun',
      accentVariant: 'emerald',
      enabled: true,
    },
    {
      id: 'pileta-actividad-acuatica',
      title: 'Pileta & Actividad Acuática',
      description:
        'Disfrute de la pileta y actividad acuática consciente al aire libre para relajar el cuerpo, refrescar la energía y conectar con el agua.',
      iconType: 'waves',
      accentVariant: 'emerald',
      enabled: true,
    },
    {
      id: 'reiki-grupal',
      title: 'Reiki Grupal',
      description:
        'Armonización energética colectiva para calmar la mente y restaurar el flujo vital en un ambiente contenedor.',
      iconType: 'sparkles',
      accentVariant: 'emerald',
      enabled: false,
    },
    {
      id: 'chef-privado',
      title: 'Chef Privado',
      description:
        'Alimentación saludable y consciente preparada especialmente durante todo el fin de semana para acompañar tu proceso.',
      iconType: 'utensils',
      accentVariant: 'amber',
      enabled: true,
    },
  ],
  teamMembers: [
    { id: 'dani', displayName: 'Daniela', enabled: true },
    { id: 'vero', displayName: 'Verónica', enabled: true },
    { id: 'nancy', displayName: 'Nancy', enabled: false },
    { id: 'caro', displayName: 'Carolina', enabled: false },
  ],
  schedule: {
    day1: [
      {
        id: 'd1-0930',
        time: '09:30',
        activity: 'Llegada y reparto de habitaciones',
        variant: 'default',
        enabled: true,
      },
      {
        id: 'd1-1000',
        time: '10:00',
        activity: 'Presentación y toma de conciencia',
        variant: 'default',
        enabled: true,
      },
      {
        id: 'd1-1030',
        time: '10:30',
        activity: 'Infusiones y bienvenida',
        variant: 'default',
        enabled: true,
      },
      {
        id: 'd1-1100',
        time: '11:00',
        activity: 'Constelaciones Familiares con Caballos (Bloque 1)',
        variant: 'highlight',
        enabled: true,
      },
      {
        id: 'd1-1330',
        time: '13:30',
        activity: 'Comida preparada por chef privado',
        variant: 'default',
        enabled: true,
      },
      {
        id: 'd1-1430',
        time: '14:30',
        activity: 'Constelaciones Familiares con Caballos (Bloque 2)',
        variant: 'highlight',
        enabled: true,
      },
      {
        id: 'd1-1830',
        time: '18:30',
        activity: 'Snack / Refrigerio en la naturaleza',
        variant: 'default',
        enabled: true,
      },
      {
        id: 'd1-2100',
        time: '21:00',
        activity: 'Cena / Fogón de integración',
        variant: 'default',
        enabled: true,
      },
    ],
    day2: [
      {
        id: 'd2-0800',
        time: '08:00',
        activity: 'Hatha Yoga matutino',
        variant: 'highlight',
        enabled: true,
      },
      {
        id: 'd2-1000',
        time: '10:00',
        activity: 'Desayuno / Comida nutritiva',
        variant: 'default',
        enabled: true,
      },
      {
        id: 'd2-1130-acuatica',
        time: '11:30',
        activity: 'Actividad acuática',
        variant: 'highlight',
        enabled: true,
      },
      {
        id: 'd2-1130-reiki',
        time: '11:30',
        activity: 'Sesión de Reiki Grupal',
        variant: 'highlight',
        enabled: false,
      },
      {
        id: 'd2-1300',
        time: '13:00',
        activity: 'Almuerzo especial del chef',
        variant: 'default',
        enabled: true,
      },
      {
        id: 'd2-1430',
        time: '14:30',
        activity: 'Tiempo libre y descanso junto a la laguna y pileta',
        variant: 'default',
        enabled: true,
      },
      {
        id: 'd2-1630',
        time: '16:30',
        activity: 'Snack / Infusiones',
        variant: 'default',
        enabled: true,
      },
      {
        id: 'd2-1700',
        time: '17:00',
        activity: 'Círculo de Cierre y Despedida',
        variant: 'closing',
        enabled: true,
      },
    ],
  },
};

const ACTIVITY_ICON_RENDERERS: Record<ChascomusActivityIconType, () => React.ReactNode> = {
  heart: () => <Heart className="w-5 h-5" />,
  sun: () => <Sun className="w-5 h-5" />,
  sparkles: () => <Sparkles className="w-5 h-5" />,
  waves: () => <Waves className="w-5 h-5" />,
  utensils: () => <Utensils className="w-5 h-5" />,
};

const SCHEDULE_ROW_STYLES: Record<
  ScheduleRowVariant,
  { containerClass: string; timeClass: string; textClass: string }
> = {
  default: {
    containerClass: 'flex items-center gap-4 py-2.5 text-xs sm:text-sm',
    timeClass: 'font-serif font-bold text-emerald-800 w-14 shrink-0',
    textClass: 'text-stone-700',
  },
  highlight: {
    containerClass:
      'flex items-center gap-4 py-2.5 text-xs sm:text-sm bg-emerald-50/50 -mx-3 px-3 rounded-lg',
    timeClass: 'font-serif font-bold text-emerald-800 w-14 shrink-0',
    textClass: 'text-stone-800 font-medium',
  },
  closing: {
    containerClass:
      'flex items-center gap-4 py-2.5 text-xs sm:text-sm bg-amber-50/60 -mx-3 px-3 rounded-lg',
    timeClass: 'font-serif font-bold text-amber-900 w-14 shrink-0',
    textClass: 'text-stone-800 font-semibold',
  },
};

function formatTeamNamesList(names: string[]): string {
  if (names.length === 0) return 'nuestras facilitadoras';
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]} y ${names[1]}`;
  return `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}`;
}

export interface ChascomusCapsuleProps {
  editionConfig?: ChascomusEditionConfig;
}

export default function ChascomusCapsule({
  editionConfig = DEFAULT_CHASCOMUS_EDITION_CONFIG,
}: ChascomusCapsuleProps) {
  const [activeDay, setActiveDay] = useState<1 | 2>(1);
  const [isTeamModalOpen, setIsTeamModalOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  const {
    editionStatusBadge,
    dateLabel: nextEditionDateLabel,
    maxCapacity,
  } = useLocationNextRetreat({
    slug: 'retiro-despertar/chascomus-finca-los-coipos',
    keywords: ['chascom', 'coipos'],
    defaultMaxCapacity: 9,
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  // Cerrar modal con tecla Escape y bloquear scroll de fondo
  useEffect(() => {
    if (!isTeamModalOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsTeamModalOpen(false);
      }
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = 'auto';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isTeamModalOpen]);

  const reservaWhatsAppUrl = getWhatsAppUrl(
    'Hola! Quiero consultar disponibilidad y reservar mi lugar para el Retiro Despertar en Finca Los Coipos.'
  );

  const enabledActivities = editionConfig.activities.filter((act) => act.enabled);
  const enabledTeamMembers = editionConfig.teamMembers.filter((m) => m.enabled);
  const enabledTeamIds = enabledTeamMembers.map((m) => m.id);
  const formattedTeamNames = formatTeamNamesList(
    enabledTeamMembers.map((m) => m.displayName)
  );

  const activeScheduleItems = (
    activeDay === 1 ? editionConfig.schedule.day1 : editionConfig.schedule.day2
  ).filter((item) => item.enabled);

  return (
    <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Banner de Ubicación y Resumen */}
      <div className="bg-white rounded-3xl p-6 sm:p-10 border border-stone-200/60 shadow-sm relative overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-center">
          <div className="lg:col-span-2 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100/80 text-emerald-900">
                {editionStatusBadge}
              </span>
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-amber-100/80 text-amber-900">
                {nextEditionDateLabel}
              </span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-serif font-bold text-stone-800">
              Finca Los Coipos – Chascomús
            </h2>
            <p className="text-stone-600 text-sm sm:text-base leading-relaxed">
              Un entorno natural, contenido y silencioso de 11 hectáreas con salida privada a la laguna. Un regalo para frenar, dejar de hacer y empezar a sentir.
            </p>

            {/* Detalles rápidos de las instalaciones */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              <div className="bg-stone-50 border border-stone-200/50 p-3 rounded-2xl">
                <span className="block text-xs font-bold text-stone-800">11 Hectáreas</span>
                <span className="text-[11px] text-stone-500">Pura naturaleza</span>
              </div>
              <div className="bg-stone-50 border border-stone-200/50 p-3 rounded-2xl">
                <span className="block text-xs font-bold text-stone-800">Laguna Privada</span>
                <span className="text-[11px] text-stone-500">Salida exclusiva</span>
              </div>
              <div className="bg-stone-50 border border-stone-200/50 p-3 rounded-2xl">
                <span className="block text-xs font-bold text-stone-800">Pensión Completa</span>
                <span className="text-[11px] text-stone-500">Menú consciente</span>
              </div>
              <div className="bg-stone-50 border border-stone-200/50 p-3 rounded-2xl">
                <span className="block text-xs font-bold text-stone-800">Cupos Limitados</span>
                <span className="text-[11px] text-stone-500">Máximo {maxCapacity} personas</span>
              </div>
            </div>
          </div>

          {/* Acciones directas de la ubicación */}
          <div className="bg-stone-50 border border-stone-200/60 p-6 rounded-3xl flex flex-col space-y-3">
            <h4 className="font-serif font-bold text-stone-800 text-base">
              Galería & Consultas
            </h4>
            <p className="text-stone-500 text-xs leading-relaxed">
              Conoce el espacio en fotos y solicita tu cupón de reserva directa por WhatsApp.
            </p>
            <Link
              href={getGalleryUrl('retiro-despertar/chascomus-finca-los-coipos')}
              className="w-full py-3 bg-stone-800 hover:bg-stone-900 text-stone-50 rounded-2xl text-xs font-semibold text-center transition flex items-center justify-center gap-2"
            >
              <Camera className="w-4 h-4" /> Ver Galería de Fotos
            </Link>
            <a
              href={reservaWhatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3 bg-emerald-700 hover:bg-emerald-800 text-stone-50 rounded-2xl text-xs font-semibold text-center transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" /> Reservar mi Lugar
            </a>
          </div>
        </div>
      </div>

      {/* ¿Qué vamos a vivir? (Actividades Parametrizadas) */}
      <div>
        <h3 className="text-2xl font-serif font-bold text-stone-800 mb-6 text-center">
          ¿Qué vamos a vivir en Chascomús?
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {enabledActivities.map((act) => {
            const iconBoxClass =
              act.accentVariant === 'amber'
                ? 'bg-amber-100 text-amber-800'
                : 'bg-emerald-100 text-emerald-800';
            return (
              <div
                key={act.id}
                className="bg-white p-6 rounded-3xl border border-stone-200/60 shadow-sm space-y-3"
              >
                <div
                  className={`w-10 h-10 rounded-2xl ${iconBoxClass} flex items-center justify-center`}
                >
                  {ACTIVITY_ICON_RENDERERS[act.iconType]()}
                </div>
                <h4 className="font-bold text-stone-800 text-base">{act.title}</h4>
                <p className="text-stone-600 text-xs sm:text-sm leading-relaxed">
                  {act.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Banner / Acceso contextual para conocer al equipo */}
      <div className="bg-emerald-950/5 border border-emerald-800/15 rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-sm">
        <div className="space-y-1 text-center sm:text-left">
          <h4 className="text-xl sm:text-2xl font-serif font-bold text-stone-800">
            Conocé Nuestro Equipo
          </h4>
          <p className="text-stone-600 text-xs sm:text-sm max-w-xl">
            Te presentamos a {formattedTeamNames}: las facilitadoras de las actividades que sostienen este espacio de sanación.
          </p>
        </div>
        <button
          onClick={() => setIsTeamModalOpen(true)}
          className="px-6 py-3.5 bg-emerald-800 hover:bg-emerald-900 text-stone-50 rounded-2xl text-xs sm:text-sm font-semibold transition flex items-center gap-2 shrink-0 cursor-pointer shadow-md shadow-emerald-950/10"
        >
          <Users className="w-4 h-4" /> Conocer Facilitadoras
        </button>
      </div>

      {/* Carrusel de Fotos de Finca Los Coipos (Cloudinary tag: finca-los-coipos con experience-order) */}
      <ExperienceLocationCarousel
        tag="finca-los-coipos"
        title="Postales de Finca Los Coipos"
        subtitle="Un vistazo a los rincones, laguna y naturaleza de nuestra sede en Chascomús"
      />

      {/* Cómo llegar a Finca Los Coipos */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200/60 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          <div className="w-11 h-11 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0 mt-0.5">
            <MapPin className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <span className="text-xs font-semibold text-emerald-800 uppercase tracking-wider">
              Ubicación y Acceso
            </span>
            <h3 className="text-xl font-serif font-bold text-stone-800">
              Cómo llegar a Finca Los Coipos
            </h3>
            <p className="text-stone-600 text-xs sm:text-sm leading-relaxed max-w-2xl">
              Tomar Autovía 2 hasta el km 134.5 (Chascomús, Buenos Aires). La entrada se encuentra a solo 25 metros de la ruta, con ingreso directo desde Ruta 2.
            </p>
          </div>
        </div>
        <a
          href="https://www.google.com/maps/place/FINCA+LOS+COIPOS/@-35.6872383,-57.9587255,17z/data=!4m6!3m5!1s0x95986b00246fef5d:0x1d00c91f49723b18!8m2!3d-35.6872383!4d-57.9587255!16s%2Fg%2F11z4ymqqx8?entry=ttu&g_ep=EgoyMDI2MDcxNC4wIKXMDSoASAFQAw%3D%3D"
          target="_blank"
          rel="noopener noreferrer"
          className="w-full sm:w-auto px-5 py-3 bg-stone-100 hover:bg-stone-200/80 text-stone-800 rounded-2xl text-xs sm:text-sm font-semibold transition flex items-center justify-center gap-2 shrink-0 border border-stone-200/70"
        >
          <MapPin className="w-4 h-4 text-emerald-800" />
          <span>Ver en Google Maps</span>
        </a>
      </div>

      {/* Cronograma / Programa del Retiro Parametrizado */}
      <div className="bg-white rounded-3xl p-6 sm:p-10 border border-stone-200/60 shadow-sm">
        <div className="space-y-4 mb-6 border-b border-stone-100 pb-5">
          <div>
            <span className="text-xs font-semibold text-emerald-800 uppercase tracking-wider">
              Paso a paso
            </span>
            <h3 className="text-2xl font-serif font-bold text-stone-800">
              Programa del Retiro
            </h3>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setActiveDay(1)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                activeDay === 1
                  ? 'bg-emerald-800 text-stone-50 shadow-sm'
                  : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
              }`}
            >
              Día 1 (Sábado)
            </button>
            <button
              onClick={() => setActiveDay(2)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                activeDay === 2
                  ? 'bg-emerald-800 text-stone-50 shadow-sm'
                  : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
              }`}
            >
              Día 2 (Domingo)
            </button>
          </div>
        </div>

        <div className="divide-y divide-stone-100">
          {activeScheduleItems.map((row) => {
            const styles = SCHEDULE_ROW_STYLES[row.variant || 'default'];
            return (
              <div key={row.id} className={styles.containerClass}>
                <span className={styles.timeClass}>{row.time}</span>
                <span className={styles.textClass}>{row.activity}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Inversión e Inclusiones con Botones Parametrizados de Cupones por WhatsApp */}
      <PromoCouponsSection embedded />

      {/* Términos y Condiciones Enlace a /terminos */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200/60 shadow-sm hover:shadow-md transition-shadow">
        <Link
          href="/terminos"
          className="w-full flex items-center justify-between font-serif font-bold text-stone-800 text-lg hover:text-emerald-800 transition-colors group"
        >
          <span className="flex items-center gap-2.5">
            <FileText className="w-5 h-5 text-emerald-800" />
            <span>Términos y Condiciones de Reserva</span>
          </span>
          <ChevronRight className="w-5 h-5 text-stone-400 group-hover:text-emerald-800 group-hover:translate-x-1 transition-all" />
        </Link>
      </div>

      {/* Modal Reutilizable con QuienesSomosCapsule montado via createPortal */}
      {isTeamModalOpen &&
        mounted &&
        createPortal(
          <div
            className="fixed inset-0 z-[99999] flex flex-col items-center justify-end sm:justify-center bg-stone-950/85 backdrop-blur-md animate-in fade-in duration-200"
            role="dialog"
            aria-modal="true"
            aria-label="Información del equipo y facilitadoras"
            onClick={(e) => {
              if (e.target === e.currentTarget) setIsTeamModalOpen(false);
            }}
          >
            <div
              className="relative w-full h-[92vh] sm:h-auto sm:max-h-[85vh] sm:max-w-4xl bg-stone-50 rounded-t-[32px] sm:rounded-3xl shadow-2xl border-t sm:border border-stone-200/80 flex flex-col overflow-hidden animate-in slide-in-from-bottom-8 duration-300"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header del Modal visible siempre en la parte superior */}
              <div className="bg-white border-b border-stone-200 px-4 py-3 sm:px-6 sm:py-4 flex items-center justify-between z-30 shrink-0 shadow-sm">
                <div className="flex items-center gap-2.5 min-w-0 pr-2">
                  <span className="p-2 rounded-full bg-emerald-100 text-emerald-800 shrink-0">
                    <Users className="w-4 h-4" />
                  </span>
                  <h3 className="font-serif font-bold text-stone-800 text-base sm:text-lg truncate">
                    Quiénes Somos • Equipo Despertar
                  </h3>
                </div>
                <button
                  onClick={() => setIsTeamModalOpen(false)}
                  className="px-3.5 py-2 bg-stone-100 hover:bg-stone-200 active:bg-stone-300 text-stone-800 rounded-full text-xs font-bold flex items-center gap-1.5 border border-stone-300 transition cursor-pointer shadow-sm shrink-0"
                  aria-label="Cerrar modal"
                >
                  <span>Cerrar</span>
                  <X className="w-4 h-4 text-stone-900" />
                </button>
              </div>

              {/* Contenido del Modal con scroll independiente */}
              <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-8 space-y-6">
                <QuienesSomosCapsule memberIds={enabledTeamIds} />
                {/* Botón inferior para cerrar cómodamente */}
                <div className="pt-6 pb-8 border-t border-stone-200 text-center">
                  <button
                    onClick={() => setIsTeamModalOpen(false)}
                    className="px-6 py-3 bg-stone-800 hover:bg-stone-900 text-white rounded-full text-xs sm:text-sm font-semibold transition cursor-pointer shadow-md"
                  >
                    Cerrar y Volver a la Experiencia
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
