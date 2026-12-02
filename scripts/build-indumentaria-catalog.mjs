import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const MASTER_PATH = path.join(ROOT_DIR, 'scripts', 'data', 'indumentaria-master.json');
const CATALOG_IMAGES_DIR = path.join(ROOT_DIR, 'public', 'images', 'indumentaria', 'catalogo');
const CATALOG_OUTPUT_PATH = path.join(ROOT_DIR, 'src', 'data', 'indumentaria', 'catalog.json');
const ENV_LOCAL_PATH = path.join(ROOT_DIR, '.env.local');

const CLOUDINARY_ASSET_FOLDER = 'despierta-indumentaria';
const IMAGE_EXTENSIONS = new Set(['.webp', '.jpg', '.jpeg', '.png']);

const WHITE_LABEL_BRAND_OVERRIDES = {
  lolelole: { brand: 'Despierta', brandSlug: 'despierta' },
};

const CATEGORY_LABELS = {
  sets: 'Sets',
  tops: 'Tops y Musculosas',
  calzas: 'Calzas y Leggins',
  pantalones: 'Pantalones',
  vestidos: 'Vestidos',
  polleras: 'Polleras',
  'remeras-y-blusas': 'Remeras y Blusas',
  abrigos: 'Abrigos',
  shorts: 'Shorts',
};

