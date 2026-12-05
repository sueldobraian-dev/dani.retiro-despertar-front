import { closeSync, fstatSync, openSync, readSync } from 'node:fs';
import { mkdir, readdir, readFile, rm, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const PDF_PATH = path.join(ROOT_DIR, 'public', '13 Noviembre Taj Mahal SS.pdf');
const MASTER_PATH = path.join(ROOT_DIR, 'scripts', 'data', 'indumentaria-master.json');
const CATALOG_IMAGES_DIR = path.join(ROOT_DIR, 'public', 'images', 'indumentaria', 'catalogo');
const REVIEW_DIR = path.join(ROOT_DIR, 'scripts', 'output', 'taj-mahal-revisar');
const REPORT_PATH = path.join(ROOT_DIR, 'scripts', 'output', 'taj-mahal-report.json');

const MIN_PRODUCT_IMAGE_DIM = 300;
const MAX_STREAM_READ_BYTES = 15_000_000;

/**
 * Curated per-SKU page sequences (1-based) verified visually against the PDF.
 * Canva places model/lifestyle pages before their caption/rack slide, and marks
 * some shared/variant slides with generic or adjacent labels (e.g. P16, P127).
 */
const VERIFIED_SKU_PAGE_OVERRIDES = {
  K06: [120, 121],
  K04: [126, 127],
  SK16: [16, 17],
  SK8: [32, 33],
};

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function makePngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

/**
 * Encodes an 8-bit RGB pixel buffer into a valid PNG buffer.
 */
function encodeRgbPng(rawRgb, width, height) {
  const expectedLength = width * height * 3;
  if (rawRgb.length !== expectedLength) {
    throw new Error(`Invalid RGB buffer size: expected ${expectedLength}, got ${rawRgb.length}`);
  }

  const stride = width * 3;
  const filtered = Buffer.alloc(height * (1 + stride));
  for (let y = 0; y < height; y++) {
    const rowDst = y * (1 + stride);
    const rowSrc = y * stride;
    filtered[rowDst] = 0x00;
    rawRgb.copy(filtered, rowDst + 1, rowSrc, rowSrc + stride);
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const idat = zlib.deflateSync(filtered);
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

  return Buffer.concat([
    signature,
    makePngChunk('IHDR', ihdr),
    makePngChunk('IDAT', idat),
    makePngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function createPdfReader(pdfPath) {
  const fd = openSync(pdfPath, 'r');
  const fileSize = fstatSync(fd).size;

  function readSlice(start, length) {
    const safeLen = Math.max(0, Math.min(length, fileSize - start));
    const buf = Buffer.alloc(safeLen);
    if (safeLen > 0) {
      readSync(fd, buf, 0, safeLen, start);
    }
    return buf;
  }

  const tail = readSlice(Math.max(0, fileSize - 2048), 2048).toString('latin1');
  const startXrefMatch = tail.match(/startxref\s+(\d+)/);
  if (!startXrefMatch) {
    closeSync(fd);
    throw new Error('No se encontró startxref en el PDF.');
  }

  const xrefPos = parseInt(startXrefMatch[1], 10);
  const xrefBuf = readSlice(xrefPos, fileSize - xrefPos).toString('latin1');
  const xref = new Map();
  const lines = xrefBuf.split(/\r?\n/);

  let i = 0;
  while (i < lines.length && !lines[i].startsWith('xref')) i++;
  i++;
  while (i < lines.length && !lines[i].startsWith('trailer')) {
    const hdr = lines[i].trim().match(/^(\d+)\s+(\d+)$/);
    if (hdr) {
      const baseObj = parseInt(hdr[1], 10);
      const count = parseInt(hdr[2], 10);
      i++;
      for (let k = 0; k < count && i < lines.length; k++, i++) {
        const entry = lines[i].match(/^(\d{10})\s+(\d{5})\s+([fn])/);
        if (entry && entry[3] === 'n') {
          xref.set(baseObj + k, parseInt(entry[1], 10));
        }
      }
    } else {
      i++;
    }
  }

  const sortedOffsets = Array.from(xref.entries()).sort((a, b) => a[1] - b[1]);
  const nextOffsetMap = new Map();
  for (let idx = 0; idx < sortedOffsets.length; idx++) {
    const [objNum, off] = sortedOffsets[idx];
    const nextOff = idx + 1 < sortedOffsets.length ? sortedOffsets[idx + 1][1] : xrefPos;
    nextOffsetMap.set(objNum, nextOff - off);
  }

  function readHeaderOnly(objNum, maxBytes = 4096) {
    const off = xref.get(objNum);
    if (off === undefined) return '';
    const len = Math.min(nextOffsetMap.get(objNum) || maxBytes, maxBytes);
    return readSlice(off, len).toString('latin1');
  }

  function readStream(objNum, { skipDecode = false } = {}) {
    const off = xref.get(objNum);
    if (off === undefined) return null;
    const len = nextOffsetMap.get(objNum) || 65536;
    if (len > MAX_STREAM_READ_BYTES) {
      return { header: readHeaderOnly(objNum, 2048), raw: null, data: null };
    }

    const buf = readSlice(off, len);
    const str = buf.toString('latin1');
    const sIdx = str.indexOf('stream');
    if (sIdx === -1) {
      return { header: str, raw: null, data: null };
    }

    const header = str.slice(0, sIdx);
    let dataStart = sIdx + 6;
    if (buf[dataStart] === 0x0d && buf[dataStart + 1] === 0x0a) dataStart += 2;
    else if (buf[dataStart] === 0x0a || buf[dataStart] === 0x0d) dataStart += 1;

    const endIdx = buf.indexOf(Buffer.from('endstream'), dataStart);
    let raw = endIdx !== -1 ? buf.subarray(dataStart, endIdx) : buf.subarray(dataStart);
    while (raw.length > 0 && (raw[raw.length - 1] === 0x0a || raw[raw.length - 1] === 0x0d)) {
      raw = raw.subarray(0, raw.length - 1);
    }

    if (skipDecode) {
      return { header, raw, data: raw };
    }

    if (/\/Filter\s*\/FlateDecode/.test(header)) {
      try {
        return { header, raw, data: zlib.inflateSync(raw) };
      } catch (err) {
        return { header, raw, data: null, error: err.message };
      }
    }

    return { header, raw, data: raw };
  }

  return {
    readHeaderOnly,
    readStream,
    close: () => closeSync(fd),
  };
}

function unescapePdfString(buf, startIdx) {
  const bytes = [];
  let depth = 1;
  let i = startIdx + 1;

  while (i < buf.length && depth > 0) {
    const b = buf[i];
    if (b === 0x5c) {
      i++;
      const n = buf[i];
      if (n === 0x6e) {
        bytes.push(0x0a);
        i++;
      } else if (n === 0x72) {
        bytes.push(0x0d);
        i++;
      } else if (n === 0x74) {
        bytes.push(0x09);
        i++;
      } else if (n === 0x62) {
        bytes.push(0x08);
        i++;
      } else if (n === 0x66) {
        bytes.push(0x0c);
        i++;
      } else if (n === 0x28 || n === 0x29 || n === 0x5c) {
        bytes.push(n);
        i++;
      } else if (n === 0x0d) {
        i++;
        if (buf[i] === 0x0a) i++;
      } else if (n === 0x0a) {
        i++;
      } else if (n >= 0x30 && n <= 0x37) {
        let oct = String.fromCharCode(n);
        i++;
        if (buf[i] >= 0x30 && buf[i] <= 0x37) oct += String.fromCharCode(buf[i++]);
        if (buf[i] >= 0x30 && buf[i] <= 0x37) oct += String.fromCharCode(buf[i++]);
        bytes.push(parseInt(oct, 8) & 0xff);
      } else {
        bytes.push(n);
        i++;
      }
    } else if (b === 0x28) {
      depth++;
      bytes.push(b);
      i++;
    } else if (b === 0x29) {
      depth--;
      if (depth > 0) bytes.push(b);
      i++;
    } else {
      bytes.push(b);
      i++;
    }
  }

  return { bytes: Buffer.from(bytes), nextIdx: i };
}

function decodePdfBytes(bytes, fontInfo) {
  if (!fontInfo || fontInfo.map.size === 0) {
    return bytes.toString('latin1');
  }
  let out = '';
  if (fontInfo.isType0) {
    for (let k = 0; k + 1 < bytes.length; k += 2) {
      const cid = (bytes[k] << 8) | bytes[k + 1];
      out += fontInfo.map.get(cid) ?? '';
    }
  } else {
    for (let k = 0; k < bytes.length; k++) {
      out += fontInfo.map.get(bytes[k]) ?? String.fromCharCode(bytes[k]);
    }
  }
  return out;
}

function extractStreamText(buf, fonts) {
  let out = '';
  let curFont = null;
  let i = 0;

  while (i < buf.length) {
    const b = buf[i];
    if (b === 0x2f && buf[i + 1] === 0x46) {
      let j = i + 1;
      while (
        j < buf.length &&
        buf[j] > 0x20 &&
        buf[j] !== 0x2f &&
        buf[j] !== 0x5b &&
        buf[j] !== 0x28 &&
        buf[j] !== 0x3c
      ) {
        j++;
      }
      const fontName = buf.subarray(i + 1, j).toString('latin1');
      const tail = buf.subarray(j, Math.min(buf.length, j + 25)).toString('latin1');
      if (/^\s+[\d.]+\s+Tf\b/.test(tail)) {
        curFont = fonts.get(fontName) || null;
      }
      i = j;
    } else if (b === 0x28) {
      const { bytes, nextIdx } = unescapePdfString(buf, i);
      const after = buf.subarray(nextIdx, Math.min(buf.length, nextIdx + 10)).toString('latin1');
      if (/^\s*(Tj|'|")/.test(after)) {
        out += decodePdfBytes(bytes, curFont);
      }
      i = nextIdx;
    } else if (b === 0x3c && buf[i + 1] !== 0x3c) {
      const end = buf.indexOf(0x3e, i + 1);
      if (end !== -1) {
        const after = buf.subarray(end + 1, Math.min(buf.length, end + 10)).toString('latin1');
        if (/^\s*Tj/.test(after)) {
          const hex = buf.subarray(i + 1, end).toString('latin1').replace(/\s+/g, '');
          out += decodePdfBytes(Buffer.from(hex.length % 2 ? `${hex}0` : hex, 'hex'), curFont);
        }
        i = end + 1;
      } else {
        i++;
      }
    } else if (b === 0x5b) {
      let j = i + 1;
      let parts = '';
      while (j < buf.length && buf[j] !== 0x5d) {
        if (buf[j] === 0x28) {
          const r = unescapePdfString(buf, j);
          parts += decodePdfBytes(r.bytes, curFont);
          j = r.nextIdx;
        } else if (buf[j] === 0x3c && buf[j + 1] !== 0x3c) {
          const end = buf.indexOf(0x3e, j + 1);
          if (end !== -1) {
            const hex = buf.subarray(j + 1, end).toString('latin1').replace(/\s+/g, '');
            parts += decodePdfBytes(Buffer.from(hex.length % 2 ? `${hex}0` : hex, 'hex'), curFont);
            j = end + 1;
          } else {
            j++;
          }
        } else {
          j++;
        }
      }
      const after = buf.subarray(j + 1, Math.min(buf.length, j + 10)).toString('latin1');
      if (/^\s*TJ/.test(after)) {
        out += parts;
      }
      i = j + 1;
    } else if (
      b === 0x45 &&
      buf[i + 1] === 0x54 &&
      (buf[i + 2] === 0x0a || buf[i + 2] === 0x0d || buf[i + 2] === 0x20 || buf[i + 2] === undefined)
    ) {
      out += ' | ';
      i += 2;
    } else {
      i++;
    }
  }

  return out.replace(/\s+/g, ' ').replace(/(\s*\|\s*)+/g, ' | ').trim();
}

function slugifyGarmentName(name, sku) {
  const escapedSku = sku.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const withoutSku = name
    .replace(new RegExp(`\\b${escapedSku}\\b`, 'gi'), ' ')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return withoutSku || 'prenda';
}

function buildSkuRegex(code) {
  const match = code.trim().toUpperCase().match(/^([A-Z]+)(\d+)$/);
  if (!match) {
    const escaped = code.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(?<![A-Z0-9])${escaped}(?![A-Z0-9])`, 'i');
  }
  const [, prefix, digits] = match;
  const digitPattern = digits.length === 1 ? `0?${digits}` : digits;
  return new RegExp(`(?<![A-Z0-9])${prefix}\\s*-?\\s*${digitPattern}(?!\\d)`, 'i');
}

function extractImageFile(reader, imgMeta) {
  const { objNum, width, height, filter } = imgMeta;
  if (filter === 'DCTDecode') {
    const streamObj = reader.readStream(objNum, { skipDecode: true });
    if (!streamObj || !streamObj.raw) {
      throw new Error(`No se pudo leer el stream DCTDecode del objeto ${objNum}`);
    }
    const raw = streamObj.raw;
    if (raw[0] !== 0xff || raw[1] !== 0xd8 || raw[raw.length - 2] !== 0xff || raw[raw.length - 1] !== 0xd9) {
      throw new Error(`Bytes JPEG inválidos (SOI/EOI) en objeto ${objNum}`);
    }
    return { ext: 'jpg', buffer: raw };
  }

  if (filter === 'FlateDecode') {
    const streamObj = reader.readStream(objNum);
    if (!streamObj || !streamObj.data) {
      throw new Error(`No se pudo descomprimir FlateDecode del objeto ${objNum}`);
    }
    const iccMatch = imgMeta.header.match(/\/ColorSpace\s*\[\s*\/ICCBased\s+(\d+)\s+0\s+R\s*\]/);
    let channels = 3;
    if (iccMatch) {
      const iccHdr = reader.readHeaderOnly(parseInt(iccMatch[1], 10), 512);
      const nMatch = iccHdr.match(/\/N\s+(\d+)/);
      if (nMatch) channels = parseInt(nMatch[1], 10);
    }
    if (channels !== 3 || imgMeta.bitsPerComponent !== 8) {
      throw new Error(
        `Formato FlateDecode no soportado en objeto ${objNum}: N=${channels}, BPC=${imgMeta.bitsPerComponent}`
      );
    }
    return { ext: 'png', buffer: encodeRgbPng(streamObj.data, width, height) };
  }

  throw new Error(`Filtro de imagen no soportado en objeto ${objNum}: ${filter}`);
}

async function clearStaleTajMahalFiles() {
  const entries = await readdir(CATALOG_IMAGES_DIR, { withFileTypes: true }).catch(() => []);
  for (const entry of entries) {
    if (entry.isFile() && entry.name.toLowerCase().startsWith('taj-mahal-')) {
      await unlink(path.join(CATALOG_IMAGES_DIR, entry.name));
    }
  }
  await rm(REVIEW_DIR, { recursive: true, force: true });
}

function resolveSkuPages(itemCode, pages) {
  const overridePageNumbers = VERIFIED_SKU_PAGE_OVERRIDES[itemCode.toUpperCase()];
  if (overridePageNumbers) {
    return overridePageNumbers
      .map((pageNumber) => pages[pageNumber - 1])
      .filter(Boolean);
  }

  const regex = buildSkuRegex(itemCode);
  const hitPages = pages.filter((p) => regex.test(p.text));
  if (hitPages.length === 0) return [];

  const selected = [];
  for (const hit of hitPages) {
    const prevPage = hit.pageNumber >= 2 ? pages[hit.pageNumber - 2] : null;
    if (prevPage && prevPage.text.replace(/[|\s]+/g, '').length === 0) {
      selected.push(prevPage);
    }
    selected.push(hit);
  }
  return selected;
}

async function main() {
  const rawMaster = await readFile(MASTER_PATH, 'utf8');
  const masterItems = JSON.parse(rawMaster);
  const tajMahalItems = masterItems.filter((item) => item.brandSlug === 'taj-mahal');

  const reader = createPdfReader(PDF_PATH);
  const cmapCache = new Map();

  function getFontInfo(fontObjNum) {
    if (cmapCache.has(fontObjNum)) return cmapCache.get(fontObjNum);
    const fontHdr = reader.readHeaderOnly(fontObjNum, 4096);
    const isType0 = /\/Subtype\s*\/Type0/.test(fontHdr);
    const toUniMatch = fontHdr.match(/\/ToUnicode\s+(\d+)\s+0\s+R/);
    const map = new Map();

    if (toUniMatch) {
      const tu = reader.readStream(parseInt(toUniMatch[1], 10));
      if (tu && tu.data) {
        const s = tu.data.toString('latin1');
        for (const blk of s.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)) {
          for (const m of blk[1].matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g)) {
            const src = parseInt(m[1], 16);
            const hex = m[2];
            let ch = '';
            for (let k = 0; k < hex.length; k += 4) {
              ch += String.fromCharCode(parseInt(hex.slice(k, k + 4), 16));
            }
            map.set(src, ch);
          }
        }
        for (const blk of s.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)) {
          for (const line of blk[1].trim().split(/\r?\n/)) {
            const m1 = line.match(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/);
            if (m1) {
              const start = parseInt(m1[1], 16);
              const end = parseInt(m1[2], 16);
              let dst = parseInt(m1[3], 16);
              for (let c = start; c <= end; c++, dst++) {
                map.set(c, String.fromCharCode(dst));
              }
            } else {
              const m2 = line.match(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*\[([^\]]+)\]/);
              if (m2) {
                const start = parseInt(m2[1], 16);
                let idx = 0;
                for (const h of m2[3].matchAll(/<([0-9A-Fa-f]+)>/g)) {
                  let ch = '';
                  for (let k = 0; k < h[1].length; k += 4) {
                    ch += String.fromCharCode(parseInt(h[1].slice(k, k + 4), 16));
                  }
                  map.set(start + idx++, ch);
                }
              }
            }
          }
        }
      }
    }

    const info = { isType0, map };
    cmapCache.set(fontObjNum, info);
    return info;
  }

  function extractFromForm(objNum, depth = 0) {
    if (depth > 5) return { text: '', images: [] };
    const hdr = reader.readHeaderOnly(objNum, 4096);
    if (!hdr) return { text: '', images: [] };

    if (/\/Subtype\s*\/Image/.test(hdr)) {
      const width = Number(hdr.match(/\/Width\s+(\d+)/)?.[1] || 0);
      const height = Number(hdr.match(/\/Height\s+(\d+)/)?.[1] || 0);
      const bitsPerComponent = Number(hdr.match(/\/BitsPerComponent\s+(\d+)/)?.[1] || 8);
      const filter = hdr.match(/\/Filter\s*\/([A-Za-z0-9]+)/)?.[1] || 'raw';
      return {
        text: '',
        images: [{ objNum, width, height, bitsPerComponent, filter, header: hdr }],
      };
    }

    const fonts = new Map();
    const fontRef = hdr.match(/\/Font\s+(\d+)\s+0\s+R/);
    const fontDictStr = fontRef
      ? reader.readHeaderOnly(parseInt(fontRef[1], 10), 4096)
      : hdr.match(/\/Font\s*<<([\s\S]*?)>>/)?.[1] || '';
    for (const m of fontDictStr.matchAll(/\/(F\d+)\s+(\d+)\s+0\s+R/g)) {
      fonts.set(m[1], getFontInfo(parseInt(m[2], 10)));
    }

    const st = reader.readStream(objNum);
    let text = st?.data ? extractStreamText(st.data, fonts) : '';
    const images = [];

    const xRef = hdr.match(/\/XObject\s+(\d+)\s+0\s+R/);
    const xDictStr = xRef
      ? reader.readHeaderOnly(parseInt(xRef[1], 10), 4096)
      : hdr.match(/\/XObject\s*<<([\s\S]*?)>>/)?.[1] || '';

    for (const m of xDictStr.matchAll(/\/X\d+\s+(\d+)\s+0\s+R/g)) {
      const sub = extractFromForm(parseInt(m[1], 10), depth + 1);
      if (sub.text) text += (text ? ' | ' : '') + sub.text;
      images.push(...sub.images);
    }

    return { text: text.replace(/\s+/g, ' ').trim(), images };
  }

  const pagesHeader = reader.readHeaderOnly(2, 16384);
  const kidsMatch = pagesHeader.match(/\/Kids\s*\[([^\]]+)\]/);
  if (!kidsMatch) {
    reader.close();
    throw new Error('No se encontró /Kids en el objeto Pages.');
  }

  const pageObjNums = Array.from(kidsMatch[1].matchAll(/(\d+)\s+0\s+R/g)).map((m) => parseInt(m[1], 10));
  const pages = [];

  for (let idx = 0; idx < pageObjNums.length; idx++) {
    const pHdr = reader.readHeaderOnly(pageObjNums[idx], 4096);
    let text = '';
    const images = [];

    for (const m of pHdr.matchAll(/\/X\d+\s+(\d+)\s+0\s+R/g)) {
      const res = extractFromForm(parseInt(m[1], 10), 0);
      if (res.text) text += (text ? ' | ' : '') + res.text;
      images.push(...res.images);
    }

    const validImages = images.filter(
      (img) => img.width >= MIN_PRODUCT_IMAGE_DIM && img.height >= MIN_PRODUCT_IMAGE_DIM
    );

    pages.push({
      pageNumber: idx + 1,
      pageObj: pageObjNums[idx],
      text,
      images: validImages,
    });
  }

  await mkdir(CATALOG_IMAGES_DIR, { recursive: true });
  await clearStaleTajMahalFiles();
  await mkdir(path.dirname(REPORT_PATH), { recursive: true });

  const reportItems = [];

  for (const item of tajMahalItems) {
    const targetPages = resolveSkuPages(item.code, pages);

    if (targetPages.length === 0) {
      reportItems.push({
        id: item.id,
        code: item.code,
        name: item.name,
        status: 'missing',
        matchedPages: [],
        extractedFiles: [],
      });
      continue;
    }

    const garmentSlug = slugifyGarmentName(item.name, item.code);
    const extractedFiles = [];
    const seenObjs = new Set();
    let photoIdx = 1;

    for (const pageData of targetPages) {
      for (const img of pageData.images) {
        if (seenObjs.has(img.objNum)) continue;
        seenObjs.add(img.objNum);

        const { ext, buffer } = extractImageFile(reader, img);
        const nn = String(photoIdx).padStart(2, '0');
        const fileName = `${item.imagePrefix}surtido-${garmentSlug}-${nn}.${ext}`;
        const outPath = path.join(CATALOG_IMAGES_DIR, fileName);

        await writeFile(outPath, buffer);
        extractedFiles.push({
          pageNumber: pageData.pageNumber,
          objNum: img.objNum,
          width: img.width,
          height: img.height,
          filter: img.filter,
          fileName,
        });
        photoIdx++;
      }
    }

    reportItems.push({
      id: item.id,
      code: item.code,
      name: item.name,
      status: 'found',
      matchedPages: targetPages.map((p) => ({
        pageNumber: p.pageNumber,
        captionWithoutPrice: p.text.replace(/\$?\s*\d{4,6}/g, '').replace(/\s+/g, ' ').trim(),
      })),
      extractedFiles,
    });
  }

  reader.close();

  const report = {
    generatedAt: new Date().toISOString(),
    sourcePdf: 'public/13 Noviembre Taj Mahal SS.pdf',
    totalPdfPages: pages.length,
    summary: {
      targetSkus: tajMahalItems.length,
      foundSkus: reportItems.filter((r) => r.status === 'found').length,
      missingSkus: reportItems.filter((r) => r.status === 'missing').length,
      extractedPhotos: reportItems.reduce((acc, r) => acc + r.extractedFiles.length, 0),
    },
    items: reportItems,
  };

  await writeFile(REPORT_PATH, `${JSON.stringify(report, null, 2)}\n`, 'utf8');

  console.log('=== Extracción Taj Mahal PDF ===');
  console.log('Summary:', report.summary);
  for (const r of reportItems) {
    console.log(`- ${r.code} (${r.name}): ${r.status.toUpperCase()} | fotos=${r.extractedFiles.length}`);
    for (const f of r.extractedFiles) {
      console.log(`    [OK] P${f.pageNumber} ${f.fileName} (${f.width}x${f.height}, ${f.filter})`);
    }
  }
  console.log(`Reporte guardado en: ${REPORT_PATH}`);
}

main().catch((err) => {
  console.error('Error extrayendo imágenes de Taj Mahal PDF:', err);
  process.exitCode = 1;
});
