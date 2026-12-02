import React from 'react';
import { beforeEach, describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import DespiertaIndumentariaHolisticaPage from '../page';

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    back: vi.fn(),
    push: vi.fn(),
  }),
}));

vi.mock('next/image', () => ({
  default: ({ alt, src, fill, priority, sizes, ...props }: any) => (
    <img alt={alt} src={src} {...props} />
  ),
}));

vi.mock('next/link', () => ({
  default: ({ children, href, ...props }: any) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

describe('DespiertaIndumentariaHolisticaPage Component', () => {
  const expectShowingCount = (shown: number, total: number) => {
    const pattern = new RegExp(`Mostrando ${shown} de ${total} prendas disponibles`, 'i');
    expect(
      screen.getByText((_, element) => element?.tagName === 'P' && pattern.test(element.textContent || ''))
    ).toBeInTheDocument();
  };

  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders the brand heading, logo, non-online sale banner, and navigation links', () => {
    render(<DespiertaIndumentariaHolisticaPage />);

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: /Despierta indumentaria holística/i,
      })
    ).toBeInTheDocument();

    const logoImage = screen.getByRole('img', {
      name: /Logo Despierta indumentaria holística/i,
    });
    expect(logoImage).toHaveAttribute('src', '/images/indumentaria/logo-despierta.jpg');

    expect(screen.getByText(/Indumentaria Activewear & Boho/i)).toBeInTheDocument();
    expect(screen.getByText(/Sin pagos ni cobros online/i)).toBeInTheDocument();
    expect(screen.getByText(/Punto común/i)).toBeInTheDocument();
    expect(screen.getByText(/visita a domicilio/i)).toBeInTheDocument();

    expect(screen.getByRole('button', { name: /Volver al inicio/i })).toBeInTheDocument();
    const homeLink = screen.getByRole('link', { name: /Explorar Retiro Despertar/i });
    expect(homeLink).toHaveAttribute('href', '/');
  }, 15000);

  it('renders catalog products with Cloudinary URLs, Activewear line label, and visible brand badges', () => {
    render(<DespiertaIndumentariaHolisticaPage />);

    expectShowingCount(31, 31);
    const setHeading = screen.getByRole('heading', {
      level: 2,
      name: 'SET Top + Calza Larga 6116',
    });
    expect(setHeading).toBeInTheDocument();

    const setCard = setHeading.closest('article')!;
    expect(within(setCard).getByText('Activewear')).toBeInTheDocument();
    expect(within(setCard).queryByText(/^Yoga$/i)).not.toBeInTheDocument();
    expect(within(setCard).getByText(/^Despierta$/)).toBeInTheDocument();
    expect(within(setCard).queryByText(/LOLELOLE/i)).not.toBeInTheDocument();

    const klipsoCard = screen
      .getByRole('heading', { level: 2, name: 'Pantalón plisado con elástico' })
      .closest('article')!;
    expect(within(klipsoCard).getByText(/^K-Lipso$/)).toBeInTheDocument();

    const productImg = screen.getByRole('img', {
      name: /Despierta SET Top \+ Calza Larga 6116/i,
    });
    expect(productImg.getAttribute('src')).toMatch(
      /^https:\/\/res\.cloudinary\.com\/.+\/image\/upload\/f_auto,q_auto,w_600,c_limit\/lolelole-6116-choco-set-calza-larga-01$/
    );
    expect(screen.getByText(/\$\s86[.,]101/)).toBeInTheDocument();
  });

  it('filters catalog by search, line, and category and resets empty state cleanly', () => {
    render(<DespiertaIndumentariaHolisticaPage />);

    // Search and filters are collapsed by default so products remain visible
    expect(screen.queryByRole('searchbox', { name: /Buscar prendas/i })).not.toBeInTheDocument();

    const toggleButton = screen.getByRole('button', { name: /Buscar y filtrar/i });
    expect(toggleButton).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(toggleButton);
    expect(toggleButton).toHaveAttribute('aria-expanded', 'true');

    // Brand filter shows white-label Despierta (13) and never LOLELOLE
    const brandSelect = screen.getByLabelText(/Marca/i);
    expect(within(brandSelect).getByRole('option', { name: 'Despierta (13)' })).toBeInTheDocument();
    expect(within(brandSelect).queryByRole('option', { name: /LOLELOLE/i })).not.toBeInTheDocument();

    const searchInput = screen.getByRole('searchbox', { name: /Buscar prendas/i });
    fireEvent.change(searchInput, { target: { value: 'T0257' } });

    expectShowingCount(1, 31);
    expect(screen.getByText('Pantalón plisado con elástico')).toBeInTheDocument();

    // Combine with incompatible line -> empty state
    fireEvent.click(screen.getByRole('button', { name: /^Activewear$/i }));
    expect(screen.getByText(/No encontramos prendas con esos filtros/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Ver todo el catálogo/i }));
    expectShowingCount(31, 31);

    // Collapse filters panel again
    fireEvent.click(screen.getByRole('button', { name: /Ver 31 prendas/i }));
    expect(screen.queryByRole('searchbox', { name: /Buscar prendas/i })).not.toBeInTheDocument();
  }, 15000);

  it('opens product detail modal, adds item to bag, and builds WhatsApp dispatch URL with modality', () => {
    render(<DespiertaIndumentariaHolisticaPage />);

    // Open detail modal for SET 6116
    fireEvent.click(
      screen.getByRole('button', { name: /Ver fotos de SET Top \+ Calza Larga 6116/i })
    );
    const modal = screen.getByRole('dialog');
    expect(within(modal).getByText(/Sin compra ni cobro online/i)).toBeInTheDocument();

    // Add to bag from modal
    fireEvent.click(within(modal).getByRole('button', { name: /Agregar a mi lista/i }));

    // Open Cart drawer
    fireEvent.click(screen.getByRole('button', { name: /Mi lista \(1\)/i }));
    const drawer = screen.getByRole('dialog', { name: /Tu lista de consulta/i });
    expect(within(drawer).getByText('SET Top + Calza Larga 6116')).toBeInTheDocument();

    // Select "Visita a domicilio" and fill optional fields
    fireEvent.click(within(drawer).getByRole('button', { name: /Visita a domicilio/i }));
    fireEvent.change(within(drawer).getByLabelText(/Tu nombre/i), {
      target: { value: 'Camila' },
    });
    fireEvent.change(within(drawer).getByLabelText(/Zona \/ barrio/i), {
      target: { value: 'City Bell' },
    });

    const whatsappLink = within(drawer).getByRole('link', {
      name: /Enviar lista por WhatsApp/i,
    });
    const href = whatsappLink.getAttribute('href') || '';
    expect(href).toMatch(/^https:\/\/wa\.me\/\d+\?text=/);

    const decoded = decodeURIComponent(href.split('?text=')[1]);
    expect(decoded).toContain('Despierta');
    expect(decoded).not.toMatch(/lolelole/i);
    expect(decoded).toContain('Cód. 6116');
    expect(decoded).toContain('Visita a domicilio');
    expect(decoded).toContain('Nombre: Camila');
    expect(decoded).toContain('Zona / Comentarios: City Bell');
  }, 15000);

  it('opens product detail modal when clicking an added item in Prendas elegidas and keeps cart open on close', () => {
    render(<DespiertaIndumentariaHolisticaPage />);

    // Add item from card
    fireEvent.click(
      screen.getByRole('button', { name: /Agregar SET Top \+ Calza Larga 6116 a mi lista/i })
    );

    // Open cart drawer
    fireEvent.click(screen.getByRole('button', { name: /Mi lista \(1\)/i }));
    const drawer = screen.getByRole('dialog', { name: /Tu lista de consulta/i });
    expect(within(drawer).getByText('Prendas elegidas')).toBeInTheDocument();

    // Quantity/delete controls should not open the detail modal
    fireEvent.click(
      within(drawer).getByRole('button', { name: /Aumentar cantidad de SET Top \+ Calza Larga 6116/i })
    );
    expect(
      screen.queryByRole('dialog', { name: /SET Top \+ Calza Larga 6116/i })
    ).not.toBeInTheDocument();

    // Clicking the garment in "Prendas elegidas" opens ProductDetailModal
    fireEvent.click(
      within(drawer).getByRole('button', { name: /Despierta · Cód\. 6116/i })
    );

    const detailModal = screen.getByRole('dialog', { name: 'SET Top + Calza Larga 6116' });
    expect(within(detailModal).getByText('Despierta')).toBeInTheDocument();
    expect(within(detailModal).getByText('Activewear')).toBeInTheDocument();
    expect(within(detailModal).getByText(/Choco, L/i)).toBeInTheDocument();

    // Pressing Escape closes only the detail modal and leaves the cart drawer open
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(
      screen.queryByRole('dialog', { name: 'SET Top + Calza Larga 6116' })
    ).not.toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: /Tu lista de consulta/i })).toBeInTheDocument();
  }, 15000);

  it('cycles photos inline on the card carousel, opens modal on that exact photo, and toggles fullscreen zoom', () => {
    render(<DespiertaIndumentariaHolisticaPage />);

    const card = screen
      .getByRole('heading', { level: 2, name: 'SET Top + Calza Larga 6116' })
      .closest('article')!;

    expect(within(card).getByText('1 / 3')).toBeInTheDocument();

    // Advance inline carousel without opening modal
    fireEvent.click(
      within(card).getByRole('button', { name: /Foto siguiente de SET Top \+ Calza Larga 6116/i })
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(within(card).getByText('2 / 3')).toBeInTheDocument();

    const updatedCardImg = within(card).getByRole('img', {
      name: /Despierta SET Top \+ Calza Larga 6116/i,
    });
    expect(updatedCardImg.getAttribute('src')).toContain(
      'lolelole-6116-choco-set-calza-larga-02'
    );

    // Clicking the card image opens the detail modal on photo #2
    fireEvent.click(
      within(card).getByRole('button', { name: /Ver fotos de SET Top \+ Calza Larga 6116/i })
    );
    const modal = screen.getByRole('dialog');
    const zoomTrigger = within(modal).getByRole('button', {
      name: /Ampliar foto de SET Top \+ Calza Larga 6116/i,
    });
    const modalImg = within(zoomTrigger).getByRole('img', {
      name: /Despierta SET Top \+ Calza Larga 6116.*foto 2/i,
    });
    expect(modalImg.getAttribute('src')).toMatch(
      /w_1600,c_limit\/lolelole-6116-choco-set-calza-larga-02$/
    );

    // Open fullscreen zoom and close it
    fireEvent.click(within(modal).getByRole('button', { name: /Ampliar imagen/i }));
    const fullscreenDialog = screen.getByRole('dialog', {
      name: /Vista ampliada de SET Top \+ Calza Larga 6116/i,
    });
    expect(fullscreenDialog).toBeInTheDocument();

    fireEvent.click(within(fullscreenDialog).getByRole('button', { name: /Cerrar vista ampliada/i }));
    expect(
      screen.queryByRole('dialog', { name: /Vista ampliada de SET Top \+ Calza Larga 6116/i })
    ).not.toBeInTheDocument();
  }, 15000);
});
