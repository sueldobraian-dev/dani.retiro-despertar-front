import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import Header from '../Header';

let mockPathname = '/';

vi.mock('next/navigation', () => {
  return {
    usePathname: () => mockPathname,
  };
});

vi.mock('next/link', () => {
  return {
    default: ({ children, href, onClick, ...props }: any) => (
      <a href={href} onClick={onClick} {...props}>
        {children}
      </a>
    ),
  };
});

describe('Header Component', () => {
  beforeEach(() => {
    mockPathname = '/';
    document.body.style.overflow = '';
    vi.stubGlobal('dispatchEvent', vi.fn());
    const mockElement = {
      scrollIntoView: vi.fn(),
    };
    vi.spyOn(document, 'getElementById').mockReturnValue(mockElement as any);
  });

  it('renders clean desktop and mobile top bar without redundant Inicio or header social icons', () => {
    const { container } = render(<Header />);

    const headerEl = container.querySelector('header');
    expect(headerEl).not.toBeNull();

    const headerQueries = within(headerEl as HTMLElement);
    expect(headerQueries.getByText('Retiro Despertar')).toBeInTheDocument();
    expect(headerQueries.getByRole('link', { name: /La Experiencia/i })).toBeInTheDocument();
    expect(headerQueries.getByRole('link', { name: /Próximos Retiros/i })).toBeInTheDocument();
    expect(headerQueries.getByRole('button', { name: /Explorar/i })).toBeInTheDocument();
    expect(headerQueries.getByRole('link', { name: /Indumentaria/i })).toBeInTheDocument();
    expect(headerQueries.getByRole('button', { name: /Contactanos/i })).toBeInTheDocument();
    expect(headerQueries.getByRole('link', { name: 'Retiros' })).toBeInTheDocument();

    // No debe haber ítem redundante "Inicio" ni enlaces a redes sociales dentro de <header>
    expect(headerQueries.queryByRole('link', { name: /^Inicio$/i })).not.toBeInTheDocument();
    expect(headerQueries.queryByLabelText(/Instagram/i)).not.toBeInTheDocument();
    expect(headerQueries.queryByLabelText(/Facebook/i)).not.toBeInTheDocument();
  });

  it('toggles desktop Explorar popover and closes on Escape, outside click, or item selection', () => {
    render(<Header />);

    const exploreButton = screen.getByRole('button', { name: /Explorar/i });
    expect(exploreButton).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('menu', { name: /Opciones de Explorar/i })).not.toBeInTheDocument();

    // Abrir popover
    fireEvent.click(exploreButton);
    expect(exploreButton).toHaveAttribute('aria-expanded', 'true');

    const menu = screen.getByRole('menu', { name: /Opciones de Explorar/i });
    expect(within(menu).getByRole('menuitem', { name: /Galería/i })).toBeInTheDocument();
    expect(within(menu).getByRole('menuitem', { name: /Testimonios/i })).toBeInTheDocument();
    expect(within(menu).getByRole('menuitem', { name: /Beneficios/i })).toBeInTheDocument();

    // Cerrar con Escape
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('menu', { name: /Opciones de Explorar/i })).not.toBeInTheDocument();

    // Abrir y cerrar haciendo click fuera
    fireEvent.click(exploreButton);
    expect(screen.getByRole('menu', { name: /Opciones de Explorar/i })).toBeInTheDocument();
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole('menu', { name: /Opciones de Explorar/i })).not.toBeInTheDocument();

    // Abrir y cerrar al hacer click en una opción
    fireEvent.click(exploreButton);
    const galeriaItem = within(screen.getByRole('menu', { name: /Opciones de Explorar/i })).getByRole(
      'menuitem',
      { name: /Galería/i }
    );
    fireEvent.click(galeriaItem);
    expect(screen.queryByRole('menu', { name: /Opciones de Explorar/i })).not.toBeInTheDocument();
  });

  it('highlights featured desktop pills for La Experiencia and Indumentaria and highlights Explorar on subroutes', () => {
    const { rerender, container } = render(<Header />);

    const headerQueries = within(container.querySelector('header') as HTMLElement);
    const experienciaLink = headerQueries.getByRole('link', { name: /La Experiencia/i });
    const indumentariaLink = headerQueries.getByRole('link', { name: /Indumentaria/i });

    expect(experienciaLink).toHaveClass('bg-emerald-50/90');
    expect(experienciaLink).not.toHaveAttribute('aria-current');
    expect(indumentariaLink).toHaveClass('bg-amber-50/95');
    expect(indumentariaLink).not.toHaveAttribute('aria-current');

    mockPathname = '/experiencia';
    rerender(<Header />);
    expect(headerQueries.getByRole('link', { name: /La Experiencia/i })).toHaveClass('bg-emerald-800');
    expect(headerQueries.getByRole('link', { name: /La Experiencia/i })).toHaveAttribute(
      'aria-current',
      'page'
    );

    mockPathname = '/galeria';
    rerender(<Header />);
    expect(headerQueries.getByRole('button', { name: /Explorar/i })).toHaveClass('text-emerald-800');

    mockPathname = '/testimonios';
    rerender(<Header />);
    expect(headerQueries.getByRole('button', { name: /Explorar/i })).toHaveClass('text-emerald-800');

    mockPathname = '/despierta-indumentaria-holistica';
    rerender(<Header />);
    expect(headerQueries.getByRole('link', { name: /Indumentaria/i })).toHaveClass('bg-amber-700');
    expect(headerQueries.getByRole('link', { name: /Indumentaria/i })).toHaveAttribute(
      'aria-current',
      'page'
    );
  });

  it('dispatches open-whatsapp event when Contactanos button is clicked', () => {
    const dispatchMock = vi.fn();
    vi.stubGlobal('dispatchEvent', dispatchMock);

    render(<Header />);

    const contactanosButton = screen.getByRole('button', { name: /Contactanos/i });
    fireEvent.click(contactanosButton);

    expect(dispatchMock).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'open-whatsapp',
        detail: {
          message:
            'Hola! Quisiera ponerme en contacto para solicitar más información sobre el Retiro Despertar.',
        },
      })
    );
  });

  it('scrolls smoothly to anchor sections on Home and allows natural page navigation', () => {
    const scrollMock = vi.fn();
    vi.spyOn(document, 'getElementById').mockReturnValue({
      scrollIntoView: scrollMock,
    } as any);

    render(<Header />);

    const retirosLink = screen.getByRole('link', { name: /Próximos Retiros/i });
    fireEvent.click(retirosLink);

    expect(document.getElementById).toHaveBeenCalledWith('proximos-retiros');
    expect(scrollMock).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });

    scrollMock.mockClear();

    // Navegación a página dedicada desde Explorar
    fireEvent.click(screen.getByRole('button', { name: /Explorar/i }));
    const galeriaMenuItem = within(
      screen.getByRole('menu', { name: /Opciones de Explorar/i })
    ).getByRole('menuitem', { name: /Galería/i });
    fireEvent.click(galeriaMenuItem);

    // Navegación a tienda
    const shopLink = within(document.querySelector('header') as HTMLElement).getByRole('link', {
      name: /Indumentaria/i,
    });
    fireEvent.click(shopLink);

    expect(scrollMock).not.toHaveBeenCalled();
  });

  it('opens and closes mobile Bottom Sheet with body scroll lock and WhatsApp action', () => {
    const dispatchMock = vi.fn();
    vi.stubGlobal('dispatchEvent', dispatchMock);

    render(<Header />);

    const openMenuButton = screen.getByRole('button', { name: 'Abrir menú' });
    const sheet = screen.getByTestId('mobile-nav-sheet');
    const backdrop = screen.getByTestId('mobile-nav-backdrop');

    // Estado inicial cerrado
    expect(sheet).toHaveClass('translate-y-full');
    expect(sheet).toHaveAttribute('aria-hidden', 'true');
    expect(document.body.style.overflow).toBe('');

    // Abrir Bottom Sheet
    fireEvent.click(openMenuButton);
    expect(sheet).toHaveClass('translate-y-0');
    expect(sheet).toHaveAttribute('aria-hidden', 'false');
    expect(document.body.style.overflow).toBe('hidden');

    // Contenido del Bottom Sheet: Destacados (La Experiencia e Indumentaria) y Explorar (4 secundarios)
    const sheetQueries = within(sheet);
    const featuredSection = sheetQueries.getByRole('region', { name: 'Destacados' });
    const exploreSection = sheetQueries.getByRole('region', { name: 'Explorar' });

    expect(
      within(featuredSection).getByRole('link', { name: /La Experiencia/i })
    ).toBeInTheDocument();
    expect(within(featuredSection).getByText('El Retiro')).toBeInTheDocument();
    expect(
      within(featuredSection).getByRole('link', { name: /Indumentaria/i })
    ).toBeInTheDocument();
    expect(within(featuredSection).getByText('Tienda')).toBeInTheDocument();

    expect(
      within(exploreSection).getByRole('link', { name: /Próximos Retiros/i })
    ).toBeInTheDocument();
    expect(within(exploreSection).getByRole('link', { name: /Galería/i })).toBeInTheDocument();
    expect(within(exploreSection).getByRole('link', { name: /Testimonios/i })).toBeInTheDocument();
    expect(within(exploreSection).getByRole('link', { name: /Beneficios/i })).toBeInTheDocument();

    expect(sheetQueries.getByRole('link', { name: /Instagram/i })).toBeInTheDocument();
    expect(sheetQueries.getByRole('link', { name: /Facebook/i })).toBeInTheDocument();
    expect(sheetQueries.getByRole('link', { name: /Nuestras Redes/i })).toBeInTheDocument();

    // Cerrar al hacer click en backdrop
    fireEvent.click(backdrop);
    expect(sheet).toHaveClass('translate-y-full');
    expect(sheet).toHaveAttribute('aria-hidden', 'true');
    expect(document.body.style.overflow).toBe('');

    // Abrir nuevamente y cerrar con botón de cierre dentro del sheet
    fireEvent.click(screen.getByRole('button', { name: 'Abrir menú' }));
    expect(sheet).toHaveClass('translate-y-0');
    fireEvent.click(sheetQueries.getByRole('button', { name: 'Cerrar menú' }));
    expect(sheet).toHaveClass('translate-y-full');
    expect(document.body.style.overflow).toBe('');

    // Abrir nuevamente y cerrar con Escape
    fireEvent.click(screen.getByRole('button', { name: 'Abrir menú' }));
    expect(sheet).toHaveClass('translate-y-0');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(sheet).toHaveClass('translate-y-full');
    expect(document.body.style.overflow).toBe('');

    // Abrir y pulsar Consultar por WhatsApp
    fireEvent.click(screen.getByRole('button', { name: 'Abrir menú' }));
    fireEvent.click(sheetQueries.getByRole('button', { name: /Consultar por WhatsApp/i }));
    expect(dispatchMock).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'open-whatsapp' })
    );
    expect(sheet).toHaveClass('translate-y-full');
    expect(document.body.style.overflow).toBe('');
  });
});
