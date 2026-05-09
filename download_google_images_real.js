const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');
const google = require('googlethis');

const imagesDir = path.join(__dirname, 'frontend', 'images');
const seedPath = path.join(__dirname, 'seed.js');

if (!fs.existsSync(imagesDir)) {
  fs.mkdirSync(imagesDir, { recursive: true });
}

function downloadUrl(url, destPath, maxRedirects = 5) {
  return new Promise((resolve, reject) => {
    if (maxRedirects < 0) return reject(new Error('Too many redirects'));
    const lib = url.startsWith('https') ? https : http;
    lib.get(url, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36' } }, res => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        return downloadUrl(res.headers.location, destPath, maxRedirects - 1).then(resolve).catch(reject);
      }
      if (res.statusCode !== 200) {
        res.resume();
        return reject(new Error(`HTTP ${res.statusCode}`));
      }
      const tmp = destPath + '.tmp';
      const file = fs.createWriteStream(tmp);
      res.pipe(file);
      file.on('finish', () => {
        file.close(() => {
          const stat = fs.statSync(tmp);
          if (stat.size < 2000) {
            fs.unlinkSync(tmp);
            return reject(new Error(`File too small (${stat.size} bytes)`));
          }
          fs.renameSync(tmp, destPath);
          resolve();
        });
      });
      file.on('error', err => { try { fs.unlinkSync(tmp); } catch (_) {} reject(err); });
    }).on('error', reject);
  });
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function run() {
  const seedContent = fs.readFileSync(seedPath, 'utf8');
  const regex = /name:\s*'([^']+)',.*image_url:\s*'\/images\/([^']+)'/g;
  let match;
  const equipments = [];
  
  while ((match = regex.exec(seedContent)) !== null) {
    equipments.push({
      name: match[1],
      filename: match[2]
    });
  }

  console.log(`Found ${equipments.length} equipments.`);

  for (let i = 0; i < equipments.length; i++) {
    const eq = equipments[i];
    const destPath = path.join(imagesDir, eq.filename);

    console.log(`[${i+1}/${equipments.length}] Searching Google for: ${eq.name}...`);

    try {
      const options = {
        page: 0, 
        safe: false, 
        additional_params: { 
          hl: 'en' 
        }
      };
      // Search for the equipment name specifically adding "agriculture equipment" to get better results
      const images = await google.image(`${eq.name} agriculture equipment`, options);
      
      if (images && images.length > 0) {
        let success = false;
        // Try the first 3 images if some fail to download
        for (let j = 0; j < Math.min(3, images.length); j++) {
            try {
                const imgUrl = images[j].url;
                await downloadUrl(imgUrl, destPath);
                console.log(`  -> ✅ Downloaded successfully from Google: ${imgUrl}`);
                success = true;
                break;
            } catch (err) {
                console.log(`  -> ⚠️ Failed to download image ${j+1}: ${err.message}`);
            }
        }
        
        if (!success) {
            console.log(`  -> ❌ All top 3 images failed for ${eq.name}.`);
        }
      } else {
        console.log(`  -> ❌ No images found for ${eq.name} on Google.`);
      }
    } catch (err) {
      console.log(`  -> ❌ Google Search Error for ${eq.name}: ${err.message}`);
    }
    
    // Add a delay to avoid rate limiting from Google
    await sleep(2000);
  }
  
  console.log('Finished downloading images from Google.');
}

run();
