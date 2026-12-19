import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOT = process.cwd();
const PUBLIC_DIR = path.join(ROOT, "public");
const ASSETS_SOURCE_DIR = path.join(ROOT, "assets-source");
const GALLERY_SOURCE_PUBLIC = path.join(PUBLIC_DIR, "gallery-images");
const GALLERY_SOURCE_ARCHIVE = path.join(ASSETS_SOURCE_DIR, "gallery-images");
const PROFILE_SOURCE_PUBLIC = path.join(PUBLIC_DIR, "Nafij-Islam.jpg");
const PROFILE_SOURCE_ARCHIVE = path.join(ASSETS_SOURCE_DIR, "Nafij-Islam.jpg");

const GALLERY_OUT_DIR = path.join(PUBLIC_DIR, "gallery");
const PROFILE_OUT_DIR = path.join(PUBLIC_DIR, "profile");
const GALLERY_JSON_PATH = path.join(ROOT, "src", "data", "gallery.generated.json");

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function formatKB(bytes) {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function extractPhotoNumber(filename) {
  const match = filename.match(/photo_(\d+)_/i);
  return match ? Number(match[1]) : Number.MAX_SAFE_INTEGER;
}

async function encodeWebPWithLimit(pipelineFactory, maxBytes, startQuality = 82) {
  let quality = startQuality;
  let lastBuffer = null;
  while (quality >= 35) {
    const buffer = await pipelineFactory().webp({ quality, effort: 5 }).toBuffer();
    lastBuffer = buffer;
    if (buffer.length <= maxBytes) {
      return { buffer, quality };
    }
    quality -= 5;
  }
  if (lastBuffer && lastBuffer.length <= maxBytes) {
    return { buffer: lastBuffer, quality: 35 };
  }
  throw new Error(`Failed to encode WebP under ${maxBytes} bytes (got ${lastBuffer?.length})`);
}

async function encodeJpegWithLimit(pipelineFactory, maxBytes, startQuality = 85) {
  let quality = startQuality;
  let lastBuffer = null;
  while (quality >= 40) {
    const buffer = await pipelineFactory()
      .jpeg({ quality, mozjpeg: true, progressive: true })
      .toBuffer();
    lastBuffer = buffer;
    if (buffer.length <= maxBytes) {
      return { buffer, quality };
    }
    quality -= 5;
  }
  if (lastBuffer && lastBuffer.length <= maxBytes) {
    return { buffer: lastBuffer, quality: 40 };
  }
  throw new Error(`Failed to encode JPEG under ${maxBytes} bytes (got ${lastBuffer?.length})`);
}

async function verifyStrippedMetadata(filePath) {
  const meta = await sharp(filePath).metadata();
  if (meta.exif || meta.iptc || meta.xmp) {
    throw new Error(
      `Metadata remained on ${filePath}: exif=${Boolean(meta.exif)} iptc=${Boolean(
        meta.iptc
      )} xmp=${Boolean(meta.xmp)}`
    );
  }
}

async function moveSourcesToArchive() {
  ensureDir(ASSETS_SOURCE_DIR);
  ensureDir(GALLERY_SOURCE_ARCHIVE);

  if (fs.existsSync(GALLERY_SOURCE_PUBLIC)) {
    const files = fs.readdirSync(GALLERY_SOURCE_PUBLIC);
    for (const file of files) {
      const from = path.join(GALLERY_SOURCE_PUBLIC, file);
      const to = path.join(GALLERY_SOURCE_ARCHIVE, file);
      if (fs.statSync(from).isFile()) {
        fs.copyFileSync(from, to);
        fs.unlinkSync(from);
      }
    }
    // Remove empty public/gallery-images directory
    if (fs.readdirSync(GALLERY_SOURCE_PUBLIC).length === 0) {
      fs.rmdirSync(GALLERY_SOURCE_PUBLIC);
    }
  }

  if (fs.existsSync(PROFILE_SOURCE_PUBLIC)) {
    fs.copyFileSync(PROFILE_SOURCE_PUBLIC, PROFILE_SOURCE_ARCHIVE);
    fs.unlinkSync(PROFILE_SOURCE_PUBLIC);
  }

  if (!fs.existsSync(GALLERY_SOURCE_ARCHIVE)) {
    throw new Error(`Missing archived gallery source directory: ${GALLERY_SOURCE_ARCHIVE}`);
  }
  if (!fs.existsSync(PROFILE_SOURCE_ARCHIVE)) {
    throw new Error(`Missing archived profile photo: ${PROFILE_SOURCE_ARCHIVE}`);
  }
}

async function processGallery() {
  const rawFiles = fs
    .readdirSync(GALLERY_SOURCE_ARCHIVE)
    .filter((f) => /\.(jpe?g|png|webp|avif)$/i.test(f))
    .sort((a, b) => extractPhotoNumber(a) - extractPhotoNumber(b));

  const thumbDir = path.join(GALLERY_OUT_DIR, "thumb");
  const mediumDir = path.join(GALLERY_OUT_DIR, "medium");
  const fullDir = path.join(GALLERY_OUT_DIR, "full");
  ensureDir(thumbDir);
  ensureDir(mediumDir);
  ensureDir(fullDir);

  let sourceBytesTotal = 0;
  let thumbBytesTotal = 0;
  let mediumBytesTotal = 0;
  let fullBytesTotal = 0;

  const records = [];

  for (let i = 0; i < rawFiles.length; i += 1) {
    const num = i + 1;
    const padded = String(num).padStart(2, "0");
    const slug = `gallery-${padded}`;
    const srcPath = path.join(GALLERY_SOURCE_ARCHIVE, rawFiles[i]);
    const srcSize = fs.statSync(srcPath).size;
    sourceBytesTotal += srcSize;

    // Normalize orientation FIRST cleanly in-memory, stripping all EXIF/GPS/IPTC/XMP
    const orientedBuffer = await sharp(srcPath).rotate().toBuffer();

    const thumbPath = path.join(thumbDir, `${slug}.webp`);
    const mediumPath = path.join(mediumDir, `${slug}.webp`);
    const fullPath = path.join(fullDir, `${slug}.webp`);

    const thumbRes = await encodeWebPWithLimit(
      () =>
        sharp(orientedBuffer).resize({
          width: 480,
          height: 480,
          fit: "inside",
          withoutEnlargement: true,
        }),
      150 * 1024,
      80
    );
    fs.writeFileSync(thumbPath, thumbRes.buffer);
    thumbBytesTotal += thumbRes.buffer.length;

    const mediumRes = await encodeWebPWithLimit(
      () =>
        sharp(orientedBuffer).resize({
          width: 1400,
          height: 1400,
          fit: "inside",
          withoutEnlargement: true,
        }),
      400 * 1024,
      82
    );
    fs.writeFileSync(mediumPath, mediumRes.buffer);
    mediumBytesTotal += mediumRes.buffer.length;

    const fullRes = await encodeWebPWithLimit(
      () =>
        sharp(orientedBuffer).resize({
          width: 2400,
          height: 2400,
          fit: "inside",
          withoutEnlargement: true,
        }),
      900 * 1024,
      80
    );
    fs.writeFileSync(fullPath, fullRes.buffer);
    fullBytesTotal += fullRes.buffer.length;

    const fullMeta = await sharp(fullPath).metadata();
    const blurBuffer = await sharp(orientedBuffer)
      .resize({ width: 16 })
      .webp({ quality: 50 })
      .toBuffer();
    const blur = `data:image/webp;base64,${blurBuffer.toString("base64")}`;

    await verifyStrippedMetadata(thumbPath);
    await verifyStrippedMetadata(mediumPath);
    await verifyStrippedMetadata(fullPath);

    records.push({
      id: slug,
      thumb: `/gallery/thumb/${slug}.webp`,
      medium: `/gallery/medium/${slug}.webp`,
      full: `/gallery/full/${slug}.webp`,
      width: fullMeta.width ?? 0,
      height: fullMeta.height ?? 0,
      blur,
      alt: `Nafij Islam, photo ${num}`,
    });

    console.log(
      `${slug} (${rawFiles[i]}): src=${formatKB(srcSize)} -> thumb=${formatKB(
        thumbRes.buffer.length
      )}, medium=${formatKB(mediumRes.buffer.length)}, full=${formatKB(
        fullRes.buffer.length
      )} (${fullMeta.width}x${fullMeta.height})`
    );
  }

  ensureDir(path.dirname(GALLERY_JSON_PATH));
  fs.writeFileSync(GALLERY_JSON_PATH, `${JSON.stringify(records, null, 2)}\n`, "utf8");

  return {
    count: records.length,
    sourceBytesTotal,
    thumbBytesTotal,
    mediumBytesTotal,
    fullBytesTotal,
  };
}

async function processProfile() {
  ensureDir(PROFILE_OUT_DIR);
  const srcSize = fs.statSync(PROFILE_SOURCE_ARCHIVE).size;
  const orientedBuffer = await sharp(PROFILE_SOURCE_ARCHIVE).rotate().toBuffer();

  const p1200Path = path.join(PROFILE_OUT_DIR, "profile-1200.webp");
  const p512Path = path.join(PROFILE_OUT_DIR, "profile-512.webp");
  const p128Path = path.join(PROFILE_OUT_DIR, "profile-128.webp");
  const ogPath = path.join(PROFILE_OUT_DIR, "og-image.jpg");

  const p1200 = await encodeWebPWithLimit(
    () => sharp(orientedBuffer).resize({ width: 1200 }),
    500 * 1024,
    84
  );
  fs.writeFileSync(p1200Path, p1200.buffer);

  const p512 = await encodeWebPWithLimit(
    () =>
      sharp(orientedBuffer).resize({
        width: 512,
        height: 512,
        fit: "cover",
        position: sharp.strategy.attention,
      }),
    150 * 1024,
    85
  );
  fs.writeFileSync(p512Path, p512.buffer);

  const p128 = await encodeWebPWithLimit(
    () =>
      sharp(orientedBuffer).resize({
        width: 128,
        height: 128,
        fit: "cover",
        position: sharp.strategy.attention,
      }),
    50 * 1024,
    85
  );
  fs.writeFileSync(p128Path, p128.buffer);

  const profileMeta = await sharp(orientedBuffer).metadata();
  const origW = profileMeta.width ?? 800;
  const origH = profileMeta.height ?? 1000;
  const ogCropH = Math.min(origH, Math.round((origW * 630) / 1200));
  const ogCropTop = Math.max(
    0,
    Math.min(origH - ogCropH, Math.round(origH * 0.12))
  );

  const og = await encodeJpegWithLimit(
    () =>
      sharp(orientedBuffer)
        .extract({ left: 0, top: ogCropTop, width: origW, height: ogCropH })
        .resize({ width: 1200, height: 630 }),
    200 * 1024,
    86
  );
  fs.writeFileSync(ogPath, og.buffer);

  const blurBuf = await sharp(orientedBuffer)
    .resize({ width: 16 })
    .webp({ quality: 50 })
    .toBuffer();
  const avatarBlurDataURL = `data:image/webp;base64,${blurBuf.toString("base64")}`;

  await verifyStrippedMetadata(p1200Path);
  await verifyStrippedMetadata(p512Path);
  await verifyStrippedMetadata(p128Path);
  await verifyStrippedMetadata(ogPath);

  console.log(`\nPROFILE (${path.basename(PROFILE_SOURCE_ARCHIVE)}): src=${formatKB(srcSize)}`);
  console.log(`  profile-1200.webp: ${formatKB(p1200.buffer.length)}`);
  console.log(`  profile-512.webp:  ${formatKB(p512.buffer.length)}`);
  console.log(`  profile-128.webp:  ${formatKB(p128.buffer.length)}`);
  console.log(`  og-image.jpg:      ${formatKB(og.buffer.length)}`);
  console.log(`  avatarBlurDataURL: ${avatarBlurDataURL}`);

  return {
    srcSize,
    outputTotal:
      p1200.buffer.length +
      p512.buffer.length +
      p128.buffer.length +
      og.buffer.length,
    avatarBlurDataURL,
  };
}

async function main() {
  await moveSourcesToArchive();
  const gallerySummary = await processGallery();
  const profileSummary = await processProfile();

  const totalBefore = gallerySummary.sourceBytesTotal + profileSummary.srcSize;
  const totalAfter =
    gallerySummary.thumbBytesTotal +
    gallerySummary.mediumBytesTotal +
    gallerySummary.fullBytesTotal +
    profileSummary.outputTotal;

  console.log("\n=== IMAGE PROCESSING SIZE REPORT ===");
  console.log(`Gallery photos processed: ${gallerySummary.count}`);
  console.log(`Originals archived to:   assets-source/ (${formatKB(totalBefore)})`);
  console.log(
    `Gallery outputs total:   ${formatKB(
      gallerySummary.thumbBytesTotal +
        gallerySummary.mediumBytesTotal +
        gallerySummary.fullBytesTotal
    )} (thumb=${formatKB(gallerySummary.thumbBytesTotal)}, medium=${formatKB(
      gallerySummary.mediumBytesTotal
    )}, full=${formatKB(gallerySummary.fullBytesTotal)})`
  );
  console.log(`Profile outputs total:   ${formatKB(profileSummary.outputTotal)}`);
  console.log(`Total processed outputs: ${formatKB(totalAfter)}`);
  console.log("Metadata check:          EXIF/IPTC/XMP stripped on every output.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
