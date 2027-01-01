import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = fileURLToPath(new URL('.', import.meta.url));
const output = join(root, 'dist');
const slots = JSON.parse(readFileSync(join(root, 'photo-slots.json'), 'utf8'));
const slotWidths = [[512, 862, 1440], [462], [323], [333], [382], [424]];
const photoDirectory = join(root, 'images');
const imageExtensions = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif']);
const photos = readdirSync(photoDirectory, { withFileTypes: true })
  .filter(entry => entry.isFile() && !entry.name.startsWith('.') &&
    imageExtensions.has(extname(entry.name).toLowerCase()))
  .map(entry => entry.name)
  .sort((first, second) => {
    const a = first.toLowerCase();
    const b = second.toLowerCase();
    return a < b ? -1 : a > b ? 1 : first < second ? -1 : first > second ? 1 : 0;
  })
  .slice(0, slots.length);

rmSync(output, { recursive: true, force: true });
mkdirSync(output);
for (const path of ['assets', 'sites', 's', 'styles.css', 'guest-links.css', 'index.static-snapshot.html']) {
  cpSync(join(root, path), join(output, path), { recursive: true });
}

const replacements = new Map();
const featured = slots[0];
let socialSource = join(root, 'assets', 'site-images', featured);
let galleryBytes = 0;
if (photos.length) {
  const galleryDirectory = join(output, 'gallery');
  mkdirSync(galleryDirectory);
  socialSource = join(photoDirectory, photos[0]);
  for (const [index, fallback] of slots.entries()) {
    const source = readFileSync(join(photoDirectory, photos[index % photos.length]));
    const hash = createHash('sha256').update(source).digest('hex').slice(0, 12);
    const widths = slotWidths[index];
    const variants = new Map();
    for (const width of widths) {
      const filename = `photo-${index + 1}-${width}-${hash}.webp`;
      const result = await sharp(source).autoOrient().resize({ width })
        .webp({ quality: 82 }).toFile(join(galleryDirectory, filename));
      galleryBytes += result.size;
      variants.set(width, `gallery/${filename}`);
    }
    const defaultUrl = variants.get(index === 0 ? 862 : widths[0]);
    const variantName = fallback.replace(/\.webp$/, '-1.webp');
    replacements.set(`assets/site-images/${fallback}`, { defaultUrl, variants });
    replacements.set(`assets/site-images/${variantName}`, { defaultUrl, variants });
  }
}

const share = await sharp(socialSource).autoOrient().resize(1200, 630, { fit: 'cover' })
  .jpeg({ quality: 84, mozjpeg: true }).toBuffer();
const shareHash = createHash('sha256').update(share).digest('hex').slice(0, 12);
const sharePath = `assets/wedding-preview-${shareHash}.jpg`;
writeFileSync(join(output, sharePath), share);
writeFileSync(join(output, 'assets/wedding-preview.jpg'), share);

const siteModules = readdirSync(join(root, 'sites'), { withFileTypes: true })
  .filter(entry => entry.isDirectory())
  .flatMap(entry => readdirSync(join(root, 'sites', entry.name))
    .filter(filename => filename.startsWith('shared-lib.') && filename.endsWith('.mjs'))
    .map(filename => join('sites', entry.name, filename)));

for (const path of ['index.html', ...siteModules]) {
  const source = readFileSync(join(root, path), 'utf8');
  let updated = source.replace(/(assets\/site-images\/[\w.-]+)( \d+w)?/g, (match, url, descriptor) => {
    const photo = replacements.get(url);
    if (!photo) return match;
    const width = descriptor ? Number.parseInt(descriptor, 10) : null;
    const rewritten = `${photo.variants.get(width) ?? photo.defaultUrl}${descriptor ?? ''}`;
    if (width === 862 && photo.variants.has(1440)) {
      return `${rewritten},${photo.variants.get(1440)} 1440w`;
    }
    return rewritten;
  });
  if (path === 'index.html') {
    updated = updated.replaceAll('assets/wedding-preview.jpg', sharePath)
      .replace(/<img\b[^>]*\bsrc="gallery\/[^>]+>/g, image =>
        image.includes('loading=') ? image : image.replace('<img ', '<img loading="lazy" '));
  }
  writeFileSync(join(output, path), updated);
}

console.log(`Built dist with ${photos.length} uploaded photo(s) and ${galleryBytes} optimized gallery bytes.`);
