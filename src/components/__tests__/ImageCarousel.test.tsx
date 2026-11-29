import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import ImageCarousel from '../ImageCarousel';

// Mock next/image
vi.mock('next/image', () => {
  return {
    default: ({ src, alt, ...props }: any) => <img src={src} alt={alt} {...props} />,
  };
});

// Mock next/link
vi.mock('next/link', () => {
  return {
    default: ({ children, href, ...props }: any) => (
      <a href={href} {...props}>
        {children}
      </a>
    ),
  };
});

describe('ImageCarousel Component', () => {
  it('renders experience cards with links to respective gallery sections', () => {
    render(<ImageCarousel />);

    // Validar enlaces de las tarjetas
    const yogaCard = screen.getByText('Espacio de Meditación & Yoga').closest('a');
    expect(yogaCard).toHaveAttribute('href', '/galeria#actividades');

    const comidaCard = screen.getByText('Nutrición consciente y saludable').closest('a');
    expect(comidaCard).toHaveAttribute('href', '/galeria#gastronomia');

    const fogonCard = screen.getByText('Círculo de fuego y sanación grupal').closest('a');
    expect(fogonCard).toHaveAttribute('href', '/galeria#retiro-despertar/tigre-delta-minahasa');

    const deltaCard = screen.getByText('Entorno natural único y de desconexión').closest('a');
    expect(deltaCard).toHaveAttribute('href', '/galeria#retiro-despertar/chascomus-finca-los-coipos');

    // Debe tener el enlace a /experiencia
    const experienceBtn = screen.getByRole('link', { name: /Ver más sobre la experiencia/i });
    expect(experienceBtn).toHaveAttribute('href', '/experiencia');

    // Validar las tarjetas de acceso directo a las cápsulas de /experiencia
    const quienesSomosCapsule = screen.getByText('Quiénes Somos').closest('a');
    expect(quienesSomosCapsule).toHaveAttribute('href', '/experiencia#quienes-somos');

    const chascomusCapsule = screen.getByText('Finca Los Coipos (Chascomús)').closest('a');
    expect(chascomusCapsule).toHaveAttribute(
      'href',
      '/experiencia#retiro-despertar/chascomus-finca-los-coipos'
    );

    const deltaCapsule = screen.getByText('Complejo Minahasa (Delta)').closest('a');
    expect(deltaCapsule).toHaveAttribute(
      'href',
      '/experiencia#retiro-despertar/tigre-delta-minahasa'
    );
  });

  it('renders the home team carousel with the 5 team photos in the exact requested order', () => {
    render(<ImageCarousel />);

    const teamCarousel = screen.getByTestId('home-team-carousel');
    const images = within(teamCarousel).getAllByRole('img');

    expect(images).toHaveLength(5);
    expect(images.map((img) => img.getAttribute('src'))).toEqual([
      '/images/team/organizer-dani.jpeg',
      '/images/team/facilitators-vero-nancy.jpeg',
      '/images/team/facilitator-caro.jpg',
      '/images/team/facilitator-vero.jpg',
      '/images/team/facilitator-nancy.jpg',
    ]);
  });
});
