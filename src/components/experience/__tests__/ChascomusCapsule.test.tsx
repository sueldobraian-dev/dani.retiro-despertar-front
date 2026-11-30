import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import ChascomusCapsule, {
  DEFAULT_CHASCOMUS_EDITION_CONFIG,
  ChascomusEditionConfig,
} from '../ChascomusCapsule';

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

vi.mock('next/image', () => ({
  default: ({ src, alt, ...props }: any) => <img src={src} alt={alt} {...props} />,
}));

vi.mock('next/link', () => ({
  default: ({ children, href, ...props }: any) => <a href={href} {...props}>{children}</a>,
}));

vi.mock('../ExperienceLocationCarousel', () => ({
  default: () => <div data-testid="location-carousel">Carousel Mock</div>,
}));

describe('ChascomusCapsule Component', () => {
  beforeEach(() => {
    mockOrder.mockReset();
    mockOrder.mockResolvedValue({
      data: [
        {
          id: 'r-feb',
          title: 'Retiro Despertar - Edición Verano',
          start_date: '2027-02-13',
          end_date: '2027-02-14',
          is_confirmed: true,
          status_text: null,
          max_capacity: 9,
          locations: {
            id: 'loc-chascomus',
            name: 'Finca los Coipos',
            address: 'Chascomús, Buenos Aires',
            gallery_url: '#retiro-despertar/chascomus-finca-los-coipos',
          },
        },
      ],
      error: null,
    });
  });

  it('fetches and displays the upcoming Chascomús edition date from Supabase and renders February edition defaults', async () => {
    render(<ChascomusCapsule />);

    await waitFor(() => {
      expect(screen.getByText('13 al 14 de Febrero de 2027')).toBeInTheDocument();
    });

    expect(screen.getByText('11 Hectáreas')).toBeInTheDocument();
    expect(screen.getByText('Laguna Privada')).toBeInTheDocument();
    expect(screen.getByText('Pensión Completa')).toBeInTheDocument();
    expect(screen.getByText('Cupos Limitados')).toBeInTheDocument();
    expect(screen.getByText('Máximo 9 personas')).toBeInTheDocument();

    expect(screen.getByText('Pileta & Actividad Acuática')).toBeInTheDocument();
    expect(screen.queryByText('Reiki Grupal')).not.toBeInTheDocument();
    expect(screen.getByText(/Te presentamos a Daniela y Verónica/i)).toBeInTheDocument();

    const day2Btn = screen.getByRole('button', { name: /Día 2 \(Domingo\)/i });
    fireEvent.click(day2Btn);
    expect(screen.getByText('Actividad acuática')).toBeInTheDocument();
    expect(screen.queryByText('Sesión de Reiki Grupal')).not.toBeInTheDocument();
  });

  it('supports parameterized editionConfig to re-enable Reiki Grupal and Nancy from future database settings', async () => {
    const customConfig: ChascomusEditionConfig = {
      ...DEFAULT_CHASCOMUS_EDITION_CONFIG,
      activities: DEFAULT_CHASCOMUS_EDITION_CONFIG.activities.map((a) =>
        a.id === 'reiki-grupal'
          ? { ...a, enabled: true }
          : a.id === 'pileta-actividad-acuatica'
            ? { ...a, enabled: false }
            : a
      ),
      teamMembers: DEFAULT_CHASCOMUS_EDITION_CONFIG.teamMembers.map((m) =>
        m.id === 'nancy' ? { ...m, enabled: true } : m
      ),
      schedule: {
        ...DEFAULT_CHASCOMUS_EDITION_CONFIG.schedule,
        day2: DEFAULT_CHASCOMUS_EDITION_CONFIG.schedule.day2.map((s) =>
          s.id === 'd2-1130-reiki'
            ? { ...s, enabled: true }
            : s.id === 'd2-1130-acuatica'
              ? { ...s, enabled: false }
              : s
        ),
      },
    };

    render(<ChascomusCapsule editionConfig={customConfig} />);

    await waitFor(() => {
      expect(screen.getByText('13 al 14 de Febrero de 2027')).toBeInTheDocument();
    });

    expect(screen.getByText('Reiki Grupal')).toBeInTheDocument();
    expect(screen.queryByText('Pileta & Actividad Acuática')).not.toBeInTheDocument();
    expect(
      screen.getByText(/Te presentamos a Daniela, Verónica y Nancy/i)
    ).toBeInTheDocument();

    const day2Btn = screen.getByRole('button', { name: /Día 2 \(Domingo\)/i });
    fireEvent.click(day2Btn);
    expect(screen.getByText('Sesión de Reiki Grupal')).toBeInTheDocument();
    expect(screen.queryByText('Actividad acuática')).not.toBeInTheDocument();
  });

  it('handles unconfirmed month retreats (with or without status_text) and empty upcoming retreats gracefully', async () => {
    // 1. Retiro no confirmado sin status_text -> muestra "Mes de Año (A confirmar)" en vez de días fijos
    mockOrder.mockResolvedValueOnce({
      data: [
        {
          id: 'r-unconfirmed',
          title: 'Retiro Despertar - Febrero',
          start_date: '2027-02-01',
          end_date: '2027-02-28',
          is_confirmed: false,
          status_text: null,
          max_capacity: 9,
          locations: {
            id: 'loc-chascomus',
            name: 'Finca los Coipos',
            address: 'Chascomús, Buenos Aires',
            gallery_url: '#retiro-despertar/chascomus-finca-los-coipos',
          },
        },
      ],
      error: null,
    });

    const { unmount } = render(<ChascomusCapsule />);

    await waitFor(() => {
      expect(screen.getByText('Próxima Edición • A Confirmar')).toBeInTheDocument();
      expect(screen.getByText('Febrero de 2027 (A confirmar)')).toBeInTheDocument();
    });

    unmount();

    // 2. Sin retiros próximos en la base de datos -> muestra "Próxima fecha a confirmar"
    mockOrder.mockResolvedValueOnce({
      data: [],
      error: null,
    });

    render(<ChascomusCapsule />);

    await waitFor(() => {
      expect(screen.getByText('Próxima Edición')).toBeInTheDocument();
      expect(screen.getByText('Próxima fecha a confirmar')).toBeInTheDocument();
    });
  });
});
