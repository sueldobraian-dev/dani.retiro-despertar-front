import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import RedesHubContent, { buildTrackedUrl } from '../RedesHubContent';

vi.mock('next/image', () => ({
  default: ({ alt, src, fill, priority, sizes, ...props }: any) => (
    <img alt={alt} src={src} {...props} />
  ),
}));

describe('RedesHubContent Component', () => {
  beforeEach(() => {
    Object.assign(navigator, {
      clipboard: {
        writeText: vi.fn().mockResolvedValue(undefined),
      },
    });
  });

  it('renders all 6 official links across the 3 ventures with exact target URLs and external attributes', () => {
    render(<RedesHubContent />);

    const circuloManosImg = screen.getByRole('img', {
      name: /Círculo de manos Retiro Despertar/i,
    });
    expect(circuloManosImg).toHaveAttribute('src', '/images/experience/circulo_infinito.jpg');

    const logoDespiertaImg = screen.getByRole('img', {
      name: /Logo Despierta Indumentaria Holística/i,
    });
    expect(logoDespiertaImg).toHaveAttribute('src', '/images/indumentaria/logo-despierta.jpg');

    const sitioLink = screen.getByRole('link', {
      name: /Web Oficial Retiro Despertar/i,
    });
    expect(sitioLink).toHaveAttribute('href', 'https://retiro-despertar.vercel.app/#inicio');
    expect(sitioLink).not.toHaveAttribute('target', '_blank');

    const catalogoLink = screen.getByRole('link', {
      name: /Despierta Indumentaria Holística/i,
    });
    expect(catalogoLink).toHaveAttribute(
      'href',
      'https://retiro-despertar.vercel.app/despierta-indumentaria-holistica'
    );
    expect(catalogoLink).not.toHaveAttribute('target', '_blank');

    const igRetirosLink = screen.getByRole('link', {
      name: /Despertar Retiro @despertar\.retiroholistico/i,
    });
    expect(igRetirosLink).toHaveAttribute(
      'href',
      'https://www.instagram.com/despertar.retiroholistico'
    );
    expect(igRetirosLink).toHaveAttribute('target', '_blank');
    expect(igRetirosLink).toHaveAttribute('rel', 'noopener noreferrer');

    const igRopaLink = screen.getByRole('link', {
      name: /Despierta Indumentaria @despierta\.ropa/i,
    });
    expect(igRopaLink).toHaveAttribute('href', 'https://www.instagram.com/despierta.ropa');
    expect(igRopaLink).toHaveAttribute('target', '_blank');
    expect(igRopaLink).toHaveAttribute('rel', 'noopener noreferrer');

    const acWebLink = screen.getByRole('link', {
      name: /Web Mayorista ACinturones/i,
    });
    expect(acWebLink).toHaveAttribute('href', 'https://ac-cinturones.vercel.app/');
    expect(acWebLink).toHaveAttribute('target', '_blank');
    expect(acWebLink).toHaveAttribute('rel', 'noopener noreferrer');

    const acIgLink = screen.getByRole('link', {
      name: /ACinturones @ac\.cinturonesarg/i,
    });
    expect(acIgLink).toHaveAttribute('href', 'https://www.instagram.com/ac.cinturonesarg');
    expect(acIgLink).toHaveAttribute('target', '_blank');
    expect(acIgLink).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('renders mobile rows with icon-only Instagram on the left and Website with badge, name and description on the right, expanding vertically on desktop', () => {
    render(<RedesHubContent />);

    const nav = screen.getByRole('navigation', { name: /Enlaces oficiales de Retiro Despertar/i });
    const mobileColumnsHeader = nav.firstElementChild as HTMLElement;
    expect(mobileColumnsHeader.className).toContain('md:hidden');
    expect(within(mobileColumnsHeader).getByText('Instagram')).toBeInTheDocument();
    expect(within(mobileColumnsHeader).getByText('Sitio oficial')).toBeInTheDocument();

    const ventureCases = [
      {
        regionName: 'Retiro Despertar',
        igPattern: /@despertar\.retiroholistico/i,
        webPattern: /Web Oficial Retiro Despertar/i,
        badgeText: 'Web Oficial',
      },
      {
        regionName: 'Despierta Indumentaria Holística',
        igPattern: /@despierta\.ropa/i,
        webPattern: /Catálogo Despierta Indumentaria Holística/i,
        badgeText: 'Catálogo',
      },
      {
        regionName: 'ACinturones',
        igPattern: /@ac\.cinturonesarg/i,
        webPattern: /Web Mayorista ACinturones/i,
        badgeText: 'Web Mayorista',
      },
    ];

    for (const venture of ventureCases) {
      const section = screen.getByRole('region', { name: venture.regionName });
      expect(section.className).toContain('flex');
      expect(section.className).toContain('items-center');
      expect(section.className).toContain('md:items-stretch');
      expect(section.className).toContain('md:flex-col');

      const links = within(section).getAllByRole('link');
      expect(links).toHaveLength(2);

      const igLink = within(section).getByRole('link', { name: venture.igPattern });
      const webLink = within(section).getByRole('link', { name: venture.webPattern });

      expect(igLink.className).toContain('order-1');
      expect(igLink.className).toContain('md:order-2');
      expect(igLink.className).toContain('aspect-square');
      expect(igLink.className).toContain('w-16');
      expect(igLink.className).toContain('h-16');
      expect(igLink.className).toContain('md:aspect-auto');
      expect(igLink.querySelector('span.md\\:hidden')).toBeNull();
      const igDesktopDetails = igLink.querySelector('.sr-only.md\\:not-sr-only');
      expect(igDesktopDetails).not.toBeNull();

      expect(webLink.className).toContain('order-2');
      expect(webLink.className).toContain('md:order-1');
      expect(webLink.className).toContain('flex-1');
      expect(webLink.querySelector('.hidden.md\\:block')).not.toBeNull();

      const webBadge = within(webLink).getByText(venture.badgeText);
      const webHeading = within(webLink).getByRole('heading', { level: 2 });
      const webDescription = webLink.querySelector('p');
      expect(webDescription).not.toBeNull();
      expect(webBadge.closest('.sr-only')).toBeNull();
      expect(webHeading.closest('.sr-only')).toBeNull();
      expect(webDescription!.closest('.sr-only')).toBeNull();
    }
  });

  it('copies the official /redes link when clicking the share icon button and does not expose internal QR tools', async () => {
    render(<RedesHubContent />);

    expect(
      screen.queryByRole('button', { name: /Panfletos \/ Banners/i })
    ).not.toBeInTheDocument();

    const shareBtn = screen.getByRole('button', {
      name: /Compartir enlace/i,
    });
    fireEvent.click(shareBtn);

    await waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
        'https://retiro-despertar.vercel.app/redes'
      );
    });
  });

  it('propagates UTM parameters to internal links while keeping external links untouched', () => {
    expect(
      buildTrackedUrl(
        'https://retiro-despertar.vercel.app/#inicio',
        false,
        'utm_source=panfleto&utm_medium=qr'
      )
    ).toBe('https://retiro-despertar.vercel.app/?utm_source=panfleto&utm_medium=qr#inicio');

    expect(
      buildTrackedUrl(
        'https://retiro-despertar.vercel.app/despierta-indumentaria-holistica',
        false,
        'utm_source=panfleto&utm_medium=qr'
      )
    ).toBe(
      'https://retiro-despertar.vercel.app/despierta-indumentaria-holistica?utm_source=panfleto&utm_medium=qr'
    );

    expect(
      buildTrackedUrl(
        'https://www.instagram.com/despierta.ropa',
        true,
        'utm_source=panfleto&utm_medium=qr'
      )
    ).toBe('https://www.instagram.com/despierta.ropa');

    expect(
      buildTrackedUrl(
        'https://ac-cinturones.vercel.app/',
        true,
        'utm_source=panfleto&utm_medium=qr'
      )
    ).toBe('https://ac-cinturones.vercel.app/');
  });
});
