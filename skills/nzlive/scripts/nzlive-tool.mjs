#!/usr/bin/env node
/**
 * NZLive Validator & Clean ZIP Packager (zero external dependencies, Node >= 18)
 *
 * Usage:
 *   node nzlive-tool.mjs validate <dir-or-zip>
 *   node nzlive-tool.mjs pack <dir> [output.zip]
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const WEB_PAGE_BYTES = 2 * 1024 * 1024;          // 2 MiB max compressed .zip
const PROJECT_EXPANDED_BYTES = 3 * 1024 * 1024;  // 3 MiB max uncompressed total
const PROJECT_FILE_COUNT = 64;                   // max ZIP entries (incl. dirs & __MACOSX)
const PROJECT_STORAGE_BYTES = 3840 * 1024;       // 3,840 KiB max encoded JSON+base64 payload
const RENDER_LIMIT_BYTES = 4 * 1024 * 1024;      // 4 MiB viewer single-page render cap
const MEDIA_ROOM_BYTES = 6 * 1024 * 1024;        // 6 MiB viewer runtime dynamic media cap
const PROJECT_PREFIX = 'NotZ-WebProject/1\n';

const ALLOWED_CDN_HOSTS = new Set([
  'cdn.jsdelivr.net',
  'unpkg.com',
  'cdnjs.cloudflare.com',
  'cdn.tailwindcss.com',
  'fonts.googleapis.com',
  'fonts.gstatic.com',
]);

const BINARY_MIME = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  avif: 'image/avif',
  svg: 'image/svg+xml',
  woff: 'font/woff',
  woff2: 'font/woff2',
};

const ALLOWED_EXT_RE = /\.(?:html?|css|m?js|json|csv|tsv|txt|png|jpe?g|gif|webp|avif|svg|woff2?)$/i;
const SOURCE_PROJECT_RE = /(?:^|\/)(?:package\.json|vite\.config\.[^/]+)$|\.[jt]sx$/i;
const IGNORED_PACK_NAMES = new Set(['.DS_Store', 'Thumbs.db', '__MACOSX', '.git', 'node_modules']);

// --- CRC32 (IEEE 802.3) ---
const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  CRC_TABLE[i] = c >>> 0;
}
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

// --- Minimal Standard ZIP Reader (Central Directory) ---
function readZipEntries(buf) {
  let eocdOffset = -1;
  const minOffset = Math.max(0, buf.length - 65557);
  for (let i = buf.length - 22; i >= minOffset; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) throw new Error('Not a valid ZIP archive (EOCD record not found).');

  const totalEntries = buf.readUInt16LE(eocdOffset + 10);
  const cdOffset = buf.readUInt32LE(eocdOffset + 16);
  const entries = [];
  let ptr = cdOffset;

  for (let i = 0; i < totalEntries; i++) {
    if (ptr + 46 > buf.length || buf.readUInt32LE(ptr) !== 0x02014b50) {
      throw new Error('Corrupt ZIP central directory.');
    }
    const method = buf.readUInt16LE(ptr + 10);
    const compSize = buf.readUInt32LE(ptr + 20);
    const uncompSize = buf.readUInt32LE(ptr + 24);
    const nameLen = buf.readUInt16LE(ptr + 28);
    const extraLen = buf.readUInt16LE(ptr + 30);
    const commentLen = buf.readUInt16LE(ptr + 32);
    const localHeaderOffset = buf.readUInt32LE(ptr + 42);
    const name = buf.subarray(ptr + 46, ptr + 46 + nameLen).toString('utf8');
    ptr += 46 + nameLen + extraLen + commentLen;

    const isDir = name.endsWith('/');
    let data = Buffer.alloc(0);
    if (!isDir) {
      if (localHeaderOffset + 30 > buf.length || buf.readUInt32LE(localHeaderOffset) !== 0x04034b50) {
        throw new Error(`Corrupt local header for "${name}".`);
      }
      const lhNameLen = buf.readUInt16LE(localHeaderOffset + 26);
      const lhExtraLen = buf.readUInt16LE(localHeaderOffset + 28);
      const dataStart = localHeaderOffset + 30 + lhNameLen + lhExtraLen;
      const slice = buf.subarray(dataStart, dataStart + compSize);
      if (method === 0) data = Buffer.from(slice);
      else if (method === 8) data = zlib.inflateRawSync(slice);
      else throw new Error(`Unsupported ZIP compression method ${method} for "${name}".`);
    }
    entries.push({ name, isDir, originalSize: isDir ? 0 : uncompSize, data });
  }
  return entries;
}

// --- Minimal Clean ZIP Writer ---
function buildZipBuffer(files) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const { name, data } of files) {
    const nameBuf = Buffer.from(name, 'utf8');
    const raw = Buffer.isBuffer(data) ? data : Buffer.from(data);
    const deflated = zlib.deflateRawSync(raw, { level: 9 });
    const useDeflate = deflated.length < raw.length;
    const payload = useDeflate ? deflated : raw;
    const method = useDeflate ? 8 : 0;
    const crc = crc32(raw);

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);           // version needed
    local.writeUInt16LE(0x0800, 6);       // UTF-8 filename flag
    local.writeUInt16LE(method, 8);
    local.writeUInt16LE(0, 10);           // mod time
    local.writeUInt16LE(0x5421, 12);      // deterministic mod date
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(payload.length, 18);
    local.writeUInt32LE(raw.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);
    localParts.push(local, nameBuf, payload);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);         // version made by
    central.writeUInt16LE(20, 6);         // version needed
    central.writeUInt16LE(0x0800, 8);     // UTF-8 flag
    central.writeUInt16LE(method, 10);
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(0x5421, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(payload.length, 20);
    central.writeUInt32LE(raw.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(offset, 42);
    centralParts.push(central, nameBuf);

    offset += local.length + nameBuf.length + payload.length;
  }

  const centralBuf = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(centralBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralBuf, eocd]);
}

function validProjectPath(p) {
  return (
    p.length <= 256 &&
    !/[\\:%?#\x00-\x1f]/.test(p) &&
    p.split('/').every((s) => s && s !== '.' && s !== '..' && s !== '__proto__' && s !== 'constructor' && s !== 'prototype')
  );
}

function walkDirectory(rootDir) {
  const entries = [];
  function walk(dir, relPrefix) {
    const dirents = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    for (const d of dirents) {
      if (IGNORED_PACK_NAMES.has(d.name)) continue;
      const full = path.join(dir, d.name);
      const rel = relPrefix ? `${relPrefix}/${d.name}` : d.name;
      if (d.isDirectory()) {
        walk(full, rel);
      } else if (d.isFile()) {
        const data = fs.readFileSync(full);
        entries.push({ name: rel, isDir: false, originalSize: data.length, data });
      }
    }
  }
  walk(rootDir, '');
  return entries;
}

// Things that load fine in a browser tab and fail in the NZLive viewer. Keep in step with check_nzlive.py.
const CODE_WARNINGS = [
  [/(?<![\w.$])(?:window\.)?(?:alert|confirm|prompt)\s*\(/, 'alert/confirm/prompt show nothing in NZLive; use a message or <dialog> in the page'],
  [/(?<![\w.$])eval\s*\(|new\s+Function\s*\(/, 'eval and new Function are blocked'],
  [/\bindexedDB\b/, 'indexedDB is blocked; use localStorage'],
  [/document\.cookie/, 'cookies are blocked; use localStorage'],
  [/\bXMLHttpRequest\b/, 'XMLHttpRequest fails, even for packaged files; use fetch()'],
  [/history\.(?:pushState|replaceState)/, 'history.pushState throws; use sections, #hash links or separate HTML files'],
  [/createObjectURL/, 'pictures from blob: addresses do not appear; use a data: address'],
  [/window\.open\s*\(/, 'window.open is blocked'],
  [/navigator\.(?:clipboard|geolocation|mediaDevices|serviceWorker)/, 'clipboard, location, camera and service workers are blocked'],
  [/(?:fetch|WebSocket|EventSource)\s*\(\s*[`'"](?:https?:|wss?:|\/\/)/, 'the page has no network access; put the data in the ZIP'],
  [/new\s+Audio\s*\(/, 'audio files do not play'],
  [/^\s*import\s+(?:[^'"\n]*?from\s*)?['"]\.{0,2}\/|\bimport\s*\(\s*['"]\.{0,2}\//m, 'packaged scripts cannot import each other; use one classic script'],
];

function codeWarnings(where, code) {
  const clean = code.replace(/\/\*[\s\S]*?\*\/|(?<!:)\/\/[^\n]*/g, '');
  return CODE_WARNINGS.filter(([pattern]) => pattern.test(clean)).map(([, message]) => `[${where}] ${message}.`);
}