async function loadEnvCredentials() {
  const env = { ...process.env };
  try {
    const raw = await readFile(ENV_LOCAL_PATH, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (match && !env[match[1]]) {
        env[match[1]] = match[2].replace(/^["']|["']$/g, '').trim();
      }
    }
  } catch {
    // Fallback to process.env if .env.local does not exist
  }

  const cloudName = env.CLOUDINARY_CLOUD_NAME;
  const apiKey = env.CLOUDINARY_CLIENT_ID;
  const apiSecret = env.CLOUDINARY_CLIENT_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error(
      'Faltan credenciales CLOUDINARY_CLOUD_NAME, CLOUDINARY_CLIENT_ID o CLOUDINARY_CLIENT_SECRET en .env.local'
    );
  }

  return { cloudName, apiKey, apiSecret };
}

async function listLocalCatalogImages() {
  let entries;
  try {
    entries = await readdir(CATALOG_IMAGES_DIR, { withFileTypes: true });
  } catch {
    return [];
  }

  return entries
    .filter((entry) => entry.isFile() && IMAGE_EXTENSIONS.has(path.extname(entry.name).toLowerCase()))
    .map((entry) => {
      const fileName = entry.name;
      const ext = path.extname(fileName).toLowerCase();
      const publicId = fileName.slice(0, -ext.length);
      return {
        publicId,
        fileName,
        format: ext.slice(1),
      };
    })
    .sort((a, b) => a.publicId.localeCompare(b.publicId, 'en'));
}

async function listCloudinaryFolderImages() {
  const { cloudName, apiKey, apiSecret } = await loadEnvCredentials();
  const authHeader = `Basic ${Buffer.from(`${apiKey}:${apiSecret}`).toString('base64')}`;

  const assets = [];
  let nextCursor = null;

  do {
    const cursorQuery = nextCursor ? `&next_cursor=${encodeURIComponent(nextCursor)}` : '';
    const url = `https://api.cloudinary.com/v1_1/${cloudName}/resources/by_asset_folder?asset_folder=${encodeURIComponent(
      CLOUDINARY_ASSET_FOLDER
    )}&max_results=500${cursorQuery}`;

    const res = await fetch(url, { headers: { Authorization: authHeader } });
    if (!res.ok) {
      throw new Error(`Error HTTP ${res.status} consultando Cloudinary asset_folder=${CLOUDINARY_ASSET_FOLDER}`);
    }
    const data = await res.json();
    for (const resource of data.resources ?? []) {
      const format = String(resource.format || 'jpg').toLowerCase();
      const publicId = String(resource.public_id);
      assets.push({
        publicId,
        fileName: `${publicId}.${format}`,
        format,
      });
    }
    nextCursor = data.next_cursor ?? null;
  } while (nextCursor);

  return assets.sort((a, b) => a.publicId.localeCompare(b.publicId, 'en'));
}

async function listCatalogImages(forceCloudinary) {
  if (!forceCloudinary) {
    const localImages = await listLocalCatalogImages();
    if (localImages.length > 0) {
      return { source: 'local', assets: localImages };
    }
  }
  const cloudImages = await listCloudinaryFolderImages();
  return { source: `cloudinary:${CLOUDINARY_ASSET_FOLDER}`, assets: cloudImages };
}

function matchItemImages(allAssets, item) {
  const prefix = item.imagePrefix.toLowerCase();
  const matched = allAssets.filter((asset) => asset.publicId.toLowerCase().startsWith(prefix));

  return matched.map((asset, idx) => ({
    publicId: asset.publicId,
    fileName: asset.fileName,
    format: asset.format,
    alt: `${item.brand} ${item.name} - ${item.variantLabel} (foto ${idx + 1})`,
  }));
}

async function main() {
  const forceCloudinary = process.argv.includes('--from-cloudinary');
  const [rawMaster, { source, assets }] = await Promise.all([
    readFile(MASTER_PATH, 'utf8'),
    listCatalogImages(forceCloudinary),
  ]);
  const masterItems = JSON.parse(rawMaster);

  const items = [];
  for (const rawItem of masterItems) {
    const brandOverride = WHITE_LABEL_BRAND_OVERRIDES[rawItem.brandSlug];
    const item = brandOverride ? { ...rawItem, ...brandOverride } : rawItem;
    const images = matchItemImages(assets, item);
    items.push({
      id: item.id,
      code: item.code,
      supplierCode: item.supplierCode,
      brand: item.brand,
      brandSlug: item.brandSlug,
      line: item.line,
      name: item.name,
      category: item.category,
      color: item.color,
      size: item.size,
      variantLabel: item.variantLabel,
      stock: item.stock,
      priceArs: item.priceArs,
      isPromo: Boolean(item.isPromo),
      cloudinaryFolder: CLOUDINARY_ASSET_FOLDER,
      hasPhotos: images.length > 0,
      primaryImage: images[0] ?? null,
      images,
    });
  }

  const brandMap = new Map();
  const categoryMap = new Map();

  for (const item of items) {
    if (!brandMap.has(item.brandSlug)) {
      brandMap.set(item.brandSlug, {
        slug: item.brandSlug,
        name: item.brand,
        itemCount: 0,
        unitCount: 0,
        photoCount: 0,
      });
    }
    const brandEntry = brandMap.get(item.brandSlug);
    brandEntry.itemCount += 1;
    brandEntry.unitCount += item.stock;
    brandEntry.photoCount += item.images.length;

    if (!categoryMap.has(item.category)) {
      categoryMap.set(item.category, {
        slug: item.category,
        label: CATEGORY_LABELS[item.category] ?? item.category,
        itemCount: 0,
      });
    }
    categoryMap.get(item.category).itemCount += 1;
  }

  const totalItems = items.length;
  const totalUnits = items.reduce((acc, item) => acc + item.stock, 0);
  const itemsWithPhotos = items.filter((item) => item.hasPhotos).length;
  const totalPhotos = items.reduce((acc, item) => acc + item.images.length, 0);

  const catalog = {
    version: '1.0.0',
    generatedAt: new Date().toISOString(),
    currency: 'ARS',
    cloudinary: {
      baseFolder: CLOUDINARY_ASSET_FOLDER,
      urlTemplate: 'https://res.cloudinary.com/{cloudName}/image/upload/{transformations}/{publicId}',
      transformations: {
        card: 'f_auto,q_auto,w_600,c_limit',
        detail: 'f_auto,q_auto,w_1600,c_limit',
        thumbnail: 'f_auto,q_auto,w_320,c_limit',
      },
    },
    brands: [...brandMap.values()],
    categories: [...categoryMap.values()],
    summary: {
      totalItems,
      totalUnits,
      itemsWithPhotos,
      itemsPendingPhotos: totalItems - itemsWithPhotos,
      totalPhotos,
    },
    items,
  };

  await mkdir(path.dirname(CATALOG_OUTPUT_PATH), { recursive: true });
  await writeFile(CATALOG_OUTPUT_PATH, `${JSON.stringify(catalog, null, 2)}\n`, 'utf8');

  console.log(`Fuente de imágenes: ${source} (${assets.length} activos encontrados)`);
  console.log('=== Resumen Catálogo Indumentaria (Cloudinary) ===');
  console.table(catalog.brands);
  console.log('Summary:', catalog.summary);
  console.log(`Guardado en: ${CATALOG_OUTPUT_PATH}`);
}

main().catch((error) => {
  console.error('Error generando catalog.json:', error);
  process.exitCode = 1;
});
