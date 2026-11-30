import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import {
  useLocationNextRetreat,
  matchesLocationCriteria,
  resolveRetreatDisplayState,
  formatUnconfirmedMonthLabel,
  formatShortRetreatDate,
} from '../useLocationNextRetreat';

const mockOrder = vi.fn();

vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        gte: vi.fn(() => ({
          order: mockOrder,
        })),
      })),
    })),
  },
}));

describe('useLocationNextRetreat Hook & Helpers', () => {
  beforeEach(() => {
    mockOrder.mockReset();
  });

  it('matches retreats for Chascomús, Mar del Plata, Minahasa and future locations by slug or keywords', () => {
    const mdpRetreat = {
      title: 'REnacer, de niña a mujer',
      locations: {
        name: 'Acanti Surf Ranch',
        address: 'Acantilados, Mar del Plata',
        gallery_url: '#retiro-despertar/mar-del-plata-acantilados',
      },
    };

    expect(
      matchesLocationCriteria(mdpRetreat, {
        slug: 'retiro-despertar/mar-del-plata-acantilados',
        keywords: ['mar del plata', 'acantilados'],
      })
    ).toBe(true);

    expect(
      matchesLocationCriteria(mdpRetreat, {
        slug: 'retiro-despertar/tigre-delta-minahasa',
        keywords: ['minahasa', 'tigre'],
      })
    ).toBe(false);

    const futureCordobaRetreat = {
      title: 'Retiro en las Sierras',
      locations: {
        name: 'Posada del Valle',
        address: 'Villa General Belgrano, Córdoba',
        gallery_url: '#retiro-despertar/cordoba-sierras',
      },
    };

    expect(
      matchesLocationCriteria(futureCordobaRetreat, {
        slug: 'retiro-despertar/cordoba-sierras',
        keywords: ['córdoba', 'sierras'],
      })
    ).toBe(true);
  });

  it('resolves display states for confirmed, unconfirmed (with or without status_text) and empty retreats', () => {
    const emptyState = resolveRetreatDisplayState(null, 9);
    expect(emptyState.hasRetreat).toBe(false);
    expect(emptyState.editionStatusBadge).toBe('Próxima Edición');
    expect(emptyState.dateLabel).toBe('Próxima fecha a confirmar');
    expect(emptyState.maxCapacity).toBe(9);

    const confirmedState = resolveRetreatDisplayState(
      {
        start_date: '2027-03-19',
        end_date: '2027-03-21',
        is_confirmed: true,
        status_text: null,
        max_capacity: 12,
      },
      9
    );
    expect(confirmedState.hasRetreat).toBe(true);
    expect(confirmedState.isConfirmed).toBe(true);
    expect(confirmedState.dateLabel).toBe('19 al 21 de Marzo de 2027');
    expect(confirmedState.shortDateLabel).toBe('19 al 21 de Marzo');
    expect(confirmedState.maxCapacity).toBe(12);

    const unconfirmedWithoutText = resolveRetreatDisplayState(
      {
        start_date: '2027-02-01',
        end_date: '2027-02-28',
        is_confirmed: false,
        status_text: null,
      },
      9
    );
    expect(unconfirmedWithoutText.isConfirmed).toBe(false);
    expect(unconfirmedWithoutText.editionStatusBadge).toBe('Próxima Edición • A Confirmar');
    expect(unconfirmedWithoutText.dateLabel).toBe('Febrero de 2027 (A confirmar)');

    expect(formatUnconfirmedMonthLabel('')).toBe('Próxima fecha a confirmar');
    expect(formatShortRetreatDate('2027-01-31', '2027-02-02')).toBe('31 Enero al 2 Febrero');
  });

  it('fetches and filters the next retreat for the requested location via hook', async () => {
    mockOrder.mockResolvedValueOnce({
      data: [
        {
          id: 'r-delta',
          title: 'Retiro Delta',
          start_date: '2027-04-10',
          end_date: '2027-04-11',
          is_confirmed: false,
          status_text: 'Abril 2027 (A confirmar)',
          max_capacity: 10,
          locations: {
            name: 'Complejo Minahasa',
            address: 'Tigre, Delta',
            gallery_url: '#retiro-despertar/tigre-delta-minahasa',
          },
        },
      ],
      error: null,
    });

    const { result } = renderHook(() =>
      useLocationNextRetreat({
        slug: 'retiro-despertar/tigre-delta-minahasa',
        keywords: ['minahasa', 'delta'],
      })
    );

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.hasRetreat).toBe(true);
    expect(result.current.isConfirmed).toBe(false);
    expect(result.current.dateLabel).toBe('Abril 2027 (A confirmar)');
    expect(result.current.maxCapacity).toBe(10);
  });
});
