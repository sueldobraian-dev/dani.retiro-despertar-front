import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import ChascomusCapsule, {
  DEFAULT_CHASCOMUS_EDITION_CONFIG,
  ChascomusEditionConfig,
} from '../ChascomusCapsule';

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
  it('renders quick details including Pension Completa and February edition defaults (pool, aquatic activity, no Nancy)', () => {
    render(<ChascomusCapsule />);

    expect(screen.getByText('11 Hectáreas')).toBeInTheDocument();
    expect(screen.getByText('Laguna Privada')).toBeInTheDocument();
    expect(screen.getByText('Pensión Completa')).toBeInTheDocument();
    expect(screen.getByText('Cupos Limitados')).toBeInTheDocument();

    expect(screen.getByText('Pileta & Actividad Acuática')).toBeInTheDocument();
    expect(screen.queryByText('Reiki Grupal')).not.toBeInTheDocument();
    expect(screen.getByText(/Te presentamos a Daniela y Verónica/i)).toBeInTheDocument();

    const day2Btn = screen.getByRole('button', { name: /Día 2 \(Domingo\)/i });
    fireEvent.click(day2Btn);
    expect(screen.getByText('Actividad acuática')).toBeInTheDocument();
    expect(screen.queryByText('Sesión de Reiki Grupal')).not.toBeInTheDocument();
  });

  it('supports parameterized editionConfig to re-enable Reiki Grupal and Nancy from future database settings', () => {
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
});
