import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const output = join(root, 'dist');
const slots = JSON.parse(readFileSync(join(root, 'photo-slots.json'), 'utf8'));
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
for (const path of ['assets', 'sites', 's', 'styles.css', 'index.static-snapshot.html']) {
  cpSync(join(root, path), join(output, path), { recursive: true });
}

const replacements = new Map();
if (photos.length) {
  mkdirSync(join(output, 'images'));
  for (const filename of photos) {
    cpSync(join(photoDirectory, filename), join(output, 'images', filename));
  }
  for (const [index, filename] of slots.entries()) {
    const extension = extname(filename);
    const stem = filename.slice(0, -extension.length);
    const destination = `images/${encodeURIComponent(photos[index % photos.length])}`;
    for (const suffix of ['', '-1', '-2']) {
      replacements.set(`assets/site-images/${stem}${suffix}${extension}`, destination);
    }
  }
}

const siteModules = readdirSync(join(root, 'sites'), { withFileTypes: true })
  .filter(entry => entry.isDirectory())
  .flatMap(entry => readdirSync(join(root, 'sites', entry.name))
    .filter(filename => filename.startsWith('shared-lib.') && filename.endsWith('.mjs'))
    .map(filename => join('sites', entry.name, filename)));

for (const path of ['index.html', ...siteModules]) {
  const source = readFileSync(join(root, path), 'utf8');
  const updated = source.replace(/assets\/site-images\/[\w.-]+/g, url => replacements.get(url) ?? url);
  writeFileSync(join(output, path), updated);
}

console.log(`Built dist with ${photos.length} uploaded photo(s).`);
