import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, 'dist');
const RELEASE_DIR = path.join(ROOT, 'release');
const OUT_ZIP = path.join(RELEASE_DIR, 'islefront-playgama-rc1.zip');
const MAX_LIMIT_BYTES = 30 * 1024 * 1024;

function walkFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full));
    } else if (entry.isFile()) {
      results.push(full);
    }
  }
  return results.sort();
}

function makeCrc32Table() {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
}

const CRC_TABLE = makeCrc32Table();

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/**
 * Pure Node ZIP archive builder producing a standard flat-root Deflate archive
 * compatible with Playgama Sandbox & YouTube Playables upload validators.
 */
function buildZip(entries) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const { name, data } of entries) {
    const nameBuf = Buffer.from(name.replace(/\\/g, '/'), 'utf8');
    const crc = crc32(data);
    const compressed = zlib.deflateRawSync(data, { level: 9 });
    const useStore = compressed.length >= data.length;
    const method = useStore ? 0 : 8;
    const payload = useStore ? data : compressed;

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0); // Local file header signature
    localHeader.writeUInt16LE(20, 4); // Version needed
    localHeader.writeUInt16LE(0x0800, 6); // UTF-8 filename flag
    localHeader.writeUInt16LE(method, 8);
    localHeader.writeUInt16LE(0, 10); // Mod time
    localHeader.writeUInt16LE(0x5421, 12); // Mod date
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(payload.length, 18);
    localHeader.writeUInt32LE(data.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localParts.push(localHeader, nameBuf, payload);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0); // Central directory signature
    centralHeader.writeUInt16LE(20, 4); // Version made by
    centralHeader.writeUInt16LE(20, 6); // Version needed
    centralHeader.writeUInt16LE(0x0800, 8); // UTF-8
    centralHeader.writeUInt16LE(method, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0x5421, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(payload.length, 20);
    centralHeader.writeUInt32LE(data.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + payload.length;
  }

  const centralSize = centralParts.reduce((sum, b) => sum + b.length, 0);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralSize, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, ...centralParts, eocd]);
}

function main() {
  console.log('1/4 Building production bundle (tsc --noEmit && vite build)...');
  execSync('npm run build', { stdio: 'inherit', cwd: ROOT });

  if (!fs.existsSync(DIST_DIR)) {
    throw new Error('dist/ directory missing after build');
  }

  console.log('2/4 Auditing dist/ files for Playgama / YouTube Playables compliance...');
  const distFiles = walkFiles(DIST_DIR);
  const bridgeJsPath = path.join(DIST_DIR, 'playgama-bridge.js');
  if (!fs.existsSync(bridgeJsPath)) {
    throw new Error('dist/playgama-bridge.js missing from bundle');
  }
  execSync(`node --check "${bridgeJsPath}"`, { stdio: 'inherit' });

  let totalRawBytes = 0;
  let urlMatches = 0;
  const entries = [];

  for (const absPath of distFiles) {
    const relPath = path.relative(DIST_DIR, absPath).replace(/\\/g, '/');
    const data = fs.readFileSync(absPath);
    if (data.length > MAX_LIMIT_BYTES) {
      throw new Error(`File exceeds 30 MB limit: ${relPath} (${data.length} bytes)`);
    }
    totalRawBytes += data.length;

    if (/\.(html|js|mjs|css|json|txt|svg)$/i.test(relPath)) {
      const text = data.toString('utf8');
      const matches = text.match(/https?:\/\//gi);
      if (matches && matches.length > 0) {
        urlMatches += matches.length;
        console.error(`URL match in ${relPath}:`, matches);
      }
    }
    entries.push({ name: relPath, data });
  }

  if (urlMatches > 0) {
    throw new Error(`Compliance check failed: found ${urlMatches} external http(s):// matches in dist/`);
  }
  if (!entries.some((e) => e.name === 'index.html')) {
    throw new Error('Compliance check failed: index.html must be at ZIP root');
  }
  if (totalRawBytes > MAX_LIMIT_BYTES) {
    throw new Error(`Total dist/ size exceeds 30 MB limit (${totalRawBytes} bytes)`);
  }

  console.log('3/4 Creating flat-root Playgama Sandbox ZIP...');
  fs.mkdirSync(RELEASE_DIR, { recursive: true });
  const zipBuf = buildZip(entries);
  if (zipBuf.length > MAX_LIMIT_BYTES) {
    throw new Error(`ZIP size exceeds 30 MB limit (${zipBuf.length} bytes)`);
  }
  fs.writeFileSync(OUT_ZIP, zipBuf);

  console.log('4/4 Playgama RC package verified!');
  console.log(
    JSON.stringify(
      {
        status: 'PASS',
        zipPath: OUT_ZIP,
        zipBytes: zipBuf.length,
        distRawBytes: totalRawBytes,
        urlMatches,
        entries: entries.map((e) => ({ name: e.name, bytes: e.data.length })),
      },
      null,
      2,
    ),
  );
}

main();
