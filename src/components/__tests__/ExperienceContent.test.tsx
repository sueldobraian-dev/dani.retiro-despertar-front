import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import ExperienceContent from '../ExperienceContent';

vi.mock('next/image', () => ({
  default: ({ src, alt, ...props }: any) => <img src={src} alt={alt} {...props} />,
}));

vi.mock('next/link', () => ({
  default: ({ children, href, ...props }: any) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        gte: vi.fn(() => ({
          order: vi.fn().mockResolvedValue({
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
          }),
        })),
      })),
    })),
  },
}));

vi.mock('@/components/experience/ExperienceLocationCarousel', () => ({
  default: () => <div data-testid="location-carousel">Carousel Mock</div>,
}));

describe('ExperienceContent Component', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders Quiénes Somos capsule with 4 separate team cards ordered Dani, Caro, Vero, Nancy by default', () => {
    render(<ExperienceContent />);

    expect(screen.getByText('Un Viaje al Centro del Alma')).toBeInTheDocument();

    const memberHeadings = screen.getAllByRole('heading', { level: 4 });
    expect(memberHeadings.map((h) => h.textContent)).toEqual(['Dani', 'Caro', 'Vero', 'Nancy']);

    expect(screen.getByText('Organizadora & Facilitadora')).toBeInTheDocument();
    expect(screen.getByText(/Profesora de Yoga/i)).toBeInTheDocument();

    const daniImg = screen.getByAltText('Organizadora y Facilitadora: Dani');
    expect(daniImg).toHaveAttribute('src', '/images/team/organizer-dani.jpeg');

    const caroImg = screen.getByAltText('Facilitadora: Caro (Carolina Basualdo)');
    expect(caroImg).toHaveAttribute('src', '/images/team/facilitator-caro.jpg');

    const veroImg = screen.getByAltText('Facilitadora: Vero (Verónica Laura Mora)');
    expect(veroImg).toHaveAttribute('src', '/images/team/facilitator-vero.jpg');

    const nancyImg = screen.getByAltText('Facilitadora: Nancy (Nancy Román)');
    expect(nancyImg).toHaveAttribute('src', '/images/team/facilitator-nancy.jpg');

    expect(screen.queryByText('Finca Los Coipos – Chascomús')).not.toBeInTheDocument();
  });

  it('switches to Chascomús capsule in tabs mode with pool activity, Day 2 aquatic schedule and team modal without Nancy', () => {
    render(<ExperienceContent />);

    const chascomusTab = screen.getByRole('button', { name: /Finca Los Coipos/i });
    fireEvent.click(chascomusTab);

    expect(screen.getByText('Finca Los Coipos – Chascomús')).toBeInTheDocument();
    expect(screen.getByText('Constelaciones con Caballos')).toBeInTheDocument();
    expect(screen.getByText('Pileta & Actividad Acuática')).toBeInTheDocument();
    expect(screen.queryByText('Reiki Grupal')).not.toBeInTheDocument();
    expect(screen.getByText('Cómo llegar a Finca Los Coipos')).toBeInTheDocument();
    expect(screen.getByText(/Quiero mi cupón de preventa/i)).toBeInTheDocument();

    // Validar Día 2 del programa (11:30 Actividad acuática)
    const day2Btn = screen.getByRole('button', { name: /Día 2 \(Domingo\)/i });
    fireEvent.click(day2Btn);
    expect(screen.getByText('Actividad acuática')).toBeInTheDocument();
    expect(screen.queryByText('Sesión de Reiki Grupal')).not.toBeInTheDocument();

    const termsLink = screen.getByText('Términos y Condiciones de Reserva').closest('a');
    expect(termsLink).toHaveAttribute('href', '/terminos');

    // Probar apertura del modal de facilitadoras (solo Dani y Vero en la edición de febrero)
    const teamBtn = screen.getByRole('button', { name: /Conocer Facilitadoras/i });
    fireEvent.click(teamBtn);

    expect(
      screen.getByRole('dialog', { name: /Información del equipo y facilitadoras/i })
    ).toBeInTheDocument();
    expect(screen.getByText('Quiénes Somos • Equipo Despertar')).toBeInTheDocument();
    expect(screen.getByText('Daniela Belén García Cabrera')).toBeInTheDocument();
    expect(screen.getByText('Verónica Laura Mora')).toBeInTheDocument();
    expect(screen.queryByText('Nancy Román')).not.toBeInTheDocument();
    expect(screen.queryByText('Carolina Basualdo')).not.toBeInTheDocument();

    // Cerrar modal
    const closeBtn = screen.getByRole('button', { name: /Cerrar modal/i });
    fireEvent.click(closeBtn);
    expect(
      screen.queryByRole('dialog', { name: /Información del equipo y facilitadoras/i })
    ).not.toBeInTheDocument();
  });

  it('switches to Tigre Delta capsule when tab is clicked in tabs mode', () => {
    render(<ExperienceContent navigationMode="tabs" />);

    const deltaTab = screen.getByRole('button', { name: /Complejo Minahasa/i });
    fireEvent.click(deltaTab);

    expect(screen.getByText('Complejo Minahasa – Tigre (Delta)')).toBeInTheDocument();
    expect(screen.getByText(/Próximamente estaremos anunciando/i)).toBeInTheDocument();
  });

  it('switches to Mar del Plata capsule and opens team modal showing only Caro and Dani', () => {
    render(<ExperienceContent navigationMode="tabs" />);

    const mdpTab = screen.getByRole('button', { name: /Acantilados \(Mar del Plata\)/i });
    fireEvent.click(mdpTab);

    expect(screen.getByRole('heading', { name: /REnacer, de niña a mujer/i })).toBeInTheDocument();
    expect(screen.getByText(/Comida Casera con Orientación Vegetariana/i)).toBeInTheDocument();

    const igLink = screen.getByRole('link', { name: /Ver @acanti\.surfranch/i });
    expect(igLink).toHaveAttribute('href', 'https://www.instagram.com/acanti.surfranch/');

    const teamBtn = screen.getByRole('button', { name: /Conocer Facilitadoras/i });
    fireEvent.click(teamBtn);

    expect(
      screen.getByRole('dialog', { name: /Información del equipo en Mar del Plata/i })
    ).toBeInTheDocument();
    expect(screen.getByText('Carolina Basualdo')).toBeInTheDocument();
    expect(screen.getByText('Dani')).toBeInTheDocument();
    expect(screen.queryByText('Verónica Laura Mora')).not.toBeInTheDocument();
    expect(screen.queryByText('Nancy Román')).not.toBeInTheDocument();
  });

  it('renders all capsules simultaneously in continuous-scroll mode and scrolls smoothly on tab click', () => {
    render(<ExperienceContent navigationMode="continuous-scroll" />);

    expect(screen.getByText('Verónica Laura Mora')).toBeInTheDocument();
    expect(screen.getByText('Nancy Román')).toBeInTheDocument();
    expect(screen.getByText('Finca Los Coipos – Chascomús')).toBeInTheDocument();
    expect(screen.getByText('Complejo Minahasa – Tigre (Delta)')).toBeInTheDocument();

    const scrollSpy = vi.spyOn(window.HTMLElement.prototype, 'scrollIntoView');
    const deltaTab = screen.getByRole('button', { name: /Complejo Minahasa/i });
    fireEvent.click(deltaTab);

    expect(scrollSpy).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
  });
});
