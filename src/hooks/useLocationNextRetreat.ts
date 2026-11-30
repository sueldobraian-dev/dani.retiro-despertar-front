'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { extractLocationSlug } from '@/lib/locationUrls';
import { formatRetreatDate } from '@/components/UpcomingRetreats';

export interface LocationMatchCriteria {
  slug: string;
  keywords?: string[];
  defaultMaxCapacity?: number | null;
}

export interface LocationNextRetreatState {
  loading: boolean;
  hasRetreat: boolean;
  isConfirmed: boolean;
  editionStatusBadge: string;
  dateLabel: string;
  shortDateLabel: string;
  maxCapacity: number | null;
  retreat: any | null;
}

export function formatUnconfirmedMonthLabel(startDateStr?: string | null): string {
  if (!startDateStr) return 'Próxima fecha a confirmar';
  const startDate = new Date(`${startDateStr}T00:00:00`);
  if (Number.isNaN(startDate.getTime())) {
    return 'Próxima fecha a confirmar';
  }
  const month = startDate.toLocaleDateString('es-ES', { month: 'long' });
  const capitalizedMonth = month.charAt(0).toUpperCase() + month.slice(1);
  const year = startDate.getFullYear();
  return `${capitalizedMonth} de ${year} (A confirmar)`;
}

export function formatShortRetreatDate(start: string, end: string): string {
  const startDate = new Date(`${start}T00:00:00`);
  const endDate = new Date(`${end}T00:00:00`);
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
    return 'Próxima fecha a confirmar';
  }

  const startDay = startDate.getDate();
  const endDay = endDate.getDate();
  const month = startDate.toLocaleDateString('es-ES', { month: 'long' });
  const capitalizedMonth = month.charAt(0).toUpperCase() + month.slice(1);

  if (startDate.getMonth() === endDate.getMonth()) {
    return `${startDay} al ${endDay} de ${capitalizedMonth}`;
  }

  const endMonth = endDate.toLocaleDateString('es-ES', { month: 'long' });
  const capitalizedEndMonth = endMonth.charAt(0).toUpperCase() + endMonth.slice(1);
  return `${startDay} ${capitalizedMonth} al ${endDay} ${capitalizedEndMonth}`;
}

export function matchesLocationCriteria(
  retreat: any,
  criteria: LocationMatchCriteria
): boolean {
  const normalizedTargetSlug = extractLocationSlug(criteria.slug).toLowerCase();
  const retreatSlug = retreat?.locations?.gallery_url
    ? extractLocationSlug(retreat.locations.gallery_url).toLowerCase()
    : '';

  if (
    retreatSlug &&
    (retreatSlug === normalizedTargetSlug ||
      retreatSlug.includes(normalizedTargetSlug) ||
      normalizedTargetSlug.includes(retreatSlug))
  ) {
    return true;
  }

  const haystack = [
    retreat?.locations?.gallery_url || '',
    retreat?.locations?.name || '',
    retreat?.locations?.address || '',
    retreat?.title || '',
  ]
    .join(' ')
    .toLowerCase();

  const keywords = criteria.keywords || [];
  return keywords.some((kw) => haystack.includes(kw.toLowerCase()));
}

export function resolveRetreatDisplayState(
  targetRetreat: any | null,
  defaultMaxCapacity: number | null = null
): Omit<LocationNextRetreatState, 'loading'> {
  if (!targetRetreat) {
    return {
      hasRetreat: false,
      isConfirmed: false,
      editionStatusBadge: 'Próxima Edición',
      dateLabel: 'Próxima fecha a confirmar',
      shortDateLabel: 'Fecha a confirmar',
      maxCapacity: defaultMaxCapacity,
      retreat: null,
    };
  }

  const resolvedCapacity =
    typeof targetRetreat.max_capacity === 'number' && targetRetreat.max_capacity > 0
      ? targetRetreat.max_capacity
      : defaultMaxCapacity;

  if (targetRetreat.is_confirmed) {
    return {
      hasRetreat: true,
      isConfirmed: true,
      editionStatusBadge: 'Próxima Edición',
      dateLabel: formatRetreatDate(targetRetreat.start_date, targetRetreat.end_date),
      shortDateLabel: formatShortRetreatDate(targetRetreat.start_date, targetRetreat.end_date),
      maxCapacity: resolvedCapacity,
      retreat: targetRetreat,
    };
  }

  const unconfirmedLabel =
    targetRetreat.status_text?.trim() ||
    formatUnconfirmedMonthLabel(targetRetreat.start_date);

  return {
    hasRetreat: true,
    isConfirmed: false,
    editionStatusBadge: 'Próxima Edición • A Confirmar',
    dateLabel: unconfirmedLabel,
    shortDateLabel: unconfirmedLabel,
    maxCapacity: resolvedCapacity,
    retreat: targetRetreat,
  };
}

/**
 * Hook reutilizable para obtener la próxima edición de cualquier sede (Chascomús, Mar del Plata,
 * Minahasa o futuras ubicaciones) desde Supabase contemplando:
 * 1. Fecha confirmada (`is_confirmed: true`)
 * 2. Mes programado sin días confirmados (`is_confirmed: false`, con o sin `status_text`)
 * 3. Ausencia de próximos retiros para esa sede
 */
export function useLocationNextRetreat(
  criteria: LocationMatchCriteria
): LocationNextRetreatState {
  const defaultCap = criteria.defaultMaxCapacity ?? null;
  const [state, setState] = useState<LocationNextRetreatState>(() => ({
    loading: true,
    ...resolveRetreatDisplayState(null, defaultCap),
  }));

  const keywordsKey = (criteria.keywords || []).join('|');

  useEffect(() => {
    let isSubscribed = true;

    const fetchLocationRetreat = async () => {
      try {
        const today = new Date().toISOString().split('T')[0];
        const { data, error } = await supabase
          .from('retreats')
          .select('*, locations(*)')
          .gte('end_date', today)
          .order('start_date', { ascending: true });

        if (!isSubscribed) return;

        if (error || !Array.isArray(data)) {
          setState((prev) => ({ ...prev, loading: false }));
          return;
        }

        const matchedRetreats = data.filter((r) => matchesLocationCriteria(r, criteria));
        const targetRetreat = matchedRetreats[0] || null;

        setState({
          loading: false,
          ...resolveRetreatDisplayState(targetRetreat, defaultCap),
        });
      } catch (err) {
        console.error(`Error fetching retreat for location ${criteria.slug}:`, err);
        if (isSubscribed) {
          setState((prev) => ({ ...prev, loading: false }));
        }
      }
    };

    fetchLocationRetreat();

    return () => {
      isSubscribed = false;
    };
  }, [criteria.slug, keywordsKey, defaultCap]);

  return state;
}
