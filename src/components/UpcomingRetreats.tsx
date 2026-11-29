'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Calendar, MapPin, Clock, Info, RefreshCw, AlertCircle, Users, Camera, Sparkles } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { getGalleryUrl, getExperienceUrl } from '@/lib/locationUrls';
import { getWhatsAppUrl } from '@/lib/whatsapp';

interface Location {
  id: string;
  name: string;
  address: string;
  maps_url: string;
  directions: string | null;
  gallery_url?: string | null;
}

interface Retreat {
  id: string;
  title: string;
  start_date: string;
  end_date: string;
  location_id: string;
  is_confirmed: boolean;
  status_text: string | null;
  max_capacity?: number | null;
  locations: Location | null;
}

function CountdownTimer({ targetDate }: { targetDate: string }) {
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const [hasEnded, setHasEnded] = useState(false);

  useEffect(() => {
    const calculateTime = () => {
      // Tomamos la fecha del retiro a las 09:00 AM
      const difference = +new Date(`${targetDate}T09:00:00`) - +new Date();

      if (difference <= 0) {
        setHasEnded(true);
        return;
      }

      setTimeLeft({
        days: Math.floor(difference / (1000 * 60 * 60 * 24)),
        hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((difference / 1000 / 60) % 60),
        seconds: Math.floor((difference / 1000) % 60),
      });
    };

    calculateTime();
    const interval = setInterval(calculateTime, 1000);

    return () => clearInterval(interval);
  }, [targetDate]);

  if (hasEnded) {
    return (
      <div className="mt-4 p-3 bg-emerald-50 text-emerald-800 rounded-2xl text-xs font-semibold">
        ¡La experiencia ya comenzó!
      </div>
    );
  }

  return (
    <div className="grid grid-cols-4 gap-2 sm:gap-4 text-center mt-4">
      <div className="bg-stone-100/80 border border-stone-200/40 p-2 sm:p-3 rounded-2xl">
        <span className="block text-lg sm:text-2xl font-serif font-bold text-stone-800">
          {timeLeft.days}
        </span>
        <span className="text-[10px] sm:text-xs text-stone-500 uppercase tracking-wider">
          Días
        </span>
      </div>
      <div className="bg-stone-100/80 border border-stone-200/40 p-2 sm:p-3 rounded-2xl">
        <span className="block text-lg sm:text-2xl font-serif font-bold text-stone-800">
          {timeLeft.hours}
        </span>
        <span className="text-[10px] sm:text-xs text-stone-500 uppercase tracking-wider">
          Horas
        </span>
      </div>
      <div className="bg-stone-100/80 border border-stone-200/40 p-2 sm:p-3 rounded-2xl">
        <span className="block text-lg sm:text-2xl font-serif font-bold text-stone-800">
          {timeLeft.minutes}
        </span>
        <span className="text-[10px] sm:text-xs text-stone-500 uppercase tracking-wider">
          Min
        </span>
      </div>
      <div className="bg-stone-100/80 border border-stone-200/40 p-2 sm:p-3 rounded-2xl">
        <span className="block text-lg sm:text-2xl font-serif font-bold text-stone-800">
          {timeLeft.seconds}
        </span>
        <span className="text-[10px] sm:text-xs text-stone-500 uppercase tracking-wider">
          Seg
        </span>
      </div>
    </div>
  );
}

