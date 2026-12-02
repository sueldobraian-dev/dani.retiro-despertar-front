import React from 'react';
import type { Metadata } from 'next';
import IndumentariaCatalogClient from '@/components/indumentaria/IndumentariaCatalogClient';
import catalogData from '@/data/indumentaria/catalog.json';
import type { IndumentariaCatalog } from '@/types/indumentaria';

export const metadata: Metadata = {
  title: 'Despierta indumentaria holística | Catálogo Activewear & Boho',
  description:
    'Catálogo de ropa e indumentaria holística de la marca Despierta. Prendas activewear y estilo boho sueltas. Elegí tus favoritas y coordinamos punto común o visita a domicilio por WhatsApp.',
};

export default function DespiertaIndumentariaHolisticaPage() {
  const catalog = catalogData as IndumentariaCatalog;
  const cloudName =
    process.env.CLOUDINARY_CLOUD_NAME ||
    process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ||
    'ty3i3xgo';

  return <IndumentariaCatalogClient catalog={catalog} cloudName={cloudName} />;
}
