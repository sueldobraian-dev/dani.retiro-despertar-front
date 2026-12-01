import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const INPUT_JSON_PATH = path.join(ROOT_DIR, 'scripts', 'data', 'k-lipso-items.json');
const PUBLIC_IMAGES_DIR = path.join(ROOT_DIR, 'public', 'images', 'indumentaria', 'catalogo');
const CATALOG_OUTPUT_PATH = path.join(ROOT_DIR, 'src', 'data', 'indumentaria', 'k-lipso-catalog.json');

const REQUEST_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'image/avif,image/webp,image/apng,image/jpeg,image/*,*/*;q=0.8',
  Referer: 'https://klipso.com.ar/',
};

const REQUEST_DELAY_MS = 100;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isValidImageBuffer(buffer) {
  if (!buffer || buffer.length < 12) return false;
  const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isWebp =
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP';
  const isPng =
    buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
  return isJpeg || isWebp || isPng;
}

async function downloadImage(url, destPath) {
  await sleep(REQUEST_DELAY_MS);
  const res = await fetch(url, { headers: REQUEST_HEADERS });
  if (res.status !== 200) {
    throw new Error(`HTTP ${res.status} descargando imagen ${url}`);
  }
  const buffer = Buffer.from(await res.arrayBuffer());
  if (!isValidImageBuffer(buffer)) {
    throw new Error(`Contenido de imagen inválido (magic bytes) para ${url}`);
  }
  await mkdir(path.dirname(destPath), { recursive: true });
  await writeFile(destPath, buffer);
  return buffer.length;
}

async function processItem(item) {
  if (item.status !== 'found' || !item.sourceImages?.length) {
    return {
      id: item.id,
      brand: item.brand,
      purchaseDate: item.purchaseDate,
      unitsPurchased: item.unitsPurchased,
      description: item.description,
      colorSizeNote: item.colorSizeNote,
      status: 'not_found',
      productUrl: null,
      storeTitle: null,
      sku: null,
      wholesalePriceArs: null,
      regularPriceArs: null,
      availableColors: [],
      primaryImage: null,
      images: [],
      imagesByColor: {},
      sourceImageUrls: [],
      notes: item.notes ?? 'Sin resultados en klipso.com.ar.',
    };
  }

  await mkdir(PUBLIC_IMAGES_DIR, { recursive: true });
  const itemPrefix = `k-lipso-${item.id.toLowerCase()}-`;
  const existingFiles = await readdir(PUBLIC_IMAGES_DIR);
  await Promise.all(
    existingFiles
      .filter((name) => name.toLowerCase().startsWith(itemPrefix))
      .map((name) => rm(path.join(PUBLIC_IMAGES_DIR, name), { force: true }))
  );

  const images = [];
  const imagesByColor = {};
  const sourceImageUrls = [];

  for (const img of item.sourceImages) {
    const destPath = path.join(PUBLIC_IMAGES_DIR, img.fileName);
    await downloadImage(img.url, destPath);
    const publicPath = `/images/indumentaria/catalogo/${img.fileName}`;
    images.push(publicPath);
    if (!imagesByColor[img.color]) {
      imagesByColor[img.color] = [];
    }
    imagesByColor[img.color].push(publicPath);
    sourceImageUrls.push(img.url);
  }

  return {
    id: item.id,
    brand: item.brand,
    purchaseDate: item.purchaseDate,
    unitsPurchased: item.unitsPurchased,
    description: item.description,
    colorSizeNote: item.colorSizeNote,
    status: 'found',
    productUrl: item.productUrl,
    storeTitle: item.storeTitle,
    sku: item.sku,
    wholesalePriceArs: item.wholesalePriceArs,
    regularPriceArs: item.regularPriceArs,
    availableColors: item.availableColors,
    primaryImage: images[0] ?? null,
    images,
    imagesByColor,
    sourceImageUrls,
    notes: item.notes ?? null,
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
      result.status === 'found' ? `OK (${result.images.length} fotos)` : 'NO ENCONTRADO';
    console.log(`[${item.id} | ${item.description}] -> ${statusLabel}`);
  }

  const foundItems = results.filter((r) => r.status === 'found');
  const totalRows = results.reduce((acc, r) => acc + (r.unitsPurchased ?? 1), 0);
  const totalImagesDownloaded = foundItems.reduce((acc, r) => acc + r.images.length, 0);

  const catalog = {
    generatedAt: new Date().toISOString(),
    brand: 'K-Lipso',
    sourceUrl: 'https://klipso.com.ar/',
    summary: {
      totalRows,
      uniqueCodes: results.length,
      foundCodes: foundItems.length,
      notFoundCodes: results.length - foundItems.length,
      totalImagesDownloaded,
    },
    items: results,
  };

  await mkdir(path.dirname(CATALOG_OUTPUT_PATH), { recursive: true });
  await writeFile(CATALOG_OUTPUT_PATH, `${JSON.stringify(catalog, null, 2)}\n`, 'utf8');

  console.log('\n=== Resumen K-Lipso ===');
  console.table(
    results.map((r) => ({
      Codigo: r.id,
      Unidades: r.unitsPurchased,
      Estado: r.status,
      Fotos: r.images.length,
      TituloTienda: r.storeTitle ?? '-',
      PrecioARS: r.wholesalePriceArs ?? '-',
    }))
  );
  console.log(`Catálogo guardado en: ${CATALOG_OUTPUT_PATH}`);
}

main().catch((error) => {
  console.error('Error descargando imágenes de K-Lipso:', error);
  process.exitCode = 1;
});
