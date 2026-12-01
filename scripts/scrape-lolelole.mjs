import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const BASE_URL = 'https://www.loleknit.com.ar';
const INPUT_JSON_PATH = path.join(ROOT_DIR, 'scripts', 'data', 'lolelole-items.json');
const PUBLIC_IMAGES_DIR = path.join(ROOT_DIR, 'public', 'images', 'indumentaria', 'catalogo');
const REVIEW_IMAGES_DIR = path.join(ROOT_DIR, 'scripts', 'output', 'lolelole-revisar');
const CATALOG_OUTPUT_PATH = path.join(ROOT_DIR, 'src', 'data', 'indumentaria', 'lolelole-catalog.json');

const REQUEST_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
};

const REQUEST_DELAY_MS = 200;
const SIZE_TOKENS = new Set(['xs', 's', 'm', 'l', 'xl', 'xxl', 'xxxl', 'u', 'unico']);

const htmlCache = new Map();

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalizeText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function slugify(value) {
  return normalizeText(value)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function buildImageBaseName(item) {
  return [item.brand, item.searchCode, item.color, item.shortDesc]
    .map(slugify)
    .filter(Boolean)
    .join('-');
}

function toHttpsUrl(url) {
  if (!url) return '';
  return url.startsWith('//') ? `https:${url}` : url;
}

function getExtensionFromUrl(url) {
  const clean = url.split('?')[0];
  const ext = path.extname(clean).toLowerCase();
  return ['.webp', '.jpg', '.jpeg', '.png'].includes(ext) ? ext : '.webp';
}

async function fetchText(url) {
  if (htmlCache.has(url)) {
    return htmlCache.get(url);
  }
  await sleep(REQUEST_DELAY_MS);
  const res = await fetch(url, { headers: REQUEST_HEADERS });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} al consultar ${url}`);
  }
  const html = await res.text();
  htmlCache.set(url, html);
  return html;
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function searchProductUrls(code) {
  const searchUrl = `${BASE_URL}/search/?q=${encodeURIComponent(code)}`;
  const html = await fetchText(searchUrl);

  if (/no\s+encontramos\s+nada\s+para|no\s+hay\s+resultados\s+para/i.test(html)) {
    return [];
  }

  const allLinks = [...html.matchAll(/href="(https:\/\/www\.loleknit\.com\.ar\/productos\/[^"]+)"/g)].map(
    (match) => match[1]
  );
  const uniqueLinks = [...new Set(allLinks)];
  const codePattern = new RegExp(`(?:^|[-/])${escapeRegex(normalizeText(code))}(?:[-/]|$)`, 'i');

  return uniqueLinks.filter((url) => codePattern.test(normalizeText(url)));
}

function pickBestProductUrl(urls, item) {
  if (urls.length === 0) return null;
  if (urls.length === 1) return urls[0];

  const wantsLunar =
    normalizeText(item.description).includes('lunar') ||
    normalizeText(item.description).includes('dot') ||
    normalizeText(item.color).includes('lunar');

  const matching = urls.filter((url) => {
    const hasLunar = normalizeText(url).includes('lunar');
    return wantsLunar ? hasLunar : !hasLunar;
  });

  return matching[0] ?? urls[0];
}

function parseProductPage(html, url) {
  const titleMatch = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const title = titleMatch ? titleMatch[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim() : '';

  const variantsMatch = html.match(/LS\.variants\s*=\s*(\[[\s\S]*?\]);/);
  const variants = variantsMatch ? JSON.parse(variantsMatch[1]) : [];

  const slideRegex =
    /<div class="js-product-slide swiper-slide slider-slide" data-image="(\d+)" data-image-position="(\d+)">[\s\S]*?<a href="([^"]+)"/g;

  const slidesByPos = new Map();
  for (const match of html.matchAll(slideRegex)) {
    const id = Number(match[1]);
    const pos = Number(match[2]);
    const imageUrl = toHttpsUrl(match[3]);
    if (!slidesByPos.has(pos)) {
      slidesByPos.set(pos, { id, pos, url: imageUrl });
    }
  }

  const slides = [...slidesByPos.values()].sort((a, b) => a.pos - b.pos);

  return { url, title, variants, slides };
}

function isSingleColorProduct(variants) {
  if (variants.length === 0) return true;
  const distinctOption0 = [...new Set(variants.map((v) => normalizeText(v.option0)).filter(Boolean))];
  const distinctImages = new Set(variants.map((v) => v.image).filter(Boolean));
  const allSizes = distinctOption0.length > 0 && distinctOption0.every((opt) => SIZE_TOKENS.has(opt));
  return allSizes || distinctImages.size <= 1;
}

function findMatchingVariant(variants, requestedColor) {
  const target = normalizeText(requestedColor);
  const exact = variants.find((v) => normalizeText(v.option0) === target);
  if (exact) return exact;

  return (
    variants.find((v) => {
      const opt = normalizeText(v.option0);
      return opt && (opt.includes(target) || target.includes(opt));
    }) ?? null
  );
}

function selectColorSlides(variants, slides, requestedColor) {
  if (isSingleColorProduct(variants)) {
    const firstVariant = variants[0] ?? null;
    const primarySlide =
      slides.find((s) => s.id === firstVariant?.image) ??
      slides[0] ??
      (firstVariant?.image_url ? { id: firstVariant.image, pos: 0, url: toHttpsUrl(firstVariant.image_url) } : null);

    const orderedSlides = primarySlide
      ? [primarySlide, ...slides.filter((s) => s.id !== primarySlide.id)]
      : slides;

    return {
      matchedColor: requestedColor,
      matchedVariant: firstVariant,
      primarySlide,
      colorSlides: orderedSlides,
      candidateExtraSlides: [],
    };
  }

  const matchedVariant = findMatchingVariant(variants, requestedColor);
  if (!matchedVariant) {
    return {
      matchedColor: null,
      matchedVariant: null,
      primarySlide: null,
      colorSlides: [],
      candidateExtraSlides: [],
    };
  }

  const slideIndexById = new Map(slides.map((slide, idx) => [slide.id, idx]));
  const colorAnchors = [];
  const seenAnchorImages = new Set();

  for (const variant of variants) {
    if (!variant.image || seenAnchorImages.has(variant.image)) continue;
    seenAnchorImages.add(variant.image);
    const slideIndex = slideIndexById.get(variant.image);
    if (slideIndex !== undefined) {
      colorAnchors.push({
        color: variant.option0,
        imageId: variant.image,
        slideIndex,
      });
    }
  }

  colorAnchors.sort((a, b) => a.slideIndex - b.slideIndex);

  const currentAnchorPos = colorAnchors.findIndex((a) => a.imageId === matchedVariant.image);
  if (currentAnchorPos === -1) {
    const fallbackUrl = toHttpsUrl(matchedVariant.image_url);
    const primarySlide = fallbackUrl ? { id: matchedVariant.image, pos: 0, url: fallbackUrl } : null;
    return {
      matchedColor: matchedVariant.option0,
      matchedVariant,
      primarySlide,
      colorSlides: primarySlide ? [primarySlide] : [],
      candidateExtraSlides: [],
    };
  }

  const startIdx = colorAnchors[currentAnchorPos].slideIndex;
  const nextAnchorIdx =
    currentAnchorPos + 1 < colorAnchors.length ? colorAnchors[currentAnchorPos + 1].slideIndex : slides.length;
  const colorSlides = slides.slice(startIdx, nextAnchorIdx);
  const primarySlide = colorSlides[0];

  const anchorSlideIndices = new Set(colorAnchors.map((a) => a.slideIndex));
  const otherSlicesHaveMultiple = colorAnchors.some((anchor, idx) => {
    if (idx === currentAnchorPos) return false;
    const end = idx + 1 < colorAnchors.length ? colorAnchors[idx + 1].slideIndex : slides.length;
    return end - anchor.slideIndex > 1;
  });

  let candidateExtraSlides = [];
  if (startIdx > 0 && currentAnchorPos === 0) {
    candidateExtraSlides = slides.slice(0, startIdx);
  } else if (
    startIdx > 0 &&
    !anchorSlideIndices.has(startIdx - 1) &&
    colorSlides.length === 1 &&
    otherSlicesHaveMultiple
  ) {
    candidateExtraSlides = [slides[startIdx - 1]];
  }

  return {
    matchedColor: matchedVariant.option0,
    matchedVariant,
    primarySlide,
    colorSlides,
    candidateExtraSlides,
  };
}

function isValidImageBuffer(buffer) {
  if (!buffer || buffer.length < 12) return false;
  const isWebp =
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP';
  const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isPng =
    buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
  return isWebp || isJpeg || isPng;
}

async function downloadImage(url, destPath) {
  await sleep(REQUEST_DELAY_MS);
  const res = await fetch(url, { headers: REQUEST_HEADERS });
  if (!res.ok) {
    throw new Error(`Error HTTP ${res.status} descargando imagen ${url}`);
  }
  const arrayBuffer = await res.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  if (!isValidImageBuffer(buffer)) {
    throw new Error(`Contenido de imagen inválido (magic bytes) para ${url}`);
  }

  await mkdir(path.dirname(destPath), { recursive: true });
  await writeFile(destPath, buffer);
  return buffer.length;
}

async function processItem(item) {
  const urls = await searchProductUrls(item.searchCode);
  const productUrl = pickBestProductUrl(urls, item);

  if (!productUrl) {
    return {
      id: item.id,
      searchCode: item.searchCode,
      purchaseDate: item.purchaseDate,
      description: item.description,
      color: item.color,
      size: item.size,
      status: 'not_found',
      productUrl: null,
      storeTitle: null,
      wholesalePriceArs: null,
      matchedColor: null,
      primaryImage: null,
      images: [],
      reviewImages: [],
      sourceImageUrls: [],
      allProductGalleryUrls: [],
      notes: 'No se encontraron resultados activos para este código en loleknit.com.ar.',
    };
  }

  const html = await fetchText(productUrl);
  const product = parseProductPage(html, productUrl);
  const selection = selectColorSlides(product.variants, product.slides, item.color);

  if (!selection.primarySlide || selection.colorSlides.length === 0) {
    throw new Error(
      `No se pudo resolver el color "${item.color}" para ${item.id} (${productUrl}). Colores disponibles: ${[
        ...new Set(product.variants.map((v) => v.option0)),
      ].join(', ')}`
    );
  }

  await mkdir(PUBLIC_IMAGES_DIR, { recursive: true });
  const baseName = buildImageBaseName(item);
  const existingFiles = await readdir(PUBLIC_IMAGES_DIR);
  await Promise.all(
    existingFiles
      .filter((name) => name.startsWith(`${baseName}-`))
      .map((name) => rm(path.join(PUBLIC_IMAGES_DIR, name), { force: true }))
  );

  const publicImages = [];
  const sourceImageUrls = [];

  for (let i = 0; i < selection.colorSlides.length; i += 1) {
    const slide = selection.colorSlides[i];
    const ext = getExtensionFromUrl(slide.url);
    const fileName = `${baseName}-${String(i + 1).padStart(2, '0')}${ext}`;
    const destPath = path.join(PUBLIC_IMAGES_DIR, fileName);
    await downloadImage(slide.url, destPath);
    publicImages.push(`/images/indumentaria/catalogo/${fileName}`);
    sourceImageUrls.push(slide.url);
  }

  const reviewImages = [];
  const reviewDir = path.join(REVIEW_IMAGES_DIR, item.folder);
  await rm(reviewDir, { recursive: true, force: true });

  for (let i = 0; i < selection.candidateExtraSlides.length; i += 1) {
    const slide = selection.candidateExtraSlides[i];
    const ext = getExtensionFromUrl(slide.url);
    const fileName = `${baseName}-revisar-${String(i + 1).padStart(2, '0')}${ext}`;
    const destPath = path.join(reviewDir, fileName);
    await downloadImage(slide.url, destPath);
    reviewImages.push(`scripts/output/lolelole-revisar/${item.folder}/${fileName}`);
  }

  const notes = [];
  if (selection.candidateExtraSlides.length > 0) {
    notes.push(
      `Se guardaron ${selection.candidateExtraSlides.length} foto(s) candidata(s) previa(s) al ancla del color en scripts/output/lolelole-revisar/${item.folder}/ para revisión.`
    );
  }

  return {
    id: item.id,
    searchCode: item.searchCode,
    purchaseDate: item.purchaseDate,
    description: item.description,
    color: item.color,
    size: item.size,
    status: 'found',
    productUrl: product.url,
    storeTitle: product.title,
    wholesalePriceArs: selection.matchedVariant?.price_number ?? null,
    matchedColor: selection.matchedColor,
    primaryImage: publicImages[0],
    images: publicImages,
    reviewImages,
    sourceImageUrls,
    allProductGalleryUrls: product.slides.map((s) => s.url),
    notes: notes.length > 0 ? notes.join(' ') : null,
  };
}

async function main() {
  const rawItems = await readFile(INPUT_JSON_PATH, 'utf8');
  const items = JSON.parse(rawItems);

  const results = [];
  for (const item of items) {
    const result = await processItem(item);
    results.push(result);
    const statusLabel =
      result.status === 'found'
        ? `OK (${result.images.length} fotos${result.reviewImages.length ? ` + ${result.reviewImages.length} revisar` : ''})`
        : 'NO ENCONTRADO';
    console.log(`[${item.id} | ${item.color}] -> ${statusLabel}`);
  }

  const foundItems = results.filter((r) => r.status === 'found');
  const totalImagesDownloaded = foundItems.reduce((acc, r) => acc + r.images.length, 0);

  const catalog = {
    generatedAt: new Date().toISOString(),
    brand: 'LOLELOLE',
    sourceUrl: `${BASE_URL}/`,
    summary: {
      total: results.length,
      found: foundItems.length,
      notFound: results.length - foundItems.length,
      totalImagesDownloaded,
    },
    items: results,
  };

  await mkdir(path.dirname(CATALOG_OUTPUT_PATH), { recursive: true });
  await writeFile(CATALOG_OUTPUT_PATH, `${JSON.stringify(catalog, null, 2)}\n`, 'utf8');

  console.log('\n=== Resumen ===');
  console.table(
    results.map((r) => ({
      Codigo: r.id,
      Color: r.color,
      Talle: r.size,
      Estado: r.status,
      Fotos: r.images.length,
      Revisar: r.reviewImages.length,
      TituloTienda: r.storeTitle ?? '-',
    }))
  );
  console.log(`Catálogo guardado en: ${CATALOG_OUTPUT_PATH}`);
}

main().catch((error) => {
  console.error('Error ejecutando el scraper:', error);
  process.exitCode = 1;
});
