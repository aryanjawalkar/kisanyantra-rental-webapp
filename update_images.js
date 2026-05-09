// update_images.js
// This script updates seed.js image URLs to use filenames derived from equipment names
// and downloads a placeholder image for each equipment using loremflickr.

const fs = require('fs');
const path = require('path');
const https = require('https');

const seedPath = path.join(__dirname, 'seed.js');
const imagesDir = path.join(__dirname, 'frontend', 'images');

if (!fs.existsSync(imagesDir)) {
  fs.mkdirSync(imagesDir, { recursive: true });
}

let seedContent = fs.readFileSync(seedPath, 'utf8');

// Regex to match each equipment object within the insertMany array
const eqRegex = /\{[^}]*name:\s*'([^']+)'[^}]*image_url:\s*'([^']+)'[^}]*\}/g;
let match;
const updates = [];
while ((match = eqRegex.exec(seedContent)) !== null) {
  const fullMatch = match[0];
  const name = match[1];
  const oldUrl = match[2];
  // Create a safe filename from the equipment name
  const fileName = name.toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '') + '.jpg';
  const newUrl = `/images/${fileName}`;
  const newObject = fullMatch.replace(oldUrl, newUrl);
  updates.push({ old: fullMatch, new: newObject, fileName, name });
}

// Apply updates to seed content
updates.forEach(u => {
  seedContent = seedContent.replace(u.old, u.new);
});

fs.writeFileSync(seedPath, seedContent, 'utf8');
console.log(`Updated ${updates.length} equipment image URLs in seed.js`);

// Download images
function downloadImage(query, destPath) {
  return new Promise((resolve, reject) => {
    const primaryUrl = `https://loremflickr.com/800/600/${encodeURIComponent(query)}?random=1`;
    const fallbackUrl = `https://source.unsplash.com/800x600/?${encodeURIComponent(query)}`;
    const attemptDownload = (url, isFallback) => {
      https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }, res => {
        // Follow redirect if needed
        if (res.statusCode === 302 && res.headers.location) {
          return https.get(res.headers.location, { headers: { 'User-Agent': 'Mozilla/5.0' } }, followRes => {
            pipeResponse(followRes);
          }).on('error', err => {
            if (!isFallback) return attemptDownload(fallbackUrl, true);
            reject(err);
          });
        }
        // If status not OK, try next fallback
        if (res.statusCode !== 200) {
          if (!isFallback) {
            // Try Unsplash first, then Picsum
            return attemptDownload(fallbackUrl, true);
          } else {
            // Final fallback to Picsum
            const picsumUrl = `https://picsum.photos/seed/${encodeURIComponent(query)}/800/600`;
            return https.get(picsumUrl, picRes => {
              if (picRes.statusCode !== 200) {
                return reject(new Error(`Failed to download ${query}: ${res.statusCode}`));
              }
              pipeResponse(picRes);
            }).on('error', err => reject(err));
          }
        }
        pipeResponse(res);
      }).on('error', err => {
        if (!isFallback) return attemptDownload(fallbackUrl, true);
        reject(err);
      });
    };
    const pipeResponse = response => {
      const file = fs.createWriteStream(destPath);
      response.pipe(file);
      file.on('finish', () => file.close(() => resolve()));
    };
    attemptDownload(primaryUrl, false);
  });
}

(async () => {
  for (const u of updates) {
    const dest = path.join(imagesDir, u.fileName);
    if (fs.existsSync(dest)) {
      console.log(`Image already exists: ${u.fileName}`);
      continue;
    }
    try {
      await downloadImage(u.name, dest);
      console.log(`Downloaded image for ${u.name} -> ${u.fileName}`);
    } catch (e) {
      console.error(`Error downloading ${u.name}:`, e.message);
    }
  }
  console.log('All done');
})();