/** Script text is code, not markup: a template such as `<img src="${photo}">` is no file reference. */
function splitScripts(html) {
  const scripts = [];
  const markup = html.replace(/(<script\b[^>]*>)([\s\S]*?)(<\/script\s*>)/gi, (all, open, body, close) => {
    scripts.push(body);
    return open + close;
  });
  return { markup, scripts };
}

function stripHtmlComments(html) {
  return html.replace(/<!--[\s\S]*?-->/g, '');
}

function parseAttributes(tagText) {
  const attrs = Object.create(null);
  const attrRe = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let m;
  while ((m = attrRe.exec(tagText)) !== null) {
    attrs[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4] ?? '';
  }
  return attrs;
}

function formatKiB(bytes) {
  return `${(bytes / 1024).toFixed(1)} KiB`;
}

function validateEntries(entries, zipByteLength = null) {
  const errors = [];
  const warnings = [];

  if (zipByteLength !== null) {
    if (zipByteLength === 0 || zipByteLength > WEB_PAGE_BYTES) {
      errors.push(`[WEB_PAGE_INVALID] ZIP size ${formatKiB(zipByteLength)} exceeds 2 MiB (${formatKiB(WEB_PAGE_BYTES)}) limit.`);
    }
  }

  let count = 0;
  let expandedBytes = 0;
  let sourceProject = false;
  const seen = new Set();
  const kept = Object.create(null);

  for (const entry of entries) {
    count++;
    expandedBytes += entry.originalSize;
    const cleanPath = entry.name.replace(/\/$/, '');

    if (!validProjectPath(cleanPath)) {
      errors.push(`[WEB_PAGE_INVALID] Invalid path "${entry.name}" (max 256 chars; no \\ : % ? #, control chars, ., .., or reserved names).`);
      continue;
    }
    if (seen.has(cleanPath)) {
      errors.push(`[WEB_PAGE_INVALID] Duplicate path "${cleanPath}" in archive.`);
      continue;
    }
    seen.add(cleanPath);

    if (entry.isDir) continue;
    if (cleanPath.startsWith('__MACOSX/')) {
      warnings.push(`Archive contains macOS metadata "${cleanPath}" — counts toward the 64-entry cap. Repack cleanly.`);
      continue;
    }
    if (SOURCE_PROJECT_RE.test(cleanPath)) {
      sourceProject = true;
      warnings.push(`Source project file detected: "${cleanPath}". Ship built static output only.`);
    }
    if (!ALLOWED_EXT_RE.test(cleanPath)) {
      warnings.push(`Unsupported extension "${cleanPath}" will be silently dropped by NotZ.`);
      continue;
    }
    kept[cleanPath] = entry.data;
  }

  if (count > PROJECT_FILE_COUNT) {
    errors.push(`[WEB_PAGE_ARCHIVE_LIMIT] Archive has ${count} entries (limit: ${PROJECT_FILE_COUNT}, counted before skipping folders/__MACOSX).`);
  }
  if (expandedBytes > PROJECT_EXPANDED_BYTES) {
    errors.push(`[WEB_PAGE_ARCHIVE_LIMIT] Uncompressed total ${formatKiB(expandedBytes)} exceeds 3 MiB (${formatKiB(PROJECT_EXPANDED_BYTES)}) limit.`);
  }

  const htmlEntries = Object.keys(kept).filter((k) => /(?:^|\/)index\.html?$/i.test(k));
  const entry = htmlEntries.find((k) => !k.includes('/')) ?? (htmlEntries.length === 1 ? htmlEntries[0] : '');
  if (!entry) {
    if (sourceProject) {
      errors.push('[WEB_PAGE_SOURCE] Source project detected with no valid index.html entry point. Export the built static site.');
    } else {
      errors.push('[WEB_PAGE_ENTRY] Missing index.html at ZIP root (or ambiguous multiple nested index.html files).');
    }
  } else if (entry.includes('/')) {
    warnings.push(`Entry point "${entry}" is inside a subfolder; placing index.html at the ZIP root is recommended.`);
  }

  const files = Object.create(null);
  let mediaTotalChars = 0;
  for (const [p, buf] of Object.entries(kept)) {
    const ext = p.split('.').pop().toLowerCase();
    const mime = BINARY_MIME[ext];
    if (mime) {
      const encoded = `data:${mime};base64,${buf.toString('base64')}`;
      files[p] = encoded;
      if (encoded.startsWith('data:image/')) mediaTotalChars += encoded.length;
    } else {
      files[p] = buf.toString('utf8');
    }
  }

  const root = entry ? entry.slice(0, entry.lastIndexOf('/') + 1) : '';
  const base = 'https://project.invalid/';

  for (const [p, content] of Object.entries(files)) {
    if (/\b(?:import\s*\(|from\b|import\b|fetch\s*\(|new\s+(?:WebSocket|EventSource)\s*\()\s*['"\x60](?:https?:|wss?:|\/\/|data:)|\b(?:eval|Function)\s*\(\s*(?:window\.)?atob\s*\(|\bnavigator\.sendBeacon\s*\(/i.test(content)) {
      errors.push('[WEB_PAGE_EXTERNAL] ' + p + ': blocked network or encoded script operation; keep code and data local');
    }
    if (/\.m?js$/i.test(p)) {
      warnings.push(...codeWarnings(p, content));
      continue;
    }
    if (!/\.html?$/i.test(p)) continue;

    const { markup, scripts } = splitScripts(content);
    const cleaned = stripHtmlComments(markup);
    for (const script of scripts) warnings.push(...codeWarnings(p, script));
    let rendered = content.length;
    if (!/<meta\b[^>]*name\s*=\s*["']?viewport["']?[^>]*viewport-fit\s*=\s*cover/i.test(cleaned)) {
      warnings.push(`[${p}] Missing viewport-fit=cover in <meta name="viewport"> (recommended for NotZ fullscreen mobile chrome).`);
    }

    const tagRe = /<([a-zA-Z][a-zA-Z0-9-]*)(\s[^<>]*?)?\/?>/g;
    let m;
    while ((m = tagRe.exec(cleaned)) !== null) {
      const tag = m[1].toLowerCase();
      const attrs = m[2] ? parseAttributes(m[2]) : Object.create(null);

      if (tag === 'iframe' || tag === 'object' || tag === 'embed' || tag === 'base' || (tag === 'meta' && 'http-equiv' in attrs)) {
        warnings.push(`[${p}] <${tag}> is stripped by the NZLive viewer before rendering.`);
      }
      if ('srcset' in attrs) {
        warnings.push(`[${p}] srcset on <${tag}> is stripped by NZLive — ensure a standard src attribute is present.`);
      }
      if (tag === 'script' && attrs.type && attrs.type.toLowerCase() === 'module') {
        warnings.push(`[${p}] <script type="module"> used — avoid relative imports since local scripts execute from data: URIs.`);
      }
      if (tag === 'a' && attrs.href && /^https?:\/\//i.test(attrs.href)) {
        warnings.push(`[${p}] External link <a href="${attrs.href}"> will have its href stripped inside NZLive.`);
      }

      const ref =
        tag === 'script' || tag === 'img'
          ? attrs.src
          : tag === 'link' && (attrs.rel || '').toLowerCase().split(/\s+/).includes('stylesheet')
            ? attrs.href
            : '';

      if (!ref || (tag === 'img' && ref.startsWith('data:'))) continue;
      if (/\.(?:tsx?|jsx)(?:[?#]|$)/i.test(ref)) {
        errors.push(`[WEB_PAGE_SOURCE] [${p}] References unbuilt source file "${ref}".`);
        continue;
      }

      let url;
      try {
        url = new URL(ref, base + p);
      } catch {
        errors.push(`[WEB_PAGE_RESOURCE] [${p}] Invalid URL reference "${ref}".`);
        continue;
      }

      if (tag === 'link' && url.protocol === 'https:' && ALLOWED_CDN_HOSTS.has(url.hostname)) {
        continue;
      }
      if (url.origin !== 'https://project.invalid') {
        errors.push(`[WEB_PAGE_EXTERNAL] [${p}] Disallowed external ${tag} reference "${ref}". Bundle scripts and images. Only styles and fonts may use approved hosts.`);
        continue;
      }

      const local = decodeURIComponent(url.pathname.slice(1));
      const exists = Object.hasOwn(files, local) || (ref.startsWith('/') && Object.hasOwn(files, root + local));
      if (!exists) {
        const near = Object.keys(files).find((f) => f.toLowerCase() === local.toLowerCase());
        errors.push(`[WEB_PAGE_RESOURCE] [${p}] Missing referenced local file "${ref}"${near ? ` (did you mean "${near}"? Capital letters count)` : ''}.`);
      } else {
        rendered += (files[local] ?? files[root + local]).length;
      }
    }

    if (rendered > RENDER_LIMIT_BYTES) {
      errors.push(`[RENDER_LIMIT] [${p}] Page and its files come to ${formatKiB(rendered)}; the viewer stops at 4 MiB. Use fewer or smaller pictures.`);
    }
  }

  let storageBytes = 0;
  if (entry) {
    const encoded = PROJECT_PREFIX + JSON.stringify({ entry, files }).replace(/</g, '\\u003c');
    storageBytes = Buffer.byteLength(encoded, 'utf8');
    if (storageBytes > PROJECT_STORAGE_BYTES) {
      errors.push(
        `[WEB_PAGE_ARCHIVE_LIMIT] Encoded storage size ${formatKiB(storageBytes)} exceeds 3,840 KiB (${formatKiB(PROJECT_STORAGE_BYTES)}) limit. Compress images/fonts.`,
      );
    }
    const approxRuntime = (files[entry]?.length ?? 0) + mediaTotalChars;
    if (approxRuntime > MEDIA_ROOM_BYTES) {
      warnings.push(
        `Entry page + packaged image data (${formatKiB(approxRuntime)}) exceeds 6 MiB runtime MEDIA_ROOM; JS-assigned relative img.src paths may stop resolving.`,
      );
    }
  }

  return {
    ok: errors.length === 0,
    entry: entry || null,
    stats: {
      zipBytes: zipByteLength,
      entryCount: count,
      keptFileCount: Object.keys(kept).length,
      expandedBytes,
      storageBytes,
    },
    errors,
    warnings: [...new Set(warnings)],
  };
}

function printReport(label, result) {
  console.log(`\nNZLive Validation Report — ${label}`);
  console.log('─'.repeat(56));
  if (result.stats.zipBytes !== null) {
    console.log(`ZIP size:       ${formatKiB(result.stats.zipBytes)} / 2048.0 KiB`);
  }
  console.log(`Entries:        ${result.stats.entryCount} / ${PROJECT_FILE_COUNT} (kept: ${result.stats.keptFileCount})`);
  console.log(`Expanded size:  ${formatKiB(result.stats.expandedBytes)} / 3072.0 KiB`);
  if (result.stats.storageBytes > 0) {
    console.log(`Storage budget: ${formatKiB(result.stats.storageBytes)} / 3840.0 KiB`);
  }
  console.log(`Entry point:    ${result.entry ?? '(none)'}`);

  if (result.warnings.length) {
    console.log(`\nWarnings (${result.warnings.length}):`);
    for (const w of result.warnings) console.log(`  ! ${w}`);
  }
  if (result.errors.length) {
    console.log(`\nErrors (${result.errors.length}):`);
    for (const e of result.errors) console.log(`  x ${e}`);
  }
  console.log(`\nStatus: ${result.ok ? 'PASS' : 'FAIL'}\n`);
}

function usage() {
  console.log(`Usage:
  node nzlive-tool.mjs validate <dir-or-zip>
  node nzlive-tool.mjs pack <dir> [output.zip]`);
}

const [, , cmd, target, outputArg] = process.argv;

if (!cmd || !target || (cmd !== 'validate' && cmd !== 'pack')) {
  usage();
  process.exit(1);
}

try {
  const resolved = path.resolve(target);
  const stat = fs.statSync(resolved);

  if (cmd === 'validate') {
    let result;
    if (stat.isDirectory()) {
      const entries = walkDirectory(resolved);
      const previewZip = buildZipBuffer(entries);
      result = validateEntries(entries, previewZip.length);
    } else if (/\.zip$/i.test(resolved)) {
      const buf = fs.readFileSync(resolved);
      const entries = readZipEntries(buf);
      result = validateEntries(entries, buf.length);
    } else {
      console.error('Error: validate expects a project directory or a .zip file.');
      process.exit(1);
    }
    printReport(path.basename(resolved), result);
    process.exit(result.ok ? 0 : 1);
  }

  if (cmd === 'pack') {
    if (!stat.isDirectory()) {
      console.error('Error: pack expects a directory path.');
      process.exit(1);
    }
    const entries = walkDirectory(resolved);
    const zipBuf = buildZipBuffer(entries);
    const outPath = path.resolve(outputArg || `${resolved}.zip`);
    const result = validateEntries(readZipEntries(zipBuf), zipBuf.length);
    printReport(path.basename(outPath), result);
    if (!result.ok) {
      console.error('Aborted: fix validation errors before writing ZIP.');
      process.exit(1);
    }
    fs.writeFileSync(outPath, zipBuf);
    console.log(`Wrote clean NZLive ZIP: ${outPath}`);
    process.exit(0);
  }
} catch (err) {
  console.error(`Error: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
}