export default function UpcomingRetreats() {
  const [retreats, setRetreats] = useState<Retreat[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<boolean>(false);

  const fetchRetreats = useCallback(async () => {
    setLoading(true);
    setError(false);

    try {
      // Formato YYYY-MM-DD local
      const today = new Date().toISOString().split('T')[0];

      const { data, error: supabaseError } = await supabase
        .from('retreats')
        .select('*, locations(*)')
        .gte('end_date', today)
        .order('start_date', { ascending: true });

      if (supabaseError) {
        console.error('Error fetching retreats from Supabase:', supabaseError);
        setError(true);
      } else if (data) {
        setRetreats(data as Retreat[]);
      }
    } catch (err) {
      console.error('Unexpected error fetching retreats:', err);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRetreats();
  }, [fetchRetreats]);

  const formatRetreatDate = (start: string, end: string) => {
    const startDate = new Date(`${start}T00:00:00`);
    const endDate = new Date(`${end}T00:00:00`);

    const startDay = startDate.getDate();
    const endDay = endDate.getDate();
    const month = startDate.toLocaleDateString('es-ES', { month: 'long' });
    const year = startDate.getFullYear();

    const capitalizedMonth = month.charAt(0).toUpperCase() + month.slice(1);

    if (startDate.getMonth() === endDate.getMonth()) {
      return `${startDay} al ${endDay} de ${capitalizedMonth} de ${year}`;
    }

    const endMonth = endDate.toLocaleDateString('es-ES', { month: 'long' });
    const capitalizedEndMonth = endMonth.charAt(0).toUpperCase() + endMonth.slice(1);
    return `${startDay} de ${capitalizedMonth} al ${endDay} de ${capitalizedEndMonth} de ${year}`;
  };

  const nextRetreat = retreats.find(r => r.is_confirmed) || null;
  const otherRetreats = nextRetreat ? retreats.filter(r => r.id !== nextRetreat.id) : retreats;

  return (
    <section id="proximos-retiros" className="py-16 bg-stone-50 border-y border-stone-200/30 min-h-[400px] flex items-center">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">

        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-emerald-800 font-semibold tracking-wider uppercase text-sm">
            Fechas Programadas
          </span>
          <h2 className="text-3xl md:text-4xl font-serif text-stone-800 mt-2">
            Próximos Retiros
          </h2>
        </div>

        {/* Estado de Carga (Skeleton) */}
        {loading && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-pulse">
            <div className="lg:col-span-2 bg-white rounded-3xl h-80 border border-stone-200/40 p-8 flex flex-col justify-between">
              <div className="space-y-4">
                <div className="h-4 bg-stone-200 rounded w-1/4" />
                <div className="h-8 bg-stone-200 rounded w-3/4" />
                <div className="h-4 bg-stone-200 rounded w-1/2" />
              </div>
              <div className="h-16 bg-stone-200 rounded w-2/3" />
            </div>
            <div className="bg-white rounded-3xl h-80 border border-stone-200/40 p-8 flex flex-col justify-between">
              <div className="space-y-4">
                <div className="h-5 bg-stone-200 rounded w-1/2" />
                <div className="h-4 bg-stone-200 rounded w-5/6" />
                <div className="h-4 bg-stone-200 rounded w-4/6" />
              </div>
              <div className="h-10 bg-stone-200 rounded w-full" />
            </div>
          </div>
        )}

        {/* Estado de Error con Reintento */}
        {!loading && error && (
          <div className="max-w-md mx-auto bg-white border border-red-100 rounded-3xl shadow-lg p-8 text-center flex flex-col items-center">
            <div className="w-12 h-12 bg-red-50 text-red-700 rounded-full flex items-center justify-center mb-4">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-serif font-bold text-stone-800">
              No pudimos cargar las fechas
            </h3>
            <p className="text-stone-500 text-sm mt-2 leading-relaxed">
              Hubo un problema de conexión con el servidor. Por favor, reintenta cargar los próximos retiros.
            </p>
            <button
              onClick={fetchRetreats}
              className="mt-6 px-6 py-3 bg-emerald-800 hover:bg-emerald-900 text-white font-medium rounded-full transition-all duration-300 flex items-center gap-2 shadow-md shadow-emerald-950/10 active:scale-95 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Reintentar</span>
            </button>
          </div>
        )}

        {/* Estado Vacío (Sin Retiros Programados) */}
        {!loading && !error && retreats.length === 0 && (
          <div className="max-w-md mx-auto bg-white border border-stone-200/60 rounded-3xl shadow-sm p-8 text-center flex flex-col items-center">
            <div className="w-12 h-12 bg-emerald-50 text-emerald-800 rounded-full flex items-center justify-center mb-4">
              <Calendar className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-serif font-bold text-stone-800">
              Sin fechas disponibles
            </h3>
            <p className="text-stone-500 text-sm mt-2 leading-relaxed">
              No hay nuevos retiros programados por el momento. Próximamente confirmaremos nuevas fechas para compartir la experiencia.
            </p>
            <a
              href="#inscripcion"
              className="mt-6 px-6 py-2.5 bg-stone-100 hover:bg-stone-200/80 text-stone-700 font-semibold rounded-2xl text-xs transition duration-300 border border-stone-200/30"
            >
              Consultar por privado
            </a>
          </div>
        )}

        {/* Renderizado de Datos */}
        {!loading && !error && retreats.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

            {/* Próximo Retiro Destacado (Grande) o Empty State Activo */}
            {nextRetreat ? (
              <div className="lg:col-span-2 bg-white rounded-3xl border border-stone-200/50 shadow-md p-6 sm:p-8 md:p-10 flex flex-col justify-between relative overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="absolute -top-10 -right-10 w-40 h-40 bg-emerald-50 rounded-full blur-3xl opacity-60 pointer-events-none" />

                <div className="relative z-10">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-100">
                      <Clock className="w-3.5 h-3.5" /> Próxima Fecha
                    </span>
                    {/* Cantidad de personas proveniente de la tabla retreats (max_capacity) */}
                    {nextRetreat.max_capacity !== undefined && nextRetreat.max_capacity !== null && (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-900 border border-amber-200/60">
                        <Users className="w-3.5 h-3.5 text-amber-800" /> Cupos limitados a {nextRetreat.max_capacity} personas
                      </span>
                    )}
                  </div>

                  <h3 className="text-2xl sm:text-3xl font-serif text-stone-800 mt-4 font-bold">
                    {nextRetreat.title}
                  </h3>

                  <div className="mt-6 space-y-4 text-stone-600">
                    <div className="flex items-center gap-3">
                      <Calendar className="w-5 h-5 text-emerald-800 flex-shrink-0" />
                      <span className="text-sm sm:text-base font-medium text-stone-800">
                        {formatRetreatDate(nextRetreat.start_date, nextRetreat.end_date)}
                      </span>
                    </div>

                    <div className="flex items-start gap-3">
                      <MapPin className="w-5 h-5 text-emerald-800 flex-shrink-0 mt-0.5" />
                      <div className="flex flex-col gap-1">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                          <span className="text-sm sm:text-base text-stone-800 font-semibold">
                            {nextRetreat.locations?.name || 'Ubicación a confirmar'}
                          </span>
                          {nextRetreat.locations?.address && (
                            <span className="text-xs sm:text-sm text-stone-500">
                              ({nextRetreat.locations.address})
                            </span>
                          )}
                          <div className="flex items-center gap-2">
                            {nextRetreat.locations?.maps_url && (
                              <a
                                href={nextRetreat.locations.maps_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs text-emerald-700 hover:text-emerald-900 underline font-semibold transition"
                              >
                                (Ver en Google Maps)
                              </a>
                            )}
                          </div>
                        </div>
                        {nextRetreat.locations?.gallery_url && (
                          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-3 pt-3 max-w-lg">
                            <Link
                              href={getExperienceUrl(nextRetreat.locations.gallery_url)}
                              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-stone-50 text-xs sm:text-sm font-semibold transition-all duration-300 shadow-sm shadow-emerald-950/10 hover:shadow-md active:scale-95"
                            >
                              <Sparkles className="w-4 h-4 text-amber-300 flex-shrink-0" />
                              <span>Ver Experiencia</span>
                            </Link>

                            <Link
                              href={getGalleryUrl(nextRetreat.locations.gallery_url)}
                              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-emerald-50/80 hover:bg-emerald-100 text-emerald-900 border border-emerald-200/80 text-xs sm:text-sm font-semibold transition-all duration-300 shadow-sm hover:shadow active:scale-95"
                            >
                              <Camera className="w-4 h-4 text-emerald-800 flex-shrink-0" />
                              <span>Ver Galería</span>
                            </Link>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-8 relative z-10 border-t border-stone-100 pt-6">
                  <span className="block text-xs font-bold text-stone-400 uppercase tracking-wider">
                    La experiencia comienza en:
                  </span>
                  <CountdownTimer targetDate={nextRetreat.start_date} />
                </div>
              </div>
            ) : (
              <div className="lg:col-span-2 bg-white rounded-3xl border border-stone-200/50 shadow-md p-6 sm:p-8 md:p-10 flex flex-col justify-between relative overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="absolute -top-10 -right-10 w-44 h-44 bg-amber-50 rounded-full blur-3xl opacity-70 pointer-events-none" />
                <div className="absolute -bottom-10 -left-10 w-44 h-44 bg-emerald-50 rounded-full blur-3xl opacity-70 pointer-events-none" />

                <div className="relative z-10 space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-900 border border-amber-200/70">
                      <Sparkles className="w-3.5 h-3.5 text-amber-700" /> Nueva Edición en Preparación
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-100">
                      <Users className="w-3.5 h-3.5" /> Grupos reducidos y personalizados
                    </span>
                  </div>

                  <h3 className="text-2xl sm:text-3xl font-serif text-stone-800 font-bold leading-snug">
                    Estamos preparando nuestro próximo encuentro
                  </h3>

                  <p className="text-stone-600 text-sm sm:text-base leading-relaxed max-w-2xl">
                    Muy pronto confirmaremos el día exacto de la próxima edición. Mientras tanto, podés revisar las ediciones programadas en el <strong>Calendario de Retiros</strong> o sumarte a nuestra <strong>lista prioritaria</strong> para enterarte antes que nadie y asegurar tu beneficio de preventa.
                  </p>
                </div>

                <div className="relative z-10 mt-8 pt-6 border-t border-stone-100 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <a
                    href={getWhatsAppUrl('Hola! Quiero sumarme a la lista prioritaria para enterarme apenas confirmen la próxima fecha del Retiro Despertar.')}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-stone-50 text-xs sm:text-sm font-semibold transition-all duration-300 shadow-sm shadow-emerald-950/10 hover:shadow-md active:scale-95"
                  >
                    <Sparkles className="w-4 h-4 text-amber-300 flex-shrink-0" />
                    <span>Sumarme a la Lista Prioritaria</span>
                  </a>

                  <Link
                    href={getExperienceUrl()}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-stone-100 hover:bg-stone-200/80 text-stone-800 border border-stone-200/80 text-xs sm:text-sm font-semibold transition-all duration-300 active:scale-95"
                  >
                    <span>Conocer la Experiencia</span>
                  </Link>
                </div>
              </div>
            )}

            {/* Calendario de fechas programadas secundarias (Pequeñas) */}
            <div className="bg-white rounded-3xl border border-stone-200/50 shadow-md p-6 sm:p-8 flex flex-col justify-between animate-in fade-in slide-in-from-bottom-4 duration-500 delay-100">
              <div>
                <h3 className="text-lg font-serif font-bold text-stone-800 border-b border-stone-100 pb-4">
                  Calendario de Retiros
                </h3>

                <div className="mt-6 space-y-6">
                  {otherRetreats.length > 0 ? (
                    otherRetreats.map((retreat) => (
                      <div key={retreat.id} className="flex flex-col space-y-2 border-b border-stone-50 pb-4 last:border-0 last:pb-0">
                        <div className="flex items-start justify-between gap-3">
                          <h4 className="font-semibold text-stone-800 text-sm leading-snug">
                            {retreat.title}
                          </h4>
                          {!retreat.is_confirmed && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200/50 flex-shrink-0">
                              <Info className="w-3 h-3" /> Proximamente
                            </span>
                          )}
                        </div>

                        <div className="space-y-2 text-xs text-stone-500">
                          <div className="flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-stone-400 flex-shrink-0" />
                            <span>
                              {retreat.is_confirmed
                                ? formatRetreatDate(retreat.start_date, retreat.end_date)
                                : retreat.status_text || 'Próximamente confirmamos'}
                            </span>
                          </div>

                          <div className="flex items-start gap-2">
                            <MapPin className="w-4 h-4 text-stone-400 flex-shrink-0 mt-0.5" />
                            <div className="flex flex-col gap-0.5">
                              <div className="text-stone-700">
                                <span className="font-semibold">{retreat.locations?.name || 'A confirmar'}</span>
                                {retreat.locations?.address && <span className="text-stone-400"> ({retreat.locations.address})</span>}
                              </div>
                              <div className="flex flex-wrap items-center gap-2 mt-0.5">
                                {retreat.locations?.maps_url && (
                                  <a
                                    href={retreat.locations.maps_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-[10px] text-emerald-700 hover:text-emerald-900 underline font-semibold transition inline-block"
                                  >
                                    Ver mapa
                                  </a>
                                )}
                                {retreat.locations?.gallery_url && (
                                  <>
                                    <Link
                                      href={getExperienceUrl(retreat.locations.gallery_url)}
                                      className="text-[10px] text-emerald-700 hover:text-emerald-900 underline font-semibold transition flex items-center gap-0.5"
                                    >
                                      <Sparkles className="w-3 h-3" /> Ver Experiencia
                                    </Link>
                                    <Link
                                      href={getGalleryUrl(retreat.locations.gallery_url)}
                                      className="text-[10px] text-emerald-700 hover:text-emerald-900 underline font-semibold transition flex items-center gap-0.5"
                                    >
                                      <Camera className="w-3 h-3" /> Ver Galería
                                    </Link>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Cantidad de personas proveniente de la tabla retreats (max_capacity) */}
                          {retreat.max_capacity !== undefined && retreat.max_capacity !== null && (
                            <div className="flex items-center gap-1.5 text-[11px] text-amber-900 font-medium bg-amber-50/70 px-2.5 py-0.5 rounded-lg w-fit border border-amber-200/50 mt-1">
                              <Users className="w-3 h-3 text-amber-800" />
                              <span>Cupos limitados a {retreat.max_capacity} personas</span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-stone-500">No hay otras fechas programadas en este momento.</p>
                  )}
                </div>
              </div>

              <div className="mt-8 pt-4 border-t border-stone-100">
                <a
                  href={getWhatsAppUrl('Hola! Quisiera consultar por próximas fechas y disponibilidad para el Retiro Despertar.')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block w-full py-3 text-center bg-stone-100 hover:bg-stone-200/80 text-stone-700 hover:text-stone-900 font-semibold rounded-2xl text-xs transition duration-300 border border-stone-200/30"
                >
                  Consultar por otras fechas
                </a>
              </div>
            </div>

          </div>
        )}

      </div>
    </section>
  );
}
